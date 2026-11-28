'use server';

import { and, eq, isNotNull } from 'drizzle-orm';
import { revalidatePath } from 'next/cache';
import { db } from '@/db';
import { cartao } from '@/db/schema';
import { obterPessoas } from '@/server/perfil/perfil';

const MENSAGEM_FALHA = 'Falha ao trocar o dono do cartão.';

class FalhaTroca extends Error {}

function safeRevalidate(path: string): void {
  try {
    revalidatePath(path);
  } catch (error) {
    console.error(`Falha ao revalidar ${path}:`, error);
  }
}

// Passa um cartão atribuído para a outra pessoa do casal (CAR-07, AD-004).
// O dono mora em `cartao.usuario_id`, então todo lançamento do cartão,
// inclusive de meses passados, segue o cartão. Numa transação com o cartão
// travado: cartão inexistente, pendente, "não é do casal" ou de alguém fora
// do casal não muda e devolve a mensagem de CAR-09.
export async function trocarDonoCartao(cartaoId: number): Promise<{ ok: boolean; message?: string }> {
  try {
    const pessoas = await obterPessoas();

    await db.transaction(async (tx) => {
      const [atual] = await tx
        .select({ usuarioId: cartao.usuarioId })
        .from(cartao)
        .where(and(eq(cartao.id, cartaoId), isNotNull(cartao.usuarioId), eq(cartao.terceiro, false)))
        .for('update');

      const outra = pessoas.find((p) => p.usuarioId !== atual?.usuarioId);
      if (!atual || pessoas.length !== 2 || !pessoas.some((p) => p.usuarioId === atual.usuarioId) || !outra) {
        throw new FalhaTroca();
      }

      await tx.update(cartao).set({ usuarioId: outra.usuarioId }).where(eq(cartao.id, cartaoId));
    });
  } catch (error) {
    if (!(error instanceof FalhaTroca)) {
      console.error('Falha ao trocar o dono do cartão:', error);
    }
    return { ok: false, message: MENSAGEM_FALHA };
  }

  safeRevalidate('/cartoes');
  safeRevalidate('/');

  return { ok: true };
}
