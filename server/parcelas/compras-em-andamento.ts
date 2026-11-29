import { asc, eq } from 'drizzle-orm';
import { db } from '@/db';
import { cartao, categoria, compraParcelada, lancamento } from '@/db/schema';

export type CompraEmAndamento = {
  compraId: number;
  estabelecimento: string;
  // Dono do cartão (null enquanto o cartão não tem dono).
  donoId: string | null;
  categoriaNome: string | null;
  categoriaIcone: string | null;
  // Última parcela importada: número, valor e divisão (AD-005: a divisão da
  // compra é a da última parcela).
  parcelaNumero: number;
  totalParcelas: number;
  valorCentavos: number;
  divisaoParaId: string | null;
  divisaoValorCentavos: number | null;
};

// Compras parceladas que ainda têm parcelas por vir (PAR-01), pela última
// parcela importada de cada uma (maior número, desempate pelo id, como em
// `projetarParcelasFuturas`). Cartão "não é do casal" fica de fora. Ordem:
// maior valor de parcela primeiro.
export async function listarComprasEmAndamento(): Promise<CompraEmAndamento[]> {
  const linhas = await db
    .select({
      id: lancamento.id,
      compraId: lancamento.compraParceladaId,
      estabelecimento: lancamento.estabelecimento,
      parcelaNumero: lancamento.parcelaNumero,
      valorCentavos: lancamento.valorCentavos,
      divisaoParaId: lancamento.divisaoParaId,
      divisaoValorCentavos: lancamento.divisaoValorCentavos,
      totalParcelas: compraParcelada.totalParcelas,
      donoId: cartao.usuarioId,
      terceiro: cartao.terceiro,
      categoriaNome: categoria.nome,
      categoriaIcone: categoria.icone,
      categoriaRemovidoEm: categoria.removidoEm,
    })
    .from(lancamento)
    .innerJoin(compraParcelada, eq(lancamento.compraParceladaId, compraParcelada.id))
    .innerJoin(cartao, eq(lancamento.cartaoId, cartao.id))
    .leftJoin(categoria, eq(lancamento.categoriaId, categoria.id))
    .orderBy(asc(lancamento.id));

  const ultima = new Map<number, (typeof linhas)[number]>();
  // Nome mostrado (PARC-06): a descrição da primeira parcela importada (menor
  // número, desempate pelo menor id). Desde out/2026 o Itaú cola a cidade nas
  // descrições novas; a primeira parcela costuma ter o nome sem ela.
  const primeira = new Map<number, (typeof linhas)[number]>();
  for (const linha of linhas) {
    if (linha.compraId === null || linha.parcelaNumero === null || linha.terceiro) continue;
    const atual = ultima.get(linha.compraId);
    if (!atual || linha.parcelaNumero >= (atual.parcelaNumero as number)) ultima.set(linha.compraId, linha);
    const inicio = primeira.get(linha.compraId);
    if (!inicio || linha.parcelaNumero < (inicio.parcelaNumero as number)) primeira.set(linha.compraId, linha);
  }

  return Array.from(ultima.values())
    .filter((l) => (l.parcelaNumero as number) < l.totalParcelas)
    .map((l) => {
      const removida = l.categoriaRemovidoEm !== null;
      return {
        compraId: l.compraId as number,
        estabelecimento: primeira.get(l.compraId as number)!.estabelecimento,
        donoId: l.donoId,
        categoriaNome: removida ? null : l.categoriaNome,
        categoriaIcone: removida ? null : l.categoriaIcone,
        parcelaNumero: l.parcelaNumero as number,
        totalParcelas: l.totalParcelas,
        valorCentavos: l.valorCentavos,
        divisaoParaId: l.divisaoParaId,
        divisaoValorCentavos: l.divisaoValorCentavos,
      };
    })
    .sort((a, b) => b.valorCentavos - a.valorCentavos);
}
