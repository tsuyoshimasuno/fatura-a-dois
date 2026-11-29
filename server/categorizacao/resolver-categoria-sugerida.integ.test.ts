import postgres from 'postgres';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { semear } from '@/e2e/seed/seed';
import { resolverCategoriaSugerida } from './resolver-categoria-sugerida';

// Spec parcelas-duplicadas, P2: sugestão pelo nome da loja, não pela cidade
// que o Itaú cola na descrição desde out/2026.
const sql = postgres(process.env.DATABASE_URL!, { prepare: false, max: 1 });
let cat: Record<string, number>;

async function regra(padrao: string, categoria: string, minutosAtras: number) {
  await sql`insert into regra_categorizacao (padrao_estabelecimento, categoria_id, atualizado_em)
    values (${padrao}, ${cat[categoria]}, now() - make_interval(mins => ${minutosAtras}))`;
}

beforeEach(async () => {
  await semear();
  await sql`delete from regra_categorizacao`;
  const linhas = await sql`select id, nome from categoria where removido_em is null`;
  cat = Object.fromEntries(linhas.map((l) => [l.nome, l.id]));
});

afterAll(async () => {
  await sql.end();
});

describe('resolverCategoriaSugerida', () => {
  it('CATS-01 uma regra compatível dá a categoria; entre várias, a mais recente', async () => {
    await regra('hotel monreale res', 'Casa', 30);
    await regra('hotel monreale respocos de cald bra', 'Restaurantes', 10);
    await regra('tera treinamentos', 'Assinaturas', 5);

    expect(await resolverCategoriaSugerida('Hotel Monreale Resor   Pocos De Cald Bra')).toBe(cat.Restaurantes);
    expect(await resolverCategoriaSugerida('Tera Treinamentos      Sao Paulo     Bra')).toBe(cat.Assinaturas);
  });

  it('CATS-01 a regra compatível vence uma regra mais recente que só é parecida', async () => {
    await regra('livelo', 'Mercado', 60);
    await regra('lively store', 'Farmácia', 1);

    expect(await resolverCategoriaSugerida('Livelo            Santana De Pa Bra')).toBe(cat.Mercado);
  });

  it('CATS-02 sem regra compatível, compara os nomes-base por similaridade', async () => {
    await regra('drogaria sao paulo', 'Farmácia', 10);

    // "drogaria s paulo" não é começo de "drogaria sao paulo", mas é parecido.
    expect(await resolverCategoriaSugerida('Drogaria S Paulo  Santo Andre   Bra')).toBe(cat['Farmácia']);
  });

  it('CATS-03 lojas diferentes com a mesma cidade colada não se confundem', async () => {
    await regra('restaurante xsao paulobra', 'Restaurantes', 1);
    await regra('apple.com/bill', 'Assinaturas', 60);

    expect(await resolverCategoriaSugerida('Apple.com/billsao Paulobra')).toBe(cat.Assinaturas);
    expect(await resolverCategoriaSugerida('Padaria Nova Erasao Paulobra')).toBeNull();
  });

  it('CATS-03 numa loja de nome curto, a cidade colada não puxa a categoria de outra loja', async () => {
    await regra('bar zesao paulobra', 'Restaurantes', 1);
    await regra('apple.com/billsao paulobra', 'Assinaturas', 60);

    expect(await resolverCategoriaSugerida('Uber Xsao Paulobra')).toBeNull();
    // Mesmo prefixo de meio de pagamento, lojas diferentes, mesma cidade colada.
    await regra('pag*joaosao paulobra', 'Mercado', 1);
    expect(await resolverCategoriaSugerida('Pag*Mariasao Paulobra')).toBeNull();
    // A regra curta no formato de outubro ainda serve à mesma loja no formato de novembro.
    expect(await resolverCategoriaSugerida('Apple.com/bill    Sao Paulo     Bra')).toBe(cat.Assinaturas);
  });

  it('CATS-04 sem regra que combine, fica sem categoria', async () => {
    await regra('hotel monreale res', 'Casa', 1);

    expect(await resolverCategoriaSugerida('Posto Shell')).toBeNull();
    expect(await resolverCategoriaSugerida('   ')).toBeNull();
  });
});
