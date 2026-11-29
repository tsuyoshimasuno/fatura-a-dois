import { and, asc, desc, eq } from 'drizzle-orm';
import { db } from '@/db';
import { compraParcelada, lancamento } from '@/db/schema';
import { nomesCompativeis } from '@/lib/parcelas/nome-base';
import { normalizarEstabelecimento } from '@/server/shared/normalizar-estabelecimento';

// `db` e uma transação (`tx`) expõem os mesmos métodos de consulta usados
// aqui, mas são tipos nominalmente distintos no drizzle -- este tipo
// estrutural permite chamar esta função dentro da mesma transação já aberta
// pelo upload/merge (`server/ingestao/upload.ts`), mesmo padrão de
// `resolver-categoria-sugerida.ts`.
type Executor = Pick<typeof db, 'select' | 'insert'>;

export type IdentificarCompraParceladaInput = {
  cartaoId: number;
  estabelecimento: string;
  valorParcelaCentavos: number;
  totalParcelas: number;
  competenciaAno: number;
  competenciaMes: number;
  // Data da linha na fatura (AAAA-MM-DD). Numa parcela, o Itaú repete a data
  // original da compra em todas as parcelas.
  data: string;
};

// Compra já existente da mesma compra real (spec parcelas-duplicadas,
// PARC-01/03/04): mesmo cartão, valor da parcela e total de parcelas, com uma
// parcela na mesma data de compra e um nome compatível (nome-base). O texto da
// descrição muda quando o Itaú muda o formato da fatura; a data da compra não.
// Entre várias candidatas, a mais antiga (menor id).
async function acharCompraPelaData(
  executor: Executor,
  input: IdentificarCompraParceladaInput
): Promise<number | null> {
  const candidatas = await executor
    .select({
      id: compraParcelada.id,
      nomeCompra: compraParcelada.estabelecimentoNormalizado,
      nomeParcela: lancamento.estabelecimento,
    })
    .from(compraParcelada)
    .innerJoin(lancamento, eq(lancamento.compraParceladaId, compraParcelada.id))
    .where(
      and(
        eq(compraParcelada.cartaoId, input.cartaoId),
        eq(compraParcelada.valorParcelaCentavos, input.valorParcelaCentavos),
        eq(compraParcelada.totalParcelas, input.totalParcelas),
        eq(lancamento.data, input.data)
      )
    )
    .orderBy(asc(compraParcelada.id));

  const compativel = candidatas.find(
    (c) => nomesCompativeis(c.nomeCompra, input.estabelecimento) || nomesCompativeis(c.nomeParcela, input.estabelecimento)
  );
  return compativel ? compativel.id : null;
}

// Único ponto de escrita em `compra_parcelada` (AD-7) -- `server/ingestao`
// nunca insere/seleciona nesta tabela diretamente, sempre chama esta função.
//
// Identidade da compra (spec parcelas-duplicadas, substitui a chave do AD-4):
// cartão + data da compra + valor da parcela + total de parcelas, com nome
// compatível (`acharCompraPelaData`). Sem compra correspondente, cria uma nova
// -- mesmo quando já existe outra compra com a mesma descrição, valor e total
// mas outra data: é uma segunda compra real na mesma loja (PARC-02). Por isso
// a antiga chave única (cartão + descrição + valor + total) saiu na migração
// 0015. As linhas de uma fatura são gravadas em sequência na transação do
// upload, e uma mesma compra não aparece duas vezes numa fatura.
export async function identificarOuCriarCompraParcelada(
  executor: Executor,
  input: IdentificarCompraParceladaInput
): Promise<number> {
  const pelaData = await acharCompraPelaData(executor, input);
  if (pelaData !== null) {
    return pelaData;
  }

  const [inserida] = await executor
    .insert(compraParcelada)
    .values({
      cartaoId: input.cartaoId,
      estabelecimentoNormalizado: normalizarEstabelecimento(input.estabelecimento),
      valorParcelaCentavos: input.valorParcelaCentavos,
      totalParcelas: input.totalParcelas,
      competenciaInicialAno: input.competenciaAno,
      competenciaInicialMes: input.competenciaMes,
    })
    .returning({ id: compraParcelada.id });

  return inserida.id;
}

export type DivisaoHerdada = {
  divisaoParaId: string;
  divisaoValorCentavos: number;
};

// Divisão (Epic 6, Story 6.2, generaliza o repasse binário da Story 6.1)
// precisa propagar de uma parcela real para a próxima da mesma compra assim
// que ela chegar via upload -- mesmo mecanismo de herança já usado em
// `projetar-parcelas-futuras.ts` (parcela de maior `parcelaNumero` conhecida
// é sempre a fonte da verdade), aplicado aqui no momento do insert em vez de
// em leitura. Valor fixo em reais (nunca proporção/percentual, Boundaries da
// spec) -- herdado tal como está, sem reescalonar. `null` (sem divisão, ou
// nenhuma parcela anterior encontrada, ou a parcela anterior tem só um dos
// dois campos preenchido -- não deveria acontecer sob operação normal já que
// `dividirLancamento` sempre escreve os dois juntos, mas defesa em
// profundidade) preserva o comportamento padrão (divisão ausente).
export async function obterDivisaoHerdadaDaCompra(
  executor: Executor,
  compraParceladaId: number
): Promise<DivisaoHerdada | null> {
  const [ultima] = await executor
    .select({ divisaoParaId: lancamento.divisaoParaId, divisaoValorCentavos: lancamento.divisaoValorCentavos })
    .from(lancamento)
    .where(eq(lancamento.compraParceladaId, compraParceladaId))
    // Tiebreaker por `id` -- se duas parcelas empatarem no maior
    // `parcelaNumero` (dado duplicado/corrida), desempata de forma
    // determinística, mesmo raciocínio do `ORDER BY` obrigatório em
    // `projetar-parcelas-futuras.ts`/`upload.ts`.
    .orderBy(desc(lancamento.parcelaNumero), desc(lancamento.id))
    .limit(1);

  if (!ultima || ultima.divisaoParaId === null || ultima.divisaoValorCentavos === null) {
    return null;
  }

  return { divisaoParaId: ultima.divisaoParaId, divisaoValorCentavos: ultima.divisaoValorCentavos };
}
