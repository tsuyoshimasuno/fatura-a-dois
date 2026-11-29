import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import * as schema from '@/db/schema';
import { semear } from '@/e2e/seed/seed';
import { formatarRelatorio, repararComprasParceladas } from './reparar-compras-parceladas';

const sql = postgres(process.env.DATABASE_URL!, { prepare: false, max: 1 });
const db = drizzle(sql, { schema });

let cartaoId: number;
let outroCartaoId: number;
let base: { ano: number; mes: number };

function comp(meses: number) {
  const d = new Date(base.ano, base.mes - 1 + meses, 1);
  return { a: d.getFullYear(), m: d.getMonth() + 1 };
}

// Cria uma compra com as parcelas dadas, como o upload antigo criava: uma
// compra por formato de descrição.
async function compra(cartao: number, nome: string, valor: number, total: number, parcelas: { n: number; meses: number; data: string; descricao: string }[]) {
  const [c] = await sql`insert into compra_parcelada (cartao_id, estabelecimento_normalizado, valor_parcela_centavos, total_parcelas, competencia_inicial_ano, competencia_inicial_mes)
    values (${cartao}, ${nome}, ${valor}, ${total}, ${comp(parcelas[0].meses).a}, ${comp(parcelas[0].meses).m}) returning id`;
  for (const p of parcelas) {
    await sql`insert into lancamento (competencia_ano, competencia_mes, data, estabelecimento, valor_centavos, cartao_id, compra_parcelada_id, parcela_numero, parcela_total)
      values (${comp(p.meses).a}, ${comp(p.meses).m}, ${p.data}, ${p.descricao}, ${valor}, ${cartao}, ${c.id}, ${p.n}, ${total})`;
  }
  return c.id as number;
}

let hotel: number[];
let shopee: number[];
let pier: number;
let outroCartao: number;
let outraData: number;

// Duplicatas no formato das reais da produção (nov/2026).
beforeEach(async () => {
  base = await semear();
  const [c1] = await sql`insert into cartao (numero_mascarado, nome_titular, tipo_cartao) values ('XXXX.XXXX.XXXX.6060', 'T', 'Visa') returning id`;
  const [c2] = await sql`insert into cartao (numero_mascarado, nome_titular, tipo_cartao) values ('XXXX.XXXX.XXXX.7070', 'T', 'Visa') returning id`;
  cartaoId = c1.id;
  outroCartaoId = c2.id;
  hotel = [
    await compra(cartaoId, 'hotel monreale res', 52218, 10, [
      { n: 1, meses: -3, data: '2026-08-08', descricao: 'Hotel Monreale Res' },
      { n: 2, meses: -2, data: '2026-08-08', descricao: 'Hotel Monreale Res' },
    ]),
    await compra(cartaoId, 'hotel monreale respocos de cald bra', 52218, 10, [
      { n: 3, meses: -1, data: '2026-08-08', descricao: 'Hotel Monreale Respocos De Cald Bra' },
    ]),
    await compra(cartaoId, 'hotel monreale resor pocos de cald bra', 52218, 10, [
      { n: 4, meses: 0, data: '2026-08-08', descricao: 'Hotel Monreale Resor   Pocos De Cald Bra' },
    ]),
  ];
  shopee = [
    await compra(cartaoId, 'shopee *vidaoxigni', 43587, 12, [{ n: 7, meses: -1, data: '2026-03-14', descricao: 'Shopee *Vidaoxigni' }]),
    await compra(cartaoId, 'shopee *vidaoxignicajamar bra', 43587, 12, [{ n: 8, meses: 0, data: '2026-03-14', descricao: 'Shopee *Vidaoxignicajamar       Bra' }]),
  ];
  // Mesmo cartão, data, valor e total do Shopee, outra loja: não junta.
  pier = await compra(cartaoId, 'pier seguradora', 43587, 12, [{ n: 8, meses: 0, data: '2026-03-14', descricao: 'Pier Seguradora   Sao Paulo     Bra' }]);
  // Mesma loja e valor, outro cartão: não junta.
  outroCartao = await compra(outroCartaoId, 'hotel monreale respocos de cald bra', 52218, 10, [
    { n: 3, meses: -1, data: '2026-08-08', descricao: 'Hotel Monreale Respocos De Cald Bra' },
  ]);
  // Mesma loja, cartão e valor, outra data de compra: não junta.
  outraData = await compra(cartaoId, 'hotel monreale resor pocos de cald bra', 52218, 10, [
    { n: 1, meses: 0, data: '2026-10-20', descricao: 'Hotel Monreale Resor   Pocos De Cald Bra' },
  ]);
});

afterAll(async () => {
  await sql.end();
});

async function compraDe(descricao: string, cartao = cartaoId) {
  return (await sql`select compra_parcelada_id id from lancamento where estabelecimento = ${descricao} and cartao_id = ${cartao}
    order by compra_parcelada_id`).map((l) => l.id);
}

async function idsDasCompras() {
  return (await sql`select id from compra_parcelada order by id`).map((c) => c.id as number);
}

