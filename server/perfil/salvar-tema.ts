'use server';

import { cookies } from 'next/headers';
import { createClient } from '@/lib/supabase/server';
import type { Tema } from '@/lib/meio-a-meio/tema';
import { gravarTema } from '@/server/perfil/perfil';

const MENSAGEM_FALHA = 'Não foi possível salvar o tema. Ele vale só neste aparelho por enquanto.';
const UM_ANO_EM_SEGUNDOS = 60 * 60 * 24 * 365;

// Salva o tema na conta de quem está logado (TEMA-03) e no cookie `tema`,
// que o layout lê para pintar o tema certo de primeira (TEMA-07). Uma falha
// devolve a mensagem de TEMA-05; o tema continua na tela pelo cookie.
export async function salvarTema(tema: Tema): Promise<{ ok: boolean; message?: string }> {
  if (tema !== 'claro' && tema !== 'escuro') {
    return { ok: false, message: MENSAGEM_FALHA };
  }

  try {
    (await cookies()).set('tema', tema, { path: '/', maxAge: UM_ANO_EM_SEGUNDOS, sameSite: 'lax' });

    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user || !(await gravarTema(user.id, tema))) {
      return { ok: false, message: MENSAGEM_FALHA };
    }
  } catch (error) {
    console.error('Falha ao salvar o tema:', error);
    return { ok: false, message: MENSAGEM_FALHA };
  }

  return { ok: true };
}
