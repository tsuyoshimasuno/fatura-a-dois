export type Tema = 'claro' | 'escuro';

function temaValido(valor: string | null | undefined): Tema | null {
  return valor === 'claro' || valor === 'escuro' ? valor : null;
}

// O primeiro tema válido entre os dois; null significa seguir o aparelho
// (`prefers-color-scheme`). Valores fora de 'claro'/'escuro' são ignorados.
export function resolverTema(cookie: string | null | undefined, salvo: string | null | undefined): Tema | null {
  return temaValido(cookie) ?? temaValido(salvo);
}

// Cookies de tema (AD-002, TEMA-03/05/07):
// - `tema` guarda "<id da conta>.<tema>": cache da primeira pintura, nunca
//   fonte da verdade. Com sessão, o layout o regrava sempre que discordar do
//   tema salvo na conta.
// - `tema_pendente` guarda "<id da conta>.<tema>" só durante a sessão do
//   navegador: o tema escolhido neste aparelho cujo salvamento ainda não
//   confirmou (TEMA-05). Sai quando a conta salva.
export const COOKIE_TEMA = 'tema';
export const COOKIE_TEMA_PENDENTE = 'tema_pendente';

export function valorCookieTema(usuarioId: string, tema: Tema): string {
  return `${usuarioId}.${tema}`;
}

// O tema do cookie quando ele é desta conta; null se for de outra conta,
// sem conta, ou inválido.
export function temaDoCookieDaConta(valor: string | null | undefined, usuarioId: string): Tema | null {
  if (!valor) return null;
  const ponto = valor.lastIndexOf('.');
  if (ponto < 0 || valor.slice(0, ponto) !== usuarioId) return null;
  return temaValido(valor.slice(ponto + 1));
}

function temaDoCookieQualquerConta(valor: string | null | undefined): Tema | null {
  if (!valor) return null;
  return temaValido(valor.slice(valor.lastIndexOf('.') + 1));
}

export type EntradaTemaDaPagina = {
  // null sem sessão.
  usuarioId: string | null;
  // Tema salvo na conta: null sem tema salvo, undefined se a leitura falhou.
  salvo: Tema | null | undefined;
  cookie: string | null | undefined;
  pendente: string | null | undefined;
};

export type TemaDaPagina = {
  // null: seguir o aparelho.
  tema: Tema | null;
  // Valor a gravar no cookie `tema`; '' para apagar; null para deixar como está.
  gravarCookie: string | null;
};

// AD-002: com sessão, o tema salvo na conta decide a primeira pintura; o
// aparelho só vale enquanto a conta não tem tema salvo (TEMA-04). Antes da
// conta vem só a escolha desta sessão que ainda não salvou (TEMA-05). Se a
// leitura da conta falhar, vale o cache desta conta. Sem sessão, vale o
// último tema que este navegador mostrou.
export function decidirTemaDaPagina({ usuarioId, salvo, cookie, pendente }: EntradaTemaDaPagina): TemaDaPagina {
  if (usuarioId === null) {
    return { tema: temaDoCookieQualquerConta(cookie), gravarCookie: null };
  }

  const escolhaPendente = temaDoCookieDaConta(pendente, usuarioId);
  if (salvo === undefined) {
    return { tema: escolhaPendente ?? temaDoCookieDaConta(cookie, usuarioId), gravarCookie: null };
  }

  const desejado = salvo === null ? '' : valorCookieTema(usuarioId, salvo);
  const atual = cookie ?? '';
  return {
    tema: escolhaPendente ?? salvo,
    gravarCookie: desejado === atual ? null : desejado,
  };
}
