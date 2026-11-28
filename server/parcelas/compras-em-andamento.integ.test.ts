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

  it('PAR-08: uma compra já na última parcela não está mais em andamento', async () => {
    await sql`update lancamento set parcela_numero = 10 where compra_parcelada_id is not null`;
    expect(await listarComprasEmAndamento()).toEqual([]);
  });
});