describe('repararComprasParceladas', () => {
  it('REP-01 junta cada grupo compatível na compra mais antiga e apaga as vazias', async () => {
    const grupos = await repararComprasParceladas(db);

    expect(grupos).toEqual([
      { sobrevivente: hotel[0], mescladas: [hotel[1], hotel[2]], parcelasMovidas: 2 },
      { sobrevivente: shopee[0], mescladas: [shopee[1]], parcelasMovidas: 1 },
    ]);
    expect(await compraDe('Hotel Monreale Respocos De Cald Bra')).toEqual([hotel[0]]);
    expect(await compraDe('Hotel Monreale Resor   Pocos De Cald Bra')).toEqual([hotel[0], outraData].sort((a, b) => a - b));
    expect(await compraDe('Shopee *Vidaoxignicajamar       Bra')).toEqual([shopee[0]]);
    expect(await compraDe('Pier Seguradora   Sao Paulo     Bra')).toEqual([pier]);
    expect(await compraDe('Hotel Monreale Respocos De Cald Bra', outroCartaoId)).toEqual([outroCartao]);

    const ids = await idsDasCompras();
    for (const apagada of [hotel[1], hotel[2], shopee[1]]) expect(ids).not.toContain(apagada);
    for (const mantida of [hotel[0], shopee[0], pier, outroCartao, outraData]) expect(ids).toContain(mantida);
  });

  it('BORDA-04 o reparo junta loja de nome curto com a cidade colada (out) e separada (nov)', async () => {
    const outubro = await compra(outroCartaoId, 'tera treinamentossao paulobra', 11440, 6, [
      { n: 1, meses: -1, data: '2025-11-27', descricao: 'Tera Treinamentossao Paulobra' },
    ]);
    const novembro = await compra(outroCartaoId, 'tera treinamentos sao paulo bra', 11440, 6, [
      { n: 2, meses: 0, data: '2025-11-27', descricao: 'Tera Treinamentos      Sao Paulo     Bra' },
    ]);

    const grupos = await repararComprasParceladas(db);

    expect(grupos).toContainEqual({ sobrevivente: outubro, mescladas: [novembro], parcelasMovidas: 1 });
    expect(await compraDe('Tera Treinamentos      Sao Paulo     Bra', outroCartaoId)).toEqual([outubro]);
    expect(await compraDe('Pier Seguradora   Sao Paulo     Bra')).toEqual([pier]);
  });

  it('REP-02 rodar de novo não muda nada', async () => {
    await repararComprasParceladas(db);
    const antes = await sql`select id, compra_parcelada_id from lancamento order by id`;
    const comprasAntes = await idsDasCompras();

    expect(await repararComprasParceladas(db)).toEqual([]);
    expect(await sql`select id, compra_parcelada_id from lancamento order by id`).toEqual(antes);
    expect(await idsDasCompras()).toEqual(comprasAntes);
  });

  it('REP-03 se uma etapa falha, nada muda', async () => {
    // Uma referência externa à compra hotel[2] faz o delete falhar no meio do reparo.
    await sql`create table if not exists ref_teste_reparo (compra_id integer references compra_parcelada(id))`;
    try {
      await sql`insert into ref_teste_reparo values (${hotel[2]})`;
      const antes = await sql`select id, compra_parcelada_id from lancamento order by id`;
      const comprasAntes = await idsDasCompras();

      await expect(repararComprasParceladas(db)).rejects.toThrow();

      expect(await sql`select id, compra_parcelada_id from lancamento order by id`).toEqual(antes);
      expect(await idsDasCompras()).toEqual(comprasAntes);
    } finally {
      await sql`drop table ref_teste_reparo`;
    }
  });

  it('REP-04 o relatório mostra, por grupo, a compra que fica, as que entraram nela e as parcelas movidas', async () => {
    const linhas = formatarRelatorio(await repararComprasParceladas(db));

    expect(linhas).toEqual([
      `compra ${hotel[0]} <- ${hotel[1]}, ${hotel[2]} (2 parcelas movidas)`,
      `compra ${shopee[0]} <- ${shopee[1]} (1 parcelas movidas)`,
      '2 grupos reparados, 3 compras removidas.',
    ]);
    expect(formatarRelatorio([])).toEqual(['Nenhuma compra parcelada duplicada.']);
  });

  it('REP-05 sem --env o script se recusa a rodar e não toca o banco', async () => {
    const comprasAntes = await idsDasCompras();
    const rodar = promisify(execFile)('npx', ['tsx', 'scripts/reparar-compras-parceladas.ts'], { shell: true, env: { ...process.env, DATABASE_URL: '' } });

    await expect(rodar).rejects.toMatchObject({
      code: 1,
      stderr: expect.stringContaining('Uso: npx tsx scripts/reparar-compras-parceladas.ts --env <arquivo .env>'),
    });
    expect(await idsDasCompras()).toEqual(comprasAntes);
  }, 60_000);
});
