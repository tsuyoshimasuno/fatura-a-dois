'use server';

import { desc, eq } from 'drizzle-orm';
import { revalidatePath } from 'next/cache';
import { db } from '@/db';
import { lancamento } from '@/db/schema';
import { dividirLancamento, removerDivisao } from '@/server/visualizacao/dividir-lancamento';

type ResultadoOperacao = { ok: boolean; message?: string };

// A tela de Parcelas mostra a divisão da compra: refaz a tela depois de mudar.
// Fora de uma requisição (scripts, testes) não há o que revalidar.
function revalidarParcelas(resultado: ResultadoOperacao): ResultadoOperacao {
  if (resultado.ok) {
    try {
      revalidatePath('/parcelas');
    } catch {
      // sem contexto de requisição
    }
  }
  return resultado;
}

// A parcela importada mais recente da compra: maior `parcela_numero`, com
// desempate por `id` (mesma ordem de `obterDivisaoHerdadaDaCompra`).
async function ultimaParcela(compraId: number) {
  const [ultima] = await db
    .select({ id: lancamento.id, divisaoValorCentavos: lancamento.divisaoValorCentavos })
    .from(lancamento)
    .where(eq(lancamento.compraParceladaId, compraId))
    .orderBy(desc(lancamento.parcelaNumero), desc(lancamento.id))
    .limit(1);
  return ultima ?? null;
}

// "Dividir compra" (PAR-05, AD-005): a divisão vale para a última parcela
// importada; as anteriores não mudam. A próxima parcela importada herda essa
// divisão pelo upload (PAR-06). As validações são as de `dividirLancamento`.
export async function dividirCompraParcelada(
  compraId: number,
  paraUsuarioId: string,
  valorCentavos: number
): Promise<ResultadoOperacao> {
  const ultima = await ultimaParcela(compraId);
  if (!ultima) {
    return { ok: false, message: 'Compra parcelada não encontrada.' };
  }
  return revalidarParcelas(await dividirLancamento(ultima.id, paraUsuarioId, valorCentavos, ultima.divisaoValorCentavos));
}

// "Remover divisão" de uma compra (PAR-07): tira a divisão da última parcela
// importada, então as próximas chegam sem divisão.
export async function removerDivisaoCompra(compraId: number): Promise<ResultadoOperacao> {
  const ultima = await ultimaParcela(compraId);
  if (!ultima) {
    return { ok: false, message: 'Compra parcelada não encontrada.' };
  }
  if (ultima.divisaoValorCentavos === null) {
    return { ok: false, message: 'Esta compra não está dividida.' };
  }
  return revalidarParcelas(await removerDivisao(ultima.id, ultima.divisaoValorCentavos));
}
