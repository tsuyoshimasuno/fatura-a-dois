import postgres from 'postgres';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { semear } from '@/e2e/seed/seed';
import { listarCategoriasComUso } from './listar-categorias-com-uso';

const sql = postgres(process.env.DATABASE_URL!, { prepare: false, max: 1 });
let ano: number;
let mes: number;

async function idDe(nome: string): Promise<number> {
  const [linha] = await sql`select id from categoria where nome = ${nome}`;
  return linha.id;
}

beforeAll(async () => {
  ({ ano, mes } = await semear());
});

afterAll(async () => {
  await sql.end();
});

describe('listarCategoriasComUso', () => {
  it('CAT-01 cada categoria ativa com ícone, revisar, lançamentos da competência e o valor de cada pessoa (azul, rosa)', async () => {
    const semId = (await listarCategoriasComUso(ano, mes)).map(({ id, ...resto }) => {
      expect(id).toBeTypeOf('number');
      return resto;
    });

    expect(semId).toEqual([
      { nome: 'Assinaturas', icone: 'raio', revisar: false, qtd: 0, aCentavos: 0, bCentavos: 0 },
      { nome: 'Casa', icone: 'casa', revisar: false, qtd: 1, aCentavos: 0, bCentavos: 15000 },
      { nome: 'Farmácia', icone: 'coracao', revisar: false, qtd: 1, aCentavos: 0, bCentavos: 4590 },
      { nome: 'Mercado', icone: 'carrinho', revisar: false, qtd: 1, aCentavos: 18990, bCentavos: 0 },
      // R$ 120 dividido ao meio com a Milena; o iFood do cartão pendente conta só na quantidade
      { nome: 'Restaurantes', icone: 'talheres', revisar: false, qtd: 2, aCentavos: 6000, bCentavos: 6000 },
      { nome: 'Supermercado', icone: 'cafe', revisar: true, qtd: 1, aCentavos: 0, bCentavos: 23410 },
      // Uber menos o estorno; o Posto Shell do cartão pendente conta só na quantidade
      { nome: 'Transporte', icone: 'carro', revisar: false, qtd: 3, aCentavos: 0, bCentavos: 0 },
    ]);
  });

  it('EDGE-02 uma categoria sem lançamento na competência tem uso zero', async () => {
    const assinaturas = (await listarCategoriasComUso(ano, mes)).find((c) => c.nome === 'Assinaturas');
    expect(assinaturas).toEqual({
      id: await idDe('Assinaturas'),
      nome: 'Assinaturas',
      icone: 'raio',
      revisar: false,
      qtd: 0,
      aCentavos: 0,
      bCentavos: 0,
    });

    // Outra competência: toda categoria sem uso.
    const vazia = await listarCategoriasComUso(ano - 1, mes);
    expect(vazia).toHaveLength(7);
    expect(vazia.every((c) => c.qtd === 0 && c.aCentavos === 0 && c.bCentavos === 0)).toBe(true);
  });

  it('CAT-01 só a competência pedida e só categorias ativas; cartão "não é do casal" fica de fora', async () => {
    const casa = await idDe('Casa');
    const [rejeitado] = await sql`select id from cartao where terceiro`;
    const [doTsuyoshi] = await sql`select id from cartao where numero_mascarado like '%1111'`;
    const mesAnterior = mes === 1 ? { a: ano - 1, m: 12 } : { a: ano, m: mes - 1 };
    await sql`insert into lancamento (competencia_ano, competencia_mes, data, estabelecimento, valor_centavos, cartao_id, categoria_id) values
      (${ano}, ${mes}, ${`${ano}-${String(mes).padStart(2, '0')}-15`}, 'Loja de terceiro', 9900, ${rejeitado.id}, ${casa}),
      (${mesAnterior.a}, ${mesAnterior.m}, ${`${mesAnterior.a}-${String(mesAnterior.m).padStart(2, '0')}-15`}, 'Leroy', 5000, ${doTsuyoshi.id}, ${casa})`;
    await sql`update categoria set removido_em = now() where nome = 'Assinaturas'`;

    const lista = await listarCategoriasComUso(ano, mes);
    expect(lista.map((c) => c.nome)).not.toContain('Assinaturas');
    expect(lista.find((c) => c.nome === 'Casa')).toMatchObject({ qtd: 1, aCentavos: 0, bCentavos: 15000 });
  });
});
