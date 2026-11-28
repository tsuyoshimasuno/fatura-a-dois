import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import * as schema from './schema';

if (!process.env.DATABASE_URL) {
  throw new Error('DATABASE_URL não definida (ver .env.example)');
}

// prepare:false é obrigatório: o pooler do Supabase em modo transaction
// não suporta prepared statements (ver Stack, ARCHITECTURE-SPINE.md).
const MAX_CONEXOES = 10;
const client = postgres(process.env.DATABASE_URL, { prepare: false, max: MAX_CONEXOES });

// Nunca mais consultas em andamento do que conexões. Com as 10 ocupadas, o
// postgres.js manda a próxima consulta numa conexão que ainda espera resposta
// (pipeline), e o pooler em modo transaction deixava essa consulta sem
// resposta por ~37s: a página ficava presa (TEMA-03, abrir o app em outro
// aparelho logo depois de salvar o tema). Aqui a consulta espera uma conexão
// livre. Uma transação ocupa a vaga até terminar; as consultas dentro dela
// usam a conexão reservada e não passam por aqui. O `max_pipeline: 0` do
// postgres.js não serve: ele trava o `begin` das transações.
let livres = MAX_CONEXOES;
const fila: (() => void)[] = [];

async function comVaga<T>(executar: () => PromiseLike<T>): Promise<T> {
  if (livres > 0) livres--;
  else await new Promise<void>((liberar) => fila.push(liberar));
  try {
    return await executar();
  } finally {
    // A conexão já voltou para o pool quando a consulta resolve.
    const proxima = fila.shift();
    if (proxima) proxima();
    else livres++;
  }
}

type Pendente = ReturnType<typeof client.unsafe>;

// O drizzle chama `unsafe(...)`, às vezes `.values()`, e espera o resultado.
function consultaComVaga(pendente: Pendente) {
  let consulta: PromiseLike<unknown> = pendente;
  const envelope = {
    values() {
      consulta = pendente.values();
      return envelope;
    },
    then<A = unknown, B = never>(
      ok?: ((valor: unknown) => A | PromiseLike<A>) | null,
      falha?: ((erro: unknown) => B | PromiseLike<B>) | null,
    ): Promise<A | B> {
      return comVaga(() => consulta).then(ok, falha);
    },
  };
  return envelope;
}

const clienteComVaga = new Proxy(client, {
  get(alvo, chave, receptor) {
    if (chave === 'unsafe') {
      return (...args: Parameters<typeof client.unsafe>) => consultaComVaga(alvo.unsafe(...args));
    }
    if (chave === 'begin') {
      return (...args: Parameters<typeof client.begin>) => comVaga(() => (alvo.begin as (...a: unknown[]) => Promise<unknown>)(...args));
    }
    return Reflect.get(alvo, chave, receptor);
  },
});

export const db = drizzle(clienteComVaga, { schema });
