import { sql } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import * as schema from '@/db/schema';
import { CATEGORIAS_LEGADAS, semear } from '@/e2e/seed/seed';
import { migrarIconesCategorias } from './migrar-icones-categorias';

const cliente = postgres(process.env.DATABASE_URL!, { prepare: false, max: 1 });
const db = drizzle(cliente, { schema });
type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

class Desfazer extends Error {}

beforeEach(async () => {
  await semear();
});

afterAll(async () => {
  await cliente.end();
});

// O banco de teste já está na 0014, que não aceita o estado antigo. Cada
// teste recria esse estado numa transação desfeita no fim: tira o NOT NULL e
// o índice único, volta as categorias do seed às chaves antigas (uma nula,
// duas com "mercado") e acrescenta as chaves antigas que faltavam, uma chave
// desconhecida e duas categorias removidas.
async function comEstadoAntigo(corpo: (tx: Tx) => Promise<void>): Promise<void> {
  try {
    await db.transaction(async (tx) => {
      await tx.execute(sql`drop index categoria_icone_ativa_idx`);
      await tx.execute(sql`alter table categoria alter column icone drop not null`);
      for (const c of CATEGORIAS_LEGADAS) {
        await tx.execute(sql`update categoria set icone = ${c.icone}, icone_revisar = ${c.iconeRevisar} where nome = ${c.nome}`);
      }
      await tx.execute(sql`insert into categoria (nome, icone) values ('Cinema', 'lazer'), ('Diversos', 'outro'), ('Xpto', 'foguete')`);
      await tx.execute(sql`insert into categoria (nome, icone, removido_em) values ('Antiga', null, now()), ('Velha', 'lazer', now())`);
      await corpo(tx);
      throw new Desfazer();
    });
  } catch (erro) {
    if (!(erro instanceof Desfazer)) throw erro;
  }
}

async function categorias(tx: Tx) {
  const linhas = await tx.execute<{ nome: string; icone: string | null; icone_revisar: boolean; removida: boolean }>(
    sql`select nome, icone, icone_revisar, removido_em is not null as removida from categoria order by id`,
  );
  return [...linhas];
}

describe('migrar-icones-categorias', () => {
  it('CAT-16 CAT-17 nulos e repetidos viram ícones únicos: sugestão pelo nome, ou o primeiro livre marcado revisar', async () => {
    await comEstadoAntigo(async (tx) => {
      expect(await migrarIconesCategorias(tx)).toBe(12);
      expect(await categorias(tx)).toEqual([
        { nome: 'Mercado', icone: 'carrinho', icone_revisar: false, removida: false },
        { nome: 'Transporte', icone: 'carro', icone_revisar: false, removida: false },
        { nome: 'Casa', icone: 'casa', icone_revisar: false, removida: false },
        // nulo: a sugestão pelo nome
        { nome: 'Restaurantes', icone: 'talheres', icone_revisar: false, removida: false },
        // repetido de Mercado, criada depois: a sugestão está ocupada, entra o primeiro livre
        { nome: 'Supermercado', icone: 'cafe', icone_revisar: true, removida: false },
        { nome: 'Farmácia', icone: 'coracao', icone_revisar: false, removida: false },
        { nome: 'Assinaturas', icone: 'raio', icone_revisar: false, removida: false },
        { nome: 'Cinema', icone: 'play', icone_revisar: false, removida: false },
        { nome: 'Diversos', icone: 'etiqueta', icone_revisar: false, removida: false },
        // chave desconhecida e nome sem sugestão: o primeiro livre
        { nome: 'Xpto', icone: 'combustivel', icone_revisar: true, removida: false },
        // removidas não disputam ícone, mas deixam de ser nulas
        { nome: 'Antiga', icone: 'etiqueta', icone_revisar: false, removida: true },
        { nome: 'Velha', icone: 'play', icone_revisar: false, removida: true },
      ]);
      const [repetidos] = await tx.execute<{ n: number }>(
        sql`select count(*)::int as n from (select icone from categoria where removido_em is null group by icone having count(*) > 1) d`,
      );
      expect(repetidos.n).toBe(0);
    });
  });

  it('CAT-18 as 7 chaves antigas viram os ícones novos', async () => {
    await comEstadoAntigo(async (tx) => {
      await migrarIconesCategorias(tx);
      const porNome = new Map((await categorias(tx)).map((c) => [c.nome, c.icone]));
      expect({
        mercado: porNome.get('Mercado'),
        transporte: porNome.get('Transporte'),
        saude: porNome.get('Farmácia'),
        lazer: porNome.get('Cinema'),
        moradia: porNome.get('Casa'),
        contas: porNome.get('Assinaturas'),
        outro: porNome.get('Diversos'),
      }).toEqual({
        mercado: 'carrinho',
        transporte: 'carro',
        saude: 'coracao',
        lazer: 'play',
        moradia: 'casa',
        contas: 'raio',
        outro: 'etiqueta',
      });
    });
  });

  it('CAT-16 rodar de novo não muda nada, e a 0014 aplica sobre o resultado', async () => {
    await comEstadoAntigo(async (tx) => {
      await migrarIconesCategorias(tx);
      const primeira = await categorias(tx);
      expect(await migrarIconesCategorias(tx)).toBe(0);
      expect(await categorias(tx)).toEqual(primeira);
      await tx.execute(sql`alter table categoria alter column icone set not null`);
      await tx.execute(sql`create unique index categoria_icone_ativa_idx on categoria using btree (icone) where removido_em is null`);
    });
  });

  it('CAT-16 a migração é uma transação: sem ícone livre para todas, nenhuma categoria muda', async () => {
    await comEstadoAntigo(async (tx) => {
      // 10 ativas + 15 sem ícone = 25 ativas para 24 ícones.
      for (let i = 1; i <= 15; i++) {
        await tx.execute(sql`insert into categoria (nome, icone) values (${`Sem nome ${i}`}, null)`);
      }
      const antes = await categorias(tx);
      await expect(migrarIconesCategorias(tx)).rejects.toThrow('Mais de 24 categorias ativas: não há ícone livre.');
      expect(await categorias(tx)).toEqual(antes);
    });
  });
});
