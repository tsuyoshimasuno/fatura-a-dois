import { and, eq } from 'drizzle-orm';
import { db } from '@/db';
import { cartao, categoria, lancamento } from '@/db/schema';
import { listarContasCasal } from '@/server/ingestao/mapear-cartao';

export type MotivoPendencia = 'titular_pendente' | 'sem_categoria' | 'categoria_removida';

export type CategoriaResumo = {
  categoriaId: number;
  nome: string;
  totalCentavos: number;
};

export type PessoaResumo = {
  usuarioId: string;
  email: string;
  totalCentavos: number;
  categorias: CategoriaResumo[];
};

export type ItemPendente = {
  id: number;
  data: string;
  estabelecimento: string;
  valorCentavos: number;
  motivo: MotivoPendencia;
  usuarioId: string | null;
};

export type ResumoGastos = {
  pessoas: PessoaResumo[];
  pendentes: {
    totalCentavos: number;
    itens: ItemPendente[];
  };
};

// Agrega os lançamentos de uma competência por pessoa e categoria (Story
// 4.1). Um lançamento só entra no total/detalhamento de alguma pessoa quando
// AMBOS são conhecidos e ativos: `cartao.usuarioId` mapeado para uma das duas
// contas do casal (`listarContasCasal()`) e `categoriaId` apontando para uma
// categoria com `removidoEm` nulo. Qualquer lançamento que falhe uma dessas
// condições vai inteiro para "pendente de revisão" -- nunca fica ausente da
// tela. A partir da Story 6.2, um lançamento dividido (`divisaoValorCentavos`
// não nulo) conta simultaneamente para DUAS pessoas (comprador +
// destinatário) -- quebra deliberada da invariante anterior "um lançamento
// conta para uma pessoa só" (válida até a Story 6.1), ver `adicionarContribuicao`.
//
// Exceção: lançamentos de um cartão marcado `terceiro` (Story 2.3, "Não é do
// casal") são excluídos inteiramente -- nem pessoa, nem pendente. O casal já
// resolveu explicitamente que esse dinheiro não é deles; entradas antigas
// desse cartão (inseridas antes da rejeição, já que `rejeitarCartaoTerceiro`
// só bloqueia uploads futuros) não devem virar um item de "pendente de
// revisão" que ninguém nunca vai poder resolver nesta tela.
//
// As duas contas do casal são sempre incluídas em `pessoas` (mesmo com total
// zerado) porque a lista de pessoas parte de `listarContasCasal()`, não dos
// lançamentos encontrados. Se `listarContasCasal()` falhar (degradação
// graciosa já tratada lá, retornando `[]`), nenhum titular pode ser
// confirmado: `pessoas` fica vazio e todo lançamento (exceto os de cartão
// terceiro) cai em "pendente de revisão" com motivo `titular_pendente`.
//
// `contasPreCarregadas` é opcional -- chamadores que já buscaram
// `listarContasCasal()` na mesma requisição (ex: `/lancamentos`, que também
// usa a lista para o filtro de pessoa) passam o resultado para evitar uma
// segunda chamada à Admin API; os demais chamadores (layout, dashboard)
// continuam sem passar nada, comportamento inalterado.
export async function obterResumoGastos(
  ano: number,
  mes: number,
  contasPreCarregadas?: { id: string; email: string }[]
): Promise<ResumoGastos> {
  const [linhas, contas] = await Promise.all([
    db
      .select({
        id: lancamento.id,
        data: lancamento.data,
        estabelecimento: lancamento.estabelecimento,
        valorCentavos: lancamento.valorCentavos,
        categoriaId: lancamento.categoriaId,
        categoriaNome: categoria.nome,
        categoriaRemovidoEm: categoria.removidoEm,
        cartaoUsuarioId: cartao.usuarioId,
        cartaoTerceiro: cartao.terceiro,
        divisaoParaId: lancamento.divisaoParaId,
        divisaoValorCentavos: lancamento.divisaoValorCentavos,
      })
      .from(lancamento)
      .leftJoin(cartao, eq(lancamento.cartaoId, cartao.id))
      .leftJoin(categoria, eq(lancamento.categoriaId, categoria.id))
      .where(and(eq(lancamento.competenciaAno, ano), eq(lancamento.competenciaMes, mes))),
    contasPreCarregadas ? Promise.resolve(contasPreCarregadas) : listarContasCasal(),
  ]);

  const contaPorId = new Map(contas.map((conta) => [conta.id, conta]));

  const totalPorPessoa = new Map<string, number>();
  const categoriasPorPessoa = new Map<string, Map<number, CategoriaResumo>>();
  for (const conta of contas) {
    totalPorPessoa.set(conta.id, 0);
    categoriasPorPessoa.set(conta.id, new Map());
  }

  const itensPendentes: ItemPendente[] = [];
  let totalPendentes = 0;

  // Soma `valorCentavos` à contribuição de uma pessoa, tanto no total quanto
  // no detalhamento por categoria -- extraído porque a Story 6.2 pode chamar
  // isto até DUAS vezes para o mesmo lançamento (comprador + destinatário da
  // divisão), quebrando a invariante anterior de "uma chamada por
  // lançamento" que valia até a Story 6.1 (repasse binário).
  function adicionarContribuicao(pessoaId: string, valor: number, categoriaId: number, categoriaNome: string): void {
    totalPorPessoa.set(pessoaId, (totalPorPessoa.get(pessoaId) ?? 0) + valor);

    const categoriasDaPessoa = categoriasPorPessoa.get(pessoaId)!;
    const categoriaExistente = categoriasDaPessoa.get(categoriaId);
    if (categoriaExistente) {
      categoriaExistente.totalCentavos += valor;
    } else {
      categoriasDaPessoa.set(categoriaId, { categoriaId, nome: categoriaNome, totalCentavos: valor });
    }
  }

  for (const linha of linhas) {
    // Cartão já resolvido como "não é do casal" -- essa ambiguidade não é
    // mais uma pendência acionável nesta tela, é dinheiro de terceiro.
    if (linha.cartaoTerceiro) continue;

    // Titular do cartão (quem gastou) é sempre a base de "pendente ou não" --
    // a divisão (Epic 6, Story 6.2) nunca decide isso, só fraciona a
    // contribuição depois que o titular já está confirmado (ver abaixo).
    const titularId = linha.cartaoUsuarioId;
    const titularConfirmado = titularId !== null && contaPorId.has(titularId);
    const categoriaRemovida = linha.categoriaNome !== null && linha.categoriaRemovidoEm !== null;
    // Categoria referenciada mas sem linha correspondente (`categoriaId` não
    // nulo, `categoriaNome` nulo) não deveria acontecer sob operação normal
    // (categoria só some via soft-delete, que preserva a linha) -- tratado
    // como "sem categoria" por defesa em profundidade, nunca com `nome: null`
    // vazando pro total de uma pessoa.
    const categoriaOrfa = linha.categoriaId !== null && linha.categoriaNome === null;

    let motivo: MotivoPendencia | null = null;
    if (!titularConfirmado) {
      motivo = 'titular_pendente';
    } else if (linha.categoriaId === null || categoriaOrfa) {
      motivo = 'sem_categoria';
    } else if (categoriaRemovida) {
      motivo = 'categoria_removida';
    }

    if (motivo) {
      totalPendentes += linha.valorCentavos;
      itensPendentes.push({
        id: linha.id,
        data: linha.data,
        estabelecimento: linha.estabelecimento,
        valorCentavos: linha.valorCentavos,
        motivo,
        usuarioId: titularId,
      });
      continue;
    }

    // A partir daqui: titular confirmado, `categoriaId` não nulo e categoria ativa.
    const idTitular = titularId as string;
    const categoriaId = linha.categoriaId as number;
    const categoriaNome = linha.categoriaNome as string;

    // Divisão (Epic 6, Story 6.2) fraciona a contribuição de um lançamento
    // entre DUAS pessoas simultaneamente quando `divisaoValorCentavos` não é
    // nulo -- quebra deliberada da invariante anterior "um lançamento conta
    // para uma pessoa só" (válida até a Story 6.1). O valor atribuído conta
    // para `divisaoParaId`, o restante (`valorCentavos - divisaoValorCentavos`)
    // continua contando para o comprador (`cartaoUsuarioId`). Repasse total
    // (Story 6.1) é o caso degenerado em que o restante é zero -- o
    // comprador simplesmente não ganha nenhuma contribuição deste
    // lançamento, mesmo efeito do repasse binário anterior. `divisaoParaId`
    // inválido/não confirmado (defesa em profundidade -- não deveria
    // acontecer sob operação normal, já que dividir exige contas reais do
    // casal) degrada para "sem divisão": o total inteiro conta para o
    // comprador, comportamento histórico.
    const divisaoValida =
      linha.divisaoValorCentavos !== null && linha.divisaoParaId !== null && contaPorId.has(linha.divisaoParaId);

    if (divisaoValida) {
      // `Math.min` é defesa em profundidade (achado real do review
      // adversarial): todo caminho de escrita já garante `divisaoValorCentavos
      // <= valorCentavos`, mas ler aqui sem o clamp deixaria uma eventual
      // violação futura inflar o total do destinatário além do valor real do
      // lançamento, silenciosamente.
      const valorAtribuido = Math.min(linha.divisaoValorCentavos as number, linha.valorCentavos);
      const idDestinatario = linha.divisaoParaId as string;
      const restante = linha.valorCentavos - valorAtribuido;

      if (restante > 0) {
        adicionarContribuicao(idTitular, restante, categoriaId, categoriaNome);
      }
      adicionarContribuicao(idDestinatario, valorAtribuido, categoriaId, categoriaNome);
    } else {
      adicionarContribuicao(idTitular, linha.valorCentavos, categoriaId, categoriaNome);
    }
  }

  const pessoas: PessoaResumo[] = contas.map((conta) => ({
    usuarioId: conta.id,
    email: conta.email,
    totalCentavos: totalPorPessoa.get(conta.id) ?? 0,
    categorias: Array.from(categoriasPorPessoa.get(conta.id)?.values() ?? []).sort(
      (a, b) => b.totalCentavos - a.totalCentavos
    ),
  }));

  return {
    pessoas,
    pendentes: { totalCentavos: totalPendentes, itens: itensPendentes },
  };
}
