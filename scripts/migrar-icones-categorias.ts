import { parseArgs } from 'node:util';
import { config } from 'dotenv';
import { asc, eq } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import type { db as dbApp } from '@/db';
import * as schema from '@/db/schema';
import { CHAVE_LEGADA, ICONES, planejarMigracaoIcones, type Chave } from '@/lib/meio-a-meio/icones';

const { categoria } = schema;

// Backfill dos ícones de categoria (CAT-16, CAT-17, CAT-18). Roda ANTES da
// migração 0014 (ícone NOT NULL e único entre as categorias ativas):
// 0013 → este script → 0014.
//
// Uso: npx tsx scripts/migrar-icones-categorias.ts --env <arquivo>
// `--env` é obrigatório: .env.test.local (teste) ou .env.local (produção).

type Executor = Pick<typeof dbApp, 'transaction'>;

function chaveConhecida(icone: string | null): Chave | null {
  if (icone === null) return null;
  if (Object.hasOwn(CHAVE_LEGADA, icone)) return CHAVE_LEGADA[icone];
  return ICONES.some((item) => item.chave === icone) ? (icone as Chave) : null;
}

// Aplica o plano às categorias ativas. Categorias removidas não disputam
// ícone (o índice único é só das ativas), mas o NOT NULL vale para todas:
// a chave antiga é traduzida e a ausente ou desconhecida vira "etiqueta".
// Só atualiza linhas que mudam; devolve quantas mudaram (0 na segunda vez).
// Tudo numa transação (ou savepoint, se já estiver numa): uma falha no meio
// não deixa nenhuma categoria migrada pela metade.
export async function migrarIconesCategorias(executor: Executor): Promise<number> {
  return executor.transaction(async (tx) => {
    const todas = await tx.select().from(categoria).orderBy(asc(categoria.id));
    const ativas = todas.filter((c) => c.removidoEm === null);
    const destino = new Map(planejarMigracaoIcones(ativas).map((p) => [p.id, { icone: p.icone, revisar: p.revisar }]));
    for (const c of todas) {
      if (c.removidoEm !== null) {
        destino.set(c.id, { icone: chaveConhecida(c.icone) ?? 'etiqueta', revisar: c.iconeRevisar });
      }
    }

    let alteradas = 0;
    for (const c of todas) {
      const alvo = destino.get(c.id)!;
      if (alvo.icone === c.icone && alvo.revisar === c.iconeRevisar) continue;
      await tx.update(categoria).set({ icone: alvo.icone, iconeRevisar: alvo.revisar }).where(eq(categoria.id, c.id));
      alteradas++;
    }
    return alteradas;
  });
}

if (process.argv[1]?.endsWith('migrar-icones-categorias.ts')) {
  const { values } = parseArgs({ options: { env: { type: 'string' } } });
  if (!values.env) {
    console.error('Uso: npx tsx scripts/migrar-icones-categorias.ts --env <arquivo .env>');
    process.exit(1);
  }
  config({ path: values.env, override: true, quiet: true });
  const cliente = postgres(process.env.DATABASE_URL!, { prepare: false, max: 1 });
  const db = drizzle(cliente, { schema });
  migrarIconesCategorias(db)
    .then((n) => console.log(`Migração de ícones concluída: ${n} categorias alteradas.`))
    .catch((erro) => {
      console.error('Falha na migração de ícones:', erro);
      process.exitCode = 1;
    })
    .finally(() => cliente.end());
}
