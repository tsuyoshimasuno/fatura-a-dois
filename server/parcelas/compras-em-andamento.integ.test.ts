import postgres from 'postgres';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { semear } from '@/e2e/seed/seed';
import { listarComprasEmAndamento } from './compras-em-andamento';

const sql = postgres(process.env.DATABASE_URL!, { prepare: false, max: 1 });

beforeEach(async () => {
  await semear();
});

afterAll(async () => {
  await sql.end();
});

describe('listarComprasEmAndamento', () => {
  it('PAR-01: lista a compra do seed pela última parcela importada, com dono, categoria e "3 de 10"', async () => {
    const [milena] = await sql`select id from auth.users where email = 'milena.teste@fatura-a-dois.test'`;
    const compras = await listarComprasEmAndamento();
    expect(compras).toHaveLength(1);
    expect(compras[0]).toMatchObject({
      estabelecimento: 'Magazine Luiza',
      donoId: milena.id,
      categoriaNome: 'Casa',
      categoriaIcone: 'casa',
      parcelaNumero: 3,
      totalParcelas: 10,
      valorCentavos: 15000,
      divisaoParaId: null,
      divisaoValorCentavos: null,
    });
  });

  it('PARC-06: mostra a descrição da primeira parcela importada, sem a cidade das parcelas novas', async () => {
    const [compra] = await sql`select l.compra_parcelada_id id, l.cartao_id, l.competencia_ano a, l.competencia_mes m
      from lancamento l where l.compra_parcelada_id is not null`;
    // Parcela 4, no formato novo do Itaú (cidade colada), na competência seguinte.
    const prox = compra.m === 12 ? { a: compra.a + 1, m: 1 } : { a: compra.a, m: compra.m + 1 };
    await sql`insert into lancamento (competencia_ano, competencia_mes, data, estabelecimento, valor_centavos, cartao_id,
        compra_parcelada_id, parcela_numero, parcela_total)
      values (${prox.a}, ${prox.m}, ${`${prox.a}-${String(prox.m).padStart(2, '0')}-09`}, 'Magazine Luiza   Sao Paulo     Bra', 15000,
        ${compra.cartao_id}, ${compra.id}, 4, 10)`;

    const compras = await listarComprasEmAndamento();
    expect(compras).toHaveLength(1);
    expect(compras[0]).toMatchObject({ estabelecimento: 'Magazine Luiza', parcelaNumero: 4 });
  });

  it('PAR-08: uma compra já na última parcela não está mais em andamento', async () => {
    await sql`update lancamento set parcela_numero = 10 where compra_parcelada_id is not null`;
    expect(await listarComprasEmAndamento()).toEqual([]);
  });
});
