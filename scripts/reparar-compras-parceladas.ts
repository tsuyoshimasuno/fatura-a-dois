import { parseArgs } from 'node:util';
import { config } from 'dotenv';
import { asc, eq, inArray } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import type { db as dbApp } from '@/db';
import * as schema from '@/db/schema';
import { nomesCompativeis } from '@/lib/parcelas/nome-base';

const { compraParcelada, lancamento } = schema;

// Reparo das compras parceladas duplicadas (spec parcelas-duplicadas, REP-01..05).
//
// Desde a fatura de out/2026 o Itaú muda o texto da descrição de um mês para o
// outro, e cada formato novo criou uma `compra_parcelada` nova para a mesma
// compra real. Duas compras são a mesma quando têm o mesmo cartão, valor da
// parcela e total de parcelas, uma parcela na mesma data de compra e nomes
// compatíveis (nome-base). Cada grupo vira a compra mais antiga (menor id): as
// parcelas das outras passam para ela, e as compras vazias são apagadas. Tudo
// numa transação; rodar de novo não muda nada.

type Executor = Pick<typeof dbApp, 'transaction'>;

export type GrupoReparado = {
  sobrevivente: number;
  mescladas: number[];
  parcelasMovidas: number;
};

type Compra = { id: number; chave: string; nomes: string[]; datas: Set<string> };

function mesmaCompra(a: Compra, b: Compra): boolean {
  if (a.chave !== b.chave) return false;
  if (![...a.datas].some((d) => b.datas.has(d))) return false;
  return a.nomes.some((x) => b.nomes.some((y) => nomesCompativeis(x, y)));
}

export async function repararComprasParceladas(executor: Executor): Promise<GrupoReparado[]> {
  return executor.transaction(async (tx) => {
    const linhas = await tx
      .select({
        id: compraParcelada.id,
        cartaoId: compraParcelada.cartaoId,
        valor: compraParcelada.valorParcelaCentavos,
        total: compraParcelada.totalParcelas,
        nomeCompra: compraParcelada.estabelecimentoNormalizado,
        nomeParcela: lancamento.estabelecimento,
        data: lancamento.data,
      })
      .from(compraParcelada)
      .innerJoin(lancamento, eq(lancamento.compraParceladaId, compraParcelada.id))
      .orderBy(asc(compraParcelada.id));

    const compras = new Map<number, Compra>();
    for (const l of linhas) {
      let c = compras.get(l.id);
      if (!c) {
        c = { id: l.id, chave: `${l.cartaoId}|${l.valor}|${l.total}`, nomes: [l.nomeCompra], datas: new Set() };
        compras.set(l.id, c);
      }
      c.nomes.push(l.nomeParcela);
      c.datas.add(String(l.data));
    }

    // Componentes conexos: A~B quando são a mesma compra; o grupo fica com o menor id.
    const lista = [...compras.values()].sort((a, b) => a.id - b.id);
    const pai = new Map(lista.map((c) => [c.id, c.id]));
    const raiz = (id: number): number => {
      let r = id;
      while (pai.get(r) !== r) r = pai.get(r)!;
      return r;
    };
    for (let i = 0; i < lista.length; i++) {
      for (let j = i + 1; j < lista.length; j++) {
        if (!mesmaCompra(lista[i], lista[j])) continue;
        const [ra, rb] = [raiz(lista[i].id), raiz(lista[j].id)];
        if (ra !== rb) pai.set(Math.max(ra, rb), Math.min(ra, rb));
      }
    }

    const grupos = new Map<number, number[]>();
    for (const c of lista) {
      const r = raiz(c.id);
      if (r !== c.id) grupos.set(r, [...(grupos.get(r) ?? []), c.id]);
    }

    const relatorio: GrupoReparado[] = [];
    for (const [sobrevivente, mescladas] of grupos) {
      const movidas = await tx
        .update(lancamento)
        .set({ compraParceladaId: sobrevivente })
        .where(inArray(lancamento.compraParceladaId, mescladas))
        .returning({ id: lancamento.id });
      await tx.delete(compraParcelada).where(inArray(compraParcelada.id, mescladas));
      relatorio.push({ sobrevivente, mescladas, parcelasMovidas: movidas.length });
    }
    return relatorio;
  });
}

export function formatarRelatorio(grupos: GrupoReparado[]): string[] {
  if (grupos.length === 0) return ['Nenhuma compra parcelada duplicada.'];
  return [
    ...grupos.map(
      (g) => `compra ${g.sobrevivente} <- ${g.mescladas.join(', ')} (${g.parcelasMovidas} parcelas movidas)`
    ),
    `${grupos.length} grupos reparados, ${grupos.reduce((s, g) => s + g.mescladas.length, 0)} compras removidas.`,
  ];
}

if (process.argv[1]?.endsWith('reparar-compras-parceladas.ts')) {
  const { values } = parseArgs({ options: { env: { type: 'string' } } });
  if (!values.env) {
    console.error('Uso: npx tsx scripts/reparar-compras-parceladas.ts --env <arquivo .env>');
    process.exit(1);
  }
  config({ path: values.env, override: true, quiet: true });
  const cliente = postgres(process.env.DATABASE_URL!, { prepare: false, max: 1 });
  const db = drizzle(cliente, { schema });
  repararComprasParceladas(db)
    .then((grupos) => formatarRelatorio(grupos).forEach((linha) => console.log(linha)))
    .catch((erro) => {
      console.error('Falha no reparo das compras parceladas; nada foi alterado:', erro);
      process.exitCode = 1;
    })
    .finally(() => cliente.end());
}
