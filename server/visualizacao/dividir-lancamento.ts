'use server';

import { and, eq, gte, isNotNull, isNull, ne, sql } from 'drizzle-orm';
import { revalidatePath } from 'next/cache';
import { db } from '@/db';
import { cartao, lancamento } from '@/db/schema';
import { listarContasCasal } from '@/server/ingestao/mapear-cartao';
import { createClient } from '@/lib/supabase/server';

type ResultadoOperacao = { ok: boolean; message?: string };

// Invalidação de cache é uma preocupação à parte da escrita em si -- uma
// falha aqui nunca deve ser reportada como falha da mutação que já foi
// persistida, mesmo padrão de `corrigir-categoria.ts`/`gerenciar-categorias.ts`.
function safeRevalidate(path: string): void {
  try {
    revalidatePath(path);
  } catch (error) {
    console.error(`Falha ao revalidar ${path}:`, error);
  }
}

type ContextoLancamento = {
  cartaoUsuarioId: string | null;
  valorCentavos: number;
  divisaoValorCentavos: number | null;
  compraParceladaId: number | null;
  parcelaNumero: number | null;
};

// `db` e uma transação (`tx`) expõem os mesmos métodos de consulta usados
// aqui, mas são tipos nominalmente distintos no drizzle -- mesmo padrão
// estrutural já usado em `identificar-compra-parcelada.ts`/`repasse-lancamento.ts`.
type Executor = Pick<typeof db, 'update'>;

// Divisão (Epic 6, Story 6.2) só faz sentido sobre um lançamento com titular
// já mapeado (Story 2.3) -- checado no WHERE/validação, não só na UI, mesmo
// espírito dos guards já usados em `mapear-cartao.ts`/`repasse-lancamento.ts`.
// Também traz `valorCentavos`/`divisaoValorCentavos` atual (para validação de
// limite e para o guard de concorrência) e `compraParceladaId`/`parcelaNumero`
// (para a propagação a parcelas irmãs). Lida fora da transação de escrita com
// segurança: nenhum módulo do app faz UPDATE em `compraParceladaId`/
// `parcelaNumero`/`valorCentavos` de um `lancamento` existente fora do merge
// por delta de `server/ingestao/upload.ts` (que só toca `valorCentavos`, e
// nesse caso o clamp em `divisaoValorCentavos` é responsabilidade dele, não
// desta leitura) -- sem corrida real entre esta leitura e a escrita abaixo.
async function obterContextoLancamento(lancamentoId: number): Promise<ContextoLancamento | null> {
  const [linha] = await db
    .select({
      cartaoUsuarioId: cartao.usuarioId,
      valorCentavos: lancamento.valorCentavos,
      divisaoValorCentavos: lancamento.divisaoValorCentavos,
      compraParceladaId: lancamento.compraParceladaId,
      parcelaNumero: lancamento.parcelaNumero,
    })
    .from(lancamento)
    .innerJoin(cartao, eq(lancamento.cartaoId, cartao.id))
    .where(eq(lancamento.id, lancamentoId));

  return linha ?? null;
}

// `divididoPor`/`divididoEm` registram só a última ação (dividir, editar
// valor ou remover), não um histórico completo -- suficiente para investigar
// uma divergência encontrada meses depois, sem precisar de uma tabela
// dedicada. É só o rastro auxiliar, nunca o dado que a mutação em si depende
// -- uma falha em resolver "quem" (sessão indisponível, erro transitório do
// Supabase) degrada para `null` em vez de derrubar a divisão inteira, mesmo
// princípio de degradação graciosa já usado em `listarContasCasal()`.
async function obterQuemFezAAcao(): Promise<string | null> {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    return user?.id ?? null;
  } catch (error) {
    console.error('Falha ao resolver quem fez a ação de divisão:', error);
    return null;
  }
}

