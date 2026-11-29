'use server';

import { cookies } from 'next/headers';
import { createClient } from '@/lib/supabase/server';
import { COOKIE_TEMA, COOKIE_TEMA_PENDENTE, valorCookieTema, type Tema } from '@/lib/meio-a-meio/tema';
import { gravarTema } from '@/server/perfil/perfil';

const MENSAGEM_FALHA = 'Não foi possível salvar o tema. Ele vale só neste aparelho por enquanto.';
const UM_ANO_EM_SEGUNDOS = 60 * 60 * 24 * 365;

// Salva o tema na conta de quem está logado (TEMA-03). Salvo, regrava o cache
// `tema` desta conta (TEMA-07) e apaga a escolha pendente da sessão. Uma falha
// devolve a mensagem de TEMA-05; o tema continua na tela pelo cookie
// `tema_pendente` que o botão gravou.
export async function salvarTema(tema: Tema): Promise<{ ok: boolean; message?: string }> {
  if (tema !== 'claro' && tema !== 'escuro') {
    return { ok: false, message: MENSAGEM_FALHA };
  }

  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user || !(await gravarTema(user.id, tema))) {
      return { ok: false, message: MENSAGEM_FALHA };
    }
    const jar = await cookies();
    jar.set(COOKIE_TEMA, valorCookieTema(user.id, tema), { path: '/', maxAge: UM_ANO_EM_SEGUNDOS, sameSite: 'lax' });
    jar.set(COOKIE_TEMA_PENDENTE, '', { path: '/', maxAge: 0, sameSite: 'lax' });
  } catch (error) {
    console.error('Falha ao salvar o tema:', error);
    return { ok: false, message: MENSAGEM_FALHA };
  }

  return { ok: true };
}
