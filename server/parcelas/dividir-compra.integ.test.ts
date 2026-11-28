import postgres from 'postgres';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { db } from '@/db';
import { semear } from '@/e2e/seed/seed';
import { obterDivisaoHerdadaDaCompra } from './identificar-compra-parcelada';
import { dividirCompraParcelada, removerDivisaoCompra } from './dividir-compra';

const sql = postgres(process.env.DATABASE_URL!, { prepare: false, max: 1 });
let compraId: number;
let tsuyoshi: string;
let milena: string;

async function idPorEmail(email: string): Promise<string> {
  const [linha] = await sql`select id from auth.users where email = ${email}`;
  return linha.id;
}

async function parcelas() {
  const linhas = await sql`select parcela_numero, divisao_para_id, divisao_valor_centavos from lancamento
    where compra_parcelada_id = ${compraId} order by parcela_numero`;
  return linhas.map((l) => ({ ...l }));
}

// O seed tem a parcela 3/10 (R$ 150) no cartão da Milena. Acrescenta as
// parcelas 1 e 2 nos meses anteriores; a 2 já dividida com o Tsuyoshi.
beforeEach(async () => {
  const { ano, mes } = await semear();
  tsuyoshi = await idPorEmail('tsuyoshi.teste@fatura-a-dois.test');
  milena = await idPorEmail('milena.teste@fatura-a-dois.test');
  const [compra] = await sql`select id, cartao_id from compra_parcelada`;
  compraId = compra.id;
  for (const n of [1, 2]) {
    const d = new Date(ano, mes - 1 - (3 - n), 9);
    const divisao = n === 2 ? { para: tsuyoshi, valor: 5000 } : { para: null, valor: null };
    await sql`insert into lancamento (competencia_ano, competencia_mes, data, estabelecimento, valor_centavos, cartao_id,
      compra_parcelada_id, parcela_numero, parcela_total, divisao_para_id, divisao_valor_centavos)
      values (${d.getFullYear()}, ${d.getMonth() + 1}, ${`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-09`}, 'Magazine Luiza', 15000, ${compra.cartao_id},
        ${compraId}, ${n}, 10, ${divisao.para}, ${divisao.valor})`;
  }
});

afterAll(async () => {
  await sql.end();
});

describe('dividirCompraParcelada / removerDivisaoCompra', () => {
  it('PAR-05 dividir a compra muda só a última parcela importada; as anteriores ficam como estavam', async () => {
    expect(await dividirCompraParcelada(compraId, tsuyoshi, 7500)).toEqual({ ok: true });

    expect(await parcelas()).toEqual([
      { parcela_numero: 1, divisao_para_id: null, divisao_valor_centavos: null },
      { parcela_numero: 2, divisao_para_id: tsuyoshi, divisao_valor_centavos: 5000 },
      { parcela_numero: 3, divisao_para_id: tsuyoshi, divisao_valor_centavos: 7500 },
    ]);
  });

  it('PAR-05 editar a divisão de uma compra já dividida troca o valor da última parcela', async () => {
    await dividirCompraParcelada(compraId, tsuyoshi, 7500);
    expect(await dividirCompraParcelada(compraId, tsuyoshi, 15000)).toEqual({ ok: true });
    expect((await parcelas())[2]).toEqual({ parcela_numero: 3, divisao_para_id: tsuyoshi, divisao_valor_centavos: 15000 });
  });

  it('PAR-05 as validações da divisão valem: valor acima da parcela e divisão com a própria dona são recusados', async () => {
    expect(await dividirCompraParcelada(compraId, tsuyoshi, 15001)).toEqual({
      ok: false,
      message: 'O valor dividido não pode exceder o total do lançamento.',
    });
    expect(await dividirCompraParcelada(compraId, milena, 5000)).toEqual({
      ok: false,
      message: 'Esse lançamento já é do titular do cartão.',
    });
    expect(await dividirCompraParcelada(999999, tsuyoshi, 5000)).toEqual({ ok: false, message: 'Compra parcelada não encontrada.' });
    expect((await parcelas())[2]).toEqual({ parcela_numero: 3, divisao_para_id: null, divisao_valor_centavos: null });
  });

  it('PAR-06 a próxima parcela importada herda a divisão da compra', async () => {
    expect(await obterDivisaoHerdadaDaCompra(db, compraId)).toBeNull();
    await dividirCompraParcelada(compraId, tsuyoshi, 7500);
    expect(await obterDivisaoHerdadaDaCompra(db, compraId)).toEqual({ divisaoParaId: tsuyoshi, divisaoValorCentavos: 7500 });
  });

  it('PAR-07 remover a divisão da compra limpa a última parcela, e as próximas chegam sem divisão', async () => {
    await dividirCompraParcelada(compraId, tsuyoshi, 7500);
    expect(await removerDivisaoCompra(compraId)).toEqual({ ok: true });

    expect(await parcelas()).toEqual([
      { parcela_numero: 1, divisao_para_id: null, divisao_valor_centavos: null },
      { parcela_numero: 2, divisao_para_id: tsuyoshi, divisao_valor_centavos: 5000 },
      { parcela_numero: 3, divisao_para_id: null, divisao_valor_centavos: null },
    ]);
    expect(await obterDivisaoHerdadaDaCompra(db, compraId)).toBeNull();
    expect(await removerDivisaoCompra(compraId)).toEqual({ ok: false, message: 'Esta compra não está dividida.' });
  });
});
