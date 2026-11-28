import postgres from 'postgres';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { semear } from '@/e2e/seed/seed';
import { listarCartoesAtribuidos, listarCartoesPendentes } from './mapear-cartao';

const sql = postgres(process.env.DATABASE_URL!, { prepare: false, max: 1 });
let ano: number;
let mes: number;

const dia = (a: number, m: number, d: number) => `${a}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;

async function cartaoPorFinal(final4: string) {
  const [linha] = await sql`select id from cartao where numero_mascarado like ${`%${final4}`}`;
  return linha.id as number;
}

async function idPorEmail(email: string): Promise<string> {
  const [linha] = await sql`select id from auth.users where email = ${email}`;
  return linha.id;
}

beforeEach(async () => {
  ({ ano, mes } = await semear());
});

afterAll(async () => {
  await sql.end();
});

describe('listarCartoesPendentes', () => {
  it('CAR-02 o cartão pendente traz a competência em que apareceu, a quantidade, a soma e o primeiro uso', async () => {
    const pendentes = await listarCartoesPendentes();
    expect(pendentes).toHaveLength(1);
    const [pendente] = pendentes;
    expect(pendente.numeroMascarado.slice(-4)).toBe('4821');
    expect({
      competencia: pendente.competencia,
      qtdLancamentos: pendente.qtdLancamentos,
      somaCentavos: pendente.somaCentavos,
      primeiroUso: pendente.primeiroUso,
    }).toEqual({
      competencia: { ano, mes },
      qtdLancamentos: 3,
      somaCentavos: 20000 + 5590 + 5590,
      primeiroUso: dia(ano, mes, 10),
    });
  });

  it('CAR-02 com lançamentos em duas competências: a competência é a primeira, e quantidade, soma e primeiro uso cobrem todos', async () => {
    const pendente = await cartaoPorFinal('4821');
    const anterior = mes === 1 ? { a: ano - 1, m: 12 } : { a: ano, m: mes - 1 };
    await sql`insert into lancamento (competencia_ano, competencia_mes, data, estabelecimento, valor_centavos, cartao_id)
      values (${anterior.a}, ${anterior.m}, ${dia(anterior.a, anterior.m, 26)}, 'Padaria', 1000, ${pendente})`;
    // Um cartão novo sem lançamento nenhum.
    await sql`insert into cartao (numero_mascarado, nome_titular, tipo_cartao) values ('XXXX.XXXX.XXXX.9999', 'NOVO', 'Visa')`;

    const pendentes = await listarCartoesPendentes();
    expect(pendentes.map((p) => ({ final4: p.numeroMascarado.slice(-4), competencia: p.competencia, qtd: p.qtdLancamentos, soma: p.somaCentavos, primeiroUso: p.primeiroUso }))).toEqual([
      { final4: '4821', competencia: { ano: anterior.a, mes: anterior.m }, qtd: 4, soma: 31180 + 1000, primeiroUso: dia(anterior.a, anterior.m, 26) },
      { final4: '9999', competencia: null, qtd: 0, soma: 0, primeiroUso: null },
    ]);
  });
});

describe('listarCartoesAtribuidos', () => {
  it('CAR-05 por pessoa, azul primeiro, cada cartão com os 4 dígitos e a soma dos lançamentos da competência', async () => {
    const tsuyoshi = await idPorEmail('tsuyoshi.teste@fatura-a-dois.test');
    const milena = await idPorEmail('milena.teste@fatura-a-dois.test');
    const cartaoT = await cartaoPorFinal('1111');
    const cartaoM = await cartaoPorFinal('2222');
    // Lançamento de outra competência não entra.
    const anterior = mes === 1 ? { a: ano - 1, m: 12 } : { a: ano, m: mes - 1 };
    await sql`insert into lancamento (competencia_ano, competencia_mes, data, estabelecimento, valor_centavos, cartao_id)
      values (${anterior.a}, ${anterior.m}, ${dia(anterior.a, anterior.m, 20)}, 'Antigo', 77700, ${cartaoT})`;

    const grupos = await listarCartoesAtribuidos(ano, mes);
    expect(grupos.map((g) => ({ usuarioId: g.pessoa.usuarioId, nome: g.pessoa.nome, cor: g.pessoa.cor, cartoes: g.cartoes }))).toEqual([
      // Pão de Açúcar + Uber + Restaurante (bruto, a divisão não conta aqui) - estorno
      { usuarioId: tsuyoshi, nome: 'Tsuyoshi', cor: 'azul', cartoes: [{ id: cartaoT, final4: '1111', somaCentavos: 18990 + 3450 + 12000 - 3450 }] },
      { usuarioId: milena, nome: 'Milena', cor: 'rosa', cartoes: [{ id: cartaoM, final4: '2222', somaCentavos: 4590 + 23410 + 15000 }] },
    ]);
  });

  it('CAR-05 uma pessoa com dois cartões tem os dois, com a soma de cada um', async () => {
    const tsuyoshi = await idPorEmail('tsuyoshi.teste@fatura-a-dois.test');
    const pendente = await cartaoPorFinal('4821');
    await sql`update cartao set usuario_id = ${tsuyoshi} where id = ${pendente}`;

    const [azul] = await listarCartoesAtribuidos(ano, mes);
    expect(azul.cartoes.map((c) => ({ final4: c.final4, somaCentavos: c.somaCentavos }))).toEqual([
      { final4: '1111', somaCentavos: 30990 },
      { final4: '4821', somaCentavos: 31180 },
    ]);
  });

  it('EDGE-03 uma pessoa sem cartão atribuído vem com a lista vazia', async () => {
    const tsuyoshi = await idPorEmail('tsuyoshi.teste@fatura-a-dois.test');
    await sql`update cartao set usuario_id = ${tsuyoshi} where numero_mascarado like '%2222'`;

    const grupos = await listarCartoesAtribuidos(ano, mes);
    expect(grupos.map((g) => ({ nome: g.pessoa.nome, finais: g.cartoes.map((c) => c.final4) }))).toEqual([
      { nome: 'Tsuyoshi', finais: ['1111', '2222'] },
      { nome: 'Milena', finais: [] },
    ]);
  });
});