// Propaga a divisão (ou a remoção) para parcelas reais IRMÃS já existentes da
// mesma compra, sempre com o mesmo valor FIXO em reais (nunca proporção/
// percentual, Boundaries da spec) -- mesmo achado do review pass 1 de
// `repasse-lancamento.ts`: sem isso, dividir uma parcela que não é a de maior
// `parcelaNumero` conhecida deixava a parcela real mais recente com o estado
// antigo, e tanto a projeção de parcelas futuras quanto a herança no próximo
// upload (que sempre partem da parcela de maior número conhecida) ficavam
// cegas à divisão. Nunca retroage a parcelas anteriores (`parcelaNumero`
// menor) -- competências já fechadas permanecem como estavam.
//
// `LEAST(valor, valor_centavos)` (achado real do review adversarial, Blind
// Hunter + Edge Case Hunter, convergente): parcelas de uma mesma compra nem
// sempre têm o mesmo `valorCentavos` (ex.: arredondamento na última parcela
// de um parcelamento) -- propagar o valor fixo sem clamp podia gravar uma
// parcela irmã com `divisaoValorCentavos > valorCentavos`, violando o
// invariante e inflando o total de quem recebe (`resumo-gastos.ts`) além do
// valor real da parcela. Calculado dentro do próprio UPDATE (não em JS antes
// dele) para nunca depender de uma leitura potencialmente desatualizada do
// `valorCentavos` de cada parcela irmã.
//
// `CASE WHEN valor_centavos > 0` (achado real do review adversarial pass 2,
// Edge Case Hunter, confirmado lendo `parse-planilha-itau.ts`: a planilha do
// Itaú permite valor negativo, estorno/reembolso é um lançamento real
// possível): uma parcela irmã com `valorCentavos <= 0` não tem NENHUM valor
// positivo válido para dividir (a constraint do banco exige
// `divisaoValorCentavos > 0`) -- sem este guard, o `LEAST` ainda calcularia
// um valor não-positivo pra ela, violando a constraint e abortando a
// transação inteira. Nesse caso, a parcela irmã simplesmente não participa
// da divisão (`divisaoParaId`/`divisaoValorCentavos` ficam nulos nela,
// mantendo o par -- nunca um sem o outro).
async function propagarParaParcelasIrmas(
  tx: Executor,
  lancamentoId: number,
  contexto: ContextoLancamento,
  divisaoParaId: string | null,
  divisaoValorCentavos: number | null,
  divididoPor: string | null,
  agora: Date
): Promise<void> {
  if (contexto.compraParceladaId === null || contexto.parcelaNumero === null) return;

  await tx
    .update(lancamento)
    .set({
      divisaoParaId:
        divisaoParaId === null
          ? null
          : sql`CASE WHEN ${lancamento.valorCentavos} > 0 THEN ${divisaoParaId}::uuid ELSE NULL END`,
      divisaoValorCentavos:
        divisaoValorCentavos === null
          ? null
          : sql`CASE WHEN ${lancamento.valorCentavos} > 0 THEN LEAST(${divisaoValorCentavos}, ${lancamento.valorCentavos}) ELSE NULL END`,
      divididoPor,
      divididoEm: agora,
    })
    .where(
      and(
        eq(lancamento.compraParceladaId, contexto.compraParceladaId),
        gte(lancamento.parcelaNumero, contexto.parcelaNumero),
        ne(lancamento.id, lancamentoId)
      )
    );
}

