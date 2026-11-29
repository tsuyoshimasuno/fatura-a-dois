import { and, eq, isNull, sql } from 'drizzle-orm';
import { db } from '@/db';
import { categoria, regraCategorizacao } from '@/db/schema';
import { nomeBase, TAMANHO_NOME_BASE } from '@/lib/parcelas/nome-base';

// `db` e uma transação (`tx`) expõem os mesmos métodos de consulta usados
// aqui, mas são tipos nominalmente distintos no drizzle -- este tipo
// estrutural permite chamar esta função tanto fora quanto dentro de uma
// transação em andamento (mesmo padrão de `gerenciar-categorias.ts`).
type Executor = Pick<typeof db, 'select'>;

// Limiar de similaridade (`pg_trgm`) acima do qual uma regra memorizada é
// considerada um match para o estabelecimento normalizado de um lançamento.
// Decisão de tuning (não invariante, AD-3) -- ajustável sem mudar a forma da
// consulta abaixo.
const LIMIAR_SIMILARIDADE = 0.3;
// Caracteres do começo do nome-base que a regra parecida (sem ser compatível)
// tem de compartilhar com o lançamento (spec parcelas-duplicadas, CATS-03).
// Oito, não quatro: prefixos de meio de pagamento ("pag*", "ifd*", "mp *",
// "shopee *") são comuns a lojas diferentes, e com quatro a cidade colada
// ainda decidia ("Pag*Mariasao Paulobra" pegava a categoria de "Pag*Joao...").
const INICIO_DA_LOJA = 8;

// Única função de resolução de categoria sugerida (AD-3) -- nenhum outro
// ponto do código deve decidir isso de forma independente. Recebe o
// executor (db global ou uma transação já aberta) para que a Story 3.3
// possa consultar `regra_categorizacao` dentro da mesma transação de
// `upload.ts` que insere o lançamento -- o call site já passa `tx` desde
// esta story, então a Story 3.3 não precisa alterar `upload.ts` de novo.
//
// Story 3.2: implementou só o fallback -- sempre retornava `null` ("sem
// categoria"), porque a tabela `regra_categorizacao` (regra memorizada
// fuzzy, AD-3) só foi criada na Story 3.3.
//
// Story 3.3 (esta): estende o corpo desta mesma função para normalizar
// `estabelecimento` (via `normalizarEstabelecimento`, AD-9) e consultar
// `regra_categorizacao` (fuzzy match via `similarity()`, prioridade por
// `atualizadoEm` mais recente entre as regras acima do limiar) antes de cair
// no fallback -- sem introduzir uma segunda função paralela.
export async function resolverCategoriaSugerida(
  estabelecimento: string,
  executor: Executor = db
): Promise<number | null> {
  // Spec parcelas-duplicadas, CATS-01..04: desde out/2026 o Itaú cola a
  // cidade ao nome ("Apple.com/billsao Paulobra"), e regras aprendidas nesse
  // formato compartilham o texto da cidade. Compara só o nome-base (os 18
  // primeiros caracteres normalizados) da regra e do lançamento: primeiro uma
  // regra compatível (um nome-base é o começo do outro), depois a
  // similaridade entre nomes-base. A mais recente vence nos dois casos.
  const base = nomeBase(estabelecimento);
  if (base === '') return null;
  // Mesmo nome-base de `lib/parcelas/nome-base.ts`, calculado no banco: os 18
  // primeiros caracteres da regra (já normalizada), sem espaços.
  const baseRegra = sql`replace(left(${regraCategorizacao.padraoEstabelecimento}, ${TAMANHO_NOME_BASE}), ' ', '')`;

  const [compativel] = await executor
    .select({ categoriaId: regraCategorizacao.categoriaId })
    .from(regraCategorizacao)
    .innerJoin(categoria, eq(regraCategorizacao.categoriaId, categoria.id))
    .where(
      and(
        isNull(categoria.removidoEm),
        sql`${baseRegra} <> ''`,
        sql`(starts_with(${base}, ${baseRegra}) or starts_with(${baseRegra}, ${base}))`
      )
    )
    .orderBy(sql`${regraCategorizacao.atualizadoEm} DESC`)
    .limit(1);

  if (compativel) {
    return compativel.categoriaId;
  }

  const normalizado = base;

  // Join com `categoria` + filtro de ativa: defesa em profundidade contra a
  // regra apontar para uma categoria já removida (soft-delete). Sob operação
  // normal isso nunca deveria acontecer -- `removerCategoria` já redireciona
  // ou apaga toda regra da categoria removida na mesma transação -- mas essa
  // consulta não deve confiar cegamente nesse invariante sendo mantido por
  // todo caminho de escrita futuro.
  const [regra] = await executor
    .select({ categoriaId: regraCategorizacao.categoriaId })
    .from(regraCategorizacao)
    .innerJoin(categoria, eq(regraCategorizacao.categoriaId, categoria.id))
    .where(
      and(
        isNull(categoria.removidoEm),
        sql`similarity(${baseRegra}, ${normalizado}) > ${LIMIAR_SIMILARIDADE}`,
        // Numa loja de nome curto, o nome-base é quase todo a cidade colada;
        // sem esta trava, "Uber Xsao Paulobra" pegaria a categoria de
        // "Bar Zesao Paulobra" (CATS-03). O começo da loja tem de bater.
        sql`left(${baseRegra}, ${INICIO_DA_LOJA}) = left(${normalizado}, ${INICIO_DA_LOJA})`
      )
    )
    .orderBy(sql`${regraCategorizacao.atualizadoEm} DESC`)
    .limit(1);

  if (regra) {
    return regra.categoriaId;
  }

  return null;
}
