import postgres from 'postgres';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { db } from '@/db';
import { planilhaItau } from '@/e2e/seed/planilha-itau';
import { semear } from '@/e2e/seed/seed';
import { processarUpload } from '@/server/ingestao/upload';
import { obterDivisaoHerdadaDaCompra } from './identificar-compra-parcelada';
import { dividirCompraParcelada, removerDivisaoCompra } from './dividir-compra';

const sql = postgres(process.env.DATABASE_URL!, { prepare: false, max: 1 });
let compraId: number;
let competencia: { ano: number; mes: number };
let tsuyoshi: string;
let milena: string;
// Data da compra: o Itaú repete a data original da compra em todas as
// parcelas (34 de 34 compras na produção, nov/2026). A identificação da
// compra (spec parcelas-duplicadas) depende disso.
let dataCompra: string;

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
  competencia = { ano, mes };
  tsuyoshi = await idPorEmail('tsuyoshi.teste@fatura-a-dois.test');
  milena = await idPorEmail('milena.teste@fatura-a-dois.test');
  const [compra] = await sql`select id, cartao_id from compra_parcelada`;
  compraId = compra.id;
  const [parcela3] = await sql`select data::text d from lancamento where compra_parcelada_id = ${compraId}`;
  dataCompra = parcela3.d;
  for (const n of [1, 2]) {
    const d = new Date(ano, mes - 1 - (3 - n), 9);
    const divisao = n === 2 ? { para: tsuyoshi, valor: 5000 } : { para: null, valor: null };
    await sql`insert into lancamento (competencia_ano, competencia_mes, data, estabelecimento, valor_centavos, cartao_id,
      compra_parcelada_id, parcela_numero, parcela_total, divisao_para_id, divisao_valor_centavos)
      values (${d.getFullYear()}, ${d.getMonth() + 1}, ${dataCompra}, 'Magazine Luiza', 15000, ${compra.cartao_id},
        ${compraId}, ${n}, 10, ${divisao.para}, ${divisao.valor})`;
  }
});

// Importa, pela mesma ação da tela Enviar fatura, a parcela 4 de 10 da
// compra (R$ 150,00, cartão final 2222 da Milena) na competência seguinte.
async function importarParcela4(): Promise<{ ok: boolean; message: string }> {
  const proximo = competencia.mes === 12 ? { ano: competencia.ano + 1, mes: 1 } : { ano: competencia.ano, mes: competencia.mes + 1 };
  const arquivo = planilhaItau([
    {
      data: dataCompra.split('-').reverse().join('/'),
      estabelecimento: 'Magazine Luiza',
      parcelamento: 'Parcela 4 de 10',
      valorCentavos: 15000,
      nomeTitular: 'MILENA TESTE',
      tipoCartao: 'Mastercard Black',
      numeroMascarado: 'XXXX.XXXX.XXXX.2222',
    },
  ]);
  const dados = new FormData();
  dados.set('competencia_mes', String(proximo.mes));
  dados.set('competencia_ano', String(proximo.ano));
  dados.set('arquivo', new File([new Uint8Array(arquivo)], 'fatura-itau.xlsx'));
  return processarUpload(dados);
}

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

  it('PAR-06 a parcela 4 importada pela fatura seguinte chega dividida com o mesmo destinatário e o mesmo valor', async () => {
    await dividirCompraParcelada(compraId, tsuyoshi, 7500);
    const resultado = await importarParcela4();
    expect(resultado.ok).toBe(true);
    expect(resultado.message).toMatch(/^1 novos, 0 atualizados, 0 removidos/);

    expect((await parcelas())[3]).toEqual({ parcela_numero: 4, divisao_para_id: tsuyoshi, divisao_valor_centavos: 7500 });
  });

  it('PAR-06 a divisão herdada maior que a parcela importada fica no valor da parcela', async () => {
    // A parcela 3 ficou maior (R$ 200,00) e dividida em R$ 180,00; a 4 vem com R$ 150,00.
    await sql`update lancamento set valor_centavos = 20000, divisao_para_id = ${tsuyoshi}, divisao_valor_centavos = 18000
      where compra_parcelada_id = ${compraId} and parcela_numero = 3`;
    expect((await importarParcela4()).ok).toBe(true);

    expect((await parcelas())[3]).toEqual({ parcela_numero: 4, divisao_para_id: tsuyoshi, divisao_valor_centavos: 15000 });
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