// Cria OU edita a divisão -- mesma função para os dois casos (a mesma ação
// "Confirmar" no painel expansível serve tanto pra dividir pela primeira vez
// quanto pra ajustar o valor de uma divisão já existente, Design Notes/UX da
// spec). Repasse total (Story 6.1) é o caso degenerado `valorCentavos ===
// total` -- nunca um caminho de código separado.
//
// `valorAnteriorEsperado` é o `divisaoValorCentavos` que o CLIENTE tinha em
// mãos quando abriu/preencheu o painel (`null` se via o lançamento como
// ainda não dividido) -- não um valor relido pelo servidor. Achado real
// (Edge Case Hunter, verificado por teste ponta a ponta contra produção real
// com duas chamadas concorrentes): se o guard de concorrência comparasse
// contra um estado relido de dentro desta própria função, uma segunda ação
// que só processa DEPOIS da primeira já ter aplicado leria o estado JÁ
// ATUALIZADO e trataria isso como uma edição legítima -- exatamente o
// oposto do que a spec pede ("segunda ação, após a primeira aplicar, é
// rejeitada"). Comparar contra o valor que o cliente via ANTES de agir é a
// única forma de detectar essa segunda ação como stale.
export async function dividirLancamento(
  lancamentoId: number,
  paraUsuarioId: string,
  valorCentavos: number,
  valorAnteriorEsperado: number | null
): Promise<ResultadoOperacao> {
  const contas = await listarContasCasal();

  // Nunca confiar num id vindo do formulário sem checar contra as contas
  // reais do casal -- mesmo princípio de `mapearCartao`/`repassarLancamento`.
  if (!contas.some((conta) => conta.id === paraUsuarioId)) {
    return { ok: false, message: 'Conta inválida.' };
  }

  const contexto = await obterContextoLancamento(lancamentoId);

  if (contexto === null || contexto.cartaoUsuarioId === null) {
    return { ok: false, message: 'Titular ainda não identificado -- mapeie o cartão antes de dividir.' };
  }

  // Dividir com o próprio titular do cartão não é uma operação real -- o
  // casal é sempre exatamente duas contas, então isso só pode significar um
  // id incorreto (a UI nunca oferece essa opção).
  if (paraUsuarioId === contexto.cartaoUsuarioId) {
    return { ok: false, message: 'Esse lançamento já é do titular do cartão.' };
  }

  if (!Number.isInteger(valorCentavos)) {
    return { ok: false, message: 'Valor inválido.' };
  }

  // Valor atribuído nunca é zero/negativo nem excede o total (Boundaries da
  // spec) -- validado aqui, não só na UI, antes de qualquer escrita.
  if (valorCentavos <= 0) {
    return { ok: false, message: 'O valor dividido precisa ser maior que zero.' };
  }

  if (valorCentavos > contexto.valorCentavos) {
    return { ok: false, message: 'O valor dividido não pode exceder o total do lançamento.' };
  }

  const divididoPor = await obterQuemFezAAcao();
  const agora = new Date();

  // Guard de concorrência (mesmo padrão condicional-no-WHERE de
  // `mapearCartao`/`repassarLancamento`): compara contra o estado que o
  // CLIENTE via antes de agir (`valorAnteriorEsperado`), não um estado relido
  // agora -- se o cliente via como ainda não dividido (`null`), exige que
  // continue `null` na hora da escrita; se o cliente via um valor específico
  // (editando), exige que o valor não tenha mudado desde então. Nos dois
  // casos, uma ação concorrente que já mudou o estado faz o WHERE não casar
  // nenhuma linha -- zero linhas = rejeitada, nunca aplica silenciosamente
  // por cima.
  const estadoInalterado =
    valorAnteriorEsperado === null
      ? isNull(lancamento.divisaoParaId)
      : eq(lancamento.divisaoValorCentavos, valorAnteriorEsperado);

  const atualizados = await db.transaction(async (tx) => {
    // `LEAST(valorCentavos, valor_centavos)` (achado real do review
    // adversarial pass 2, Blind Hunter): a validação `valorCentavos <=
    // contexto.valorCentavos` acima leu o total ANTES desta transação abrir
    // -- um reenvio concorrente (`delta.atualizar`, `upload.ts`) que reduza
    // o total do mesmo lançamento entre essa leitura e este UPDATE poderia
    // deixar a linha com `divisaoValorCentavos > valorCentavos` se o valor
    // aqui não fosse reclampado contra o estado real da linha no momento da
    // escrita -- mesmo padrão já aplicado em `propagarParaParcelasIrmas` e
    // no clamp de reenvio de `upload.ts`. Nunca reduz abaixo do que o
    // usuário pediu quando o total não mudou (`LEAST` é identidade nesse
    // caso).
    const linhas = await tx
      .update(lancamento)
      .set({
        divisaoParaId: paraUsuarioId,
        divisaoValorCentavos: sql`LEAST(${valorCentavos}, ${lancamento.valorCentavos})`,
        divididoPor,
        divididoEm: agora,
      })
      .where(and(eq(lancamento.id, lancamentoId), estadoInalterado))
      .returning();

    if (linhas.length > 0) {
      await propagarParaParcelasIrmas(
        tx,
        lancamentoId,
        contexto,
        paraUsuarioId,
        Math.min(valorCentavos, linhas[0].valorCentavos),
        divididoPor,
        agora
      );
    }

    return linhas;
  });

  if (atualizados.length === 0) {
    return { ok: false, message: 'O estado deste lançamento já mudou -- atualize a página e tente novamente.' };
  }

  safeRevalidate('/lancamentos');

  return { ok: true };
}

// `valorAnteriorEsperado` -- mesmo raciocínio de `dividirLancamento` (achado
// real do review adversarial: sem isso, `removerDivisao` só checava "algo
// está dividido", não "a MESMA divisão que o cliente via" -- uma remoção
// disparada com o painel desatualizado podia apagar silenciosamente uma
// edição concorrente mais recente, exatamente a classe de corrida que o
// parâmetro equivalente em `dividirLancamento` já fecha).
export async function removerDivisao(
  lancamentoId: number,
  valorAnteriorEsperado: number
): Promise<ResultadoOperacao> {
  const contexto = await obterContextoLancamento(lancamentoId);
  const divididoPor = await obterQuemFezAAcao();
  const agora = new Date();

  const atualizados = await db.transaction(async (tx) => {
    const linhas = await tx
      .update(lancamento)
      .set({ divisaoParaId: null, divisaoValorCentavos: null, divididoPor, divididoEm: agora })
      .where(
        and(
          eq(lancamento.id, lancamentoId),
          isNotNull(lancamento.divisaoValorCentavos),
          eq(lancamento.divisaoValorCentavos, valorAnteriorEsperado)
        )
      )
      .returning();

    if (linhas.length > 0 && contexto !== null) {
      await propagarParaParcelasIrmas(tx, lancamentoId, contexto, null, null, divididoPor, agora);
    }

    return linhas;
  });

  if (atualizados.length === 0) {
    return { ok: false, message: 'O estado deste lançamento já mudou -- atualize a página e tente novamente.' };
  }

  safeRevalidate('/lancamentos');

  return { ok: true };
}
