import postgres from 'postgres';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { planilhaItau, type LinhaPlanilhaItau } from '@/e2e/seed/planilha-itau';
import { semear } from '@/e2e/seed/seed';
import { processarUpload } from '@/server/ingestao/upload';

// Spec parcelas-duplicadas, P1. O Itaú repete a data original da compra em
// todas as parcelas, e muda o texto da descrição quando muda o formato da
// fatura. Faturas importadas pela mesma ação da tela Enviar fatura.
const sql = postgres(process.env.DATABASE_URL!, { prepare: false, max: 1 });

const CARTAO = { nomeTitular: 'TSUYOSHI TESTE', tipoCartao: 'Visa Infinite', numeroMascarado: 'XXXX.XXXX.XXXX.9090' };
let base: { ano: number; mes: number };

function mais(meses: number) {
  const d = new Date(base.ano, base.mes - 1 + meses, 1);
  return { ano: d.getFullYear(), mes: d.getMonth() + 1 };
}

async function importar(meses: number, linhas: Omit<LinhaPlanilhaItau, 'nomeTitular' | 'tipoCartao' | 'numeroMascarado'>[]) {
  const { ano, mes } = mais(meses);
  const arquivo = planilhaItau(linhas.map((l) => ({ ...CARTAO, ...l })));
  const dados = new FormData();
  dados.set('competencia_mes', String(mes));
  dados.set('competencia_ano', String(ano));
  dados.set('arquivo', new File([new Uint8Array(arquivo)], 'fatura-itau.xlsx'));
  const r = await processarUpload(dados);
  expect(r.ok, r.message).toBe(true);
  return r;
}

async function comprasDoCartao() {
  return sql`select cp.id, cp.estabelecimento_normalizado nome,
      (select count(*)::int from lancamento l where l.compra_parcelada_id = cp.id) parcelas
    from compra_parcelada cp join cartao c on c.id = cp.cartao_id
    where c.numero_mascarado = ${CARTAO.numeroMascarado} order by cp.id`;
}

const DATA_HOTEL = '08/08/2026';
const hotel = (n: number, descricao: string) => ({
  data: DATA_HOTEL,
  estabelecimento: descricao,
  parcelamento: `Parcela ${n} de 10`,
  valorCentavos: 52218,
});

beforeEach(async () => {
  base = await semear();
});

afterAll(async () => {
  await sql.end();
});

