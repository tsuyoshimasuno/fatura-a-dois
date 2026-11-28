export type Tema = 'claro' | 'escuro';

function temaValido(valor: string | null | undefined): Tema | null {
  return valor === 'claro' || valor === 'escuro' ? valor : null;
}

// TEMA-03/TEMA-04/TEMA-07: o cookie (escolha mais recente neste aparelho)
// vence, depois o tema salvo na conta; null significa seguir o aparelho
// (`prefers-color-scheme`). Valores fora de 'claro'/'escuro' são ignorados.
export function resolverTema(cookie: string | null | undefined, salvo: string | null | undefined): Tema | null {
  return temaValido(cookie) ?? temaValido(salvo);
}
