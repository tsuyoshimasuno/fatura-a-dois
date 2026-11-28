import type { CategoriaResumo } from '@/server/visualizacao/resumo-gastos';

// INI-01: as n categorias de maior total resolvido da pessoa na competência.
export function topCategorias(pessoa: { categorias: readonly CategoriaResumo[] }, n = 3): CategoriaResumo[] {
  return [...pessoa.categorias].sort((a, b) => b.totalCentavos - a.totalCentavos).slice(0, n);
}

export type EstadoInicio = 'fatura-nao-enviada' | 'cartoes-pendentes' | 'principal';

// Mesma precedência da tela de hoje: sem lançamento na competência, a fatura
// não foi enviada (INI-04); senão, cartão pendente bloqueia a divisão (INI-05).
export function estadoInicio({
  totalLancamentos,
  pendentesCartoes,
}: {
  totalLancamentos: number;
  pendentesCartoes: number;
}): EstadoInicio {
  if (totalLancamentos === 0) return 'fatura-nao-enviada';
  if (pendentesCartoes > 0) return 'cartoes-pendentes';
  return 'principal';
}
