// Nome-base de uma descrição da fatura (spec parcelas-duplicadas, BORDA-02/04).
//
// Desde a fatura de outubro/2026 o Itaú cola a cidade e o país ao nome do
// estabelecimento, e o corte do nome e o espaçamento mudam de um mês para o
// outro ("Hotel Monreale Res" → "Hotel Monreale Respocos De Cald Bra" →
// "Hotel Monreale Resor   Pocos De Cald Bra"; "Tera Treinamentossao Paulobra"
// → "Tera Treinamentos      Sao Paulo     Bra"). O começo da descrição é
// sempre o nome da loja: 18 caracteres é o menor corte visto no formato
// antigo. Os espaços saem do nome-base, porque o formato de outubro cola a
// cidade ao nome e o de novembro a separa.
export const TAMANHO_NOME_BASE = 18;

export function normalizarDescricao(descricao: string): string {
  return descricao.trim().replace(/\s+/g, ' ').toLowerCase();
}

export function nomeBase(descricao: string): string {
  return normalizarDescricao(descricao).slice(0, TAMANHO_NOME_BASE).replace(/ /g, '');
}

// Duas descrições são da mesma loja quando um nome-base é o começo do outro.
// Um nome curto ("Livelo") é comparado inteiro como prefixo.
export function nomesCompativeis(a: string, b: string): boolean {
  const baseA = nomeBase(a);
  const baseB = nomeBase(b);
  if (baseA === '' || baseB === '') return false;
  return baseA.startsWith(baseB) || baseB.startsWith(baseA);
}