describe('compra parcelada pela data da compra', () => {
  it('PARC-01 as parcelas no formato novo entram na compra do formato antigo', async () => {
    await importar(0, [hotel(1, 'Hotel Monreale Res')]);
    await importar(1, [hotel(2, 'Hotel Monreale Respocos De Cald Bra')]);
    await importar(2, [hotel(3, 'Hotel Monreale Resor   Pocos De Cald Bra')]);

    const compras = await comprasDoCartao();
    expect(compras).toHaveLength(1);
    expect(compras[0].nome).toBe('hotel monreale res');
    expect(compras[0].parcelas).toBe(3);
  });

  it('PARC-02 uma parcela sem compra correspondente cria uma compra nova', async () => {
    await importar(0, [hotel(1, 'Hotel Monreale Res')]);
    // Mesma loja e valor, outra data de compra: outra compra.
    await importar(1, [{ ...hotel(1, 'Hotel Monreale Resor   Pocos De Cald Bra'), data: '20/09/2026' }]);

    const compras = await comprasDoCartao();
    expect(compras).toHaveLength(2);
    expect(compras.map((c) => c.parcelas)).toEqual([1, 1]);
  });

  it('PARC-02 a mesma descrição, valor e total com outra data de compra é uma segunda compra', async () => {
    await importar(0, [hotel(1, 'Hotel Monreale Res')]);
    await importar(1, [hotel(2, 'Hotel Monreale Res'), { ...hotel(1, 'Hotel Monreale Res'), data: '15/09/2026' }]);

    const compras = await comprasDoCartao();
    expect(compras).toHaveLength(2);
    expect(compras.map((c) => c.parcelas)).toEqual([2, 1]);
    const parcelas = await sql`select parcela_numero n, data, compra_parcelada_id c from lancamento
      where estabelecimento = 'Hotel Monreale Res' order by data, parcela_numero`;
    expect(parcelas.filter((p) => p.c === compras[0].id).map((p) => p.n)).toEqual([1, 2]);
    expect(parcelas.filter((p) => p.c === compras[1].id).map((p) => p.n)).toEqual([1]);
  });

  it('BORDA-04 loja de nome curto: cidade colada (out) e separada (nov) ficam numa compra só', async () => {
    const tera = (n: number, descricao: string) => ({ data: '27/11/2025', estabelecimento: descricao, parcelamento: `Parcela ${n} de 6`, valorCentavos: 11440 });
    await importar(0, [tera(1, 'Tera Treinamentossao Paulobra')]);
    await importar(1, [tera(2, 'Tera Treinamentos      Sao Paulo     Bra')]);

    const compras = await comprasDoCartao();
    expect(compras).toHaveLength(1);
    expect(compras[0].parcelas).toBe(2);
  });

  it('PARC-03 com duas compras correspondentes, a parcela entra na mais antiga', async () => {
    // Duplicata como a da produção: a compra do formato antigo e a de outubro.
    await importar(0, [hotel(1, 'Hotel Monreale Res')]);
    const [antiga] = await comprasDoCartao();
    const [cartao] = await sql`select id from cartao where numero_mascarado = ${CARTAO.numeroMascarado}`;
    const [outubro] = await sql`insert into compra_parcelada (cartao_id, estabelecimento_normalizado, valor_parcela_centavos, total_parcelas, competencia_inicial_ano, competencia_inicial_mes)
      values (${cartao.id}, 'hotel monreale respocos de cald bra', 52218, 10, ${mais(1).ano}, ${mais(1).mes}) returning id`;
    await sql`insert into lancamento (competencia_ano, competencia_mes, data, estabelecimento, valor_centavos, cartao_id, compra_parcelada_id, parcela_numero, parcela_total)
      values (${mais(1).ano}, ${mais(1).mes}, '2026-08-08', 'Hotel Monreale Respocos De Cald Bra', 52218, ${cartao.id}, ${outubro.id}, 2, 10)`;

    await importar(2, [hotel(3, 'Hotel Monreale Resor   Pocos De Cald Bra')]);

    const [nova] = await sql`select compra_parcelada_id from lancamento where parcela_numero = 3 and cartao_id = ${cartao.id}`;
    expect(nova.compra_parcelada_id).toBe(antiga.id);
    expect(antiga.id).toBeLessThan(outubro.id);
  });

  it('PARC-04 mesmo cartão, data, valor e total com nomes incompatíveis ficam duas compras', async () => {
    await importar(0, [
      { data: '14/03/2026', estabelecimento: 'Shopee *Vidaoxigni', parcelamento: 'Parcela 4 de 12', valorCentavos: 43587 },
      { data: '14/03/2026', estabelecimento: 'Pier Seguradora', parcelamento: 'Parcela 4 de 12', valorCentavos: 43587 },
    ]);
    await importar(1, [
      { data: '14/03/2026', estabelecimento: 'Shopee *Vidaoxignicajamar       Bra', parcelamento: 'Parcela 5 de 12', valorCentavos: 43587 },
      { data: '14/03/2026', estabelecimento: 'Pier Seguradora   Sao Paulo     Bra', parcelamento: 'Parcela 5 de 12', valorCentavos: 43587 },
    ]);

    const compras = await comprasDoCartao();
    expect(compras.map((c) => [c.nome, c.parcelas])).toEqual([
      ['shopee *vidaoxigni', 2],
      ['pier seguradora', 2],
    ]);
  });

  it('PARC-05 a parcela no formato novo herda a divisão da compra, limitada ao seu valor', async () => {
    await importar(0, [hotel(1, 'Hotel Monreale Res')]);
    const [milena] = await sql`select id from auth.users where email = 'milena.teste@fatura-a-dois.test'`;
    await sql`update lancamento set divisao_para_id = ${milena.id}, divisao_valor_centavos = 45000
      where estabelecimento = 'Hotel Monreale Res'`;
    await importar(1, [hotel(2, 'Hotel Monreale Respocos De Cald Bra')]);
    // O teto ao valor da parcela já é provado pelo PAR-06 (dividir-compra.integ.test.ts).
    await importar(2, [hotel(3, 'Hotel Monreale Resor   Pocos De Cald Bra')]);

    const linhas = await sql`select parcela_numero n, divisao_para_id para, divisao_valor_centavos valor, compra_parcelada_id compra
      from lancamento where estabelecimento like 'Hotel Monreale%' order by parcela_numero`;
    expect(new Set(linhas.map((l) => l.compra)).size).toBe(1);
    expect(linhas[1]).toMatchObject({ n: 2, para: milena.id, valor: 45000 });
    expect(linhas[2]).toMatchObject({ n: 3, para: milena.id, valor: 45000 });
  });

  it('BORDA-01 uma linha "1/1" não cria nem liga compra', async () => {
    await importar(0, [{ data: DATA_HOTEL, estabelecimento: 'Hotel Monreale Res', parcelamento: 'Parcela 1 de 1', valorCentavos: 52218 }]);

    expect(await comprasDoCartao()).toHaveLength(0);
    const [linha] = await sql`select compra_parcelada_id from lancamento where estabelecimento = 'Hotel Monreale Res'`;
    expect(linha.compra_parcelada_id).toBeNull();
  });

  it('BORDA-03 reenviar a mesma fatura não cria compra', async () => {
    await importar(0, [hotel(1, 'Hotel Monreale Res')]);
    await importar(1, [hotel(2, 'Hotel Monreale Respocos De Cald Bra')]);
    const r = await importar(1, [hotel(2, 'Hotel Monreale Respocos De Cald Bra')]);

    expect(r.message).toMatch(/^0 novos/);
    const compras = await comprasDoCartao();
    expect(compras).toHaveLength(1);
    expect(compras[0].parcelas).toBe(2);
  });
});
