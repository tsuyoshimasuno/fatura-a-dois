import { formatarValorEmReais } from '@/lib/moeda';

// Percentual inteiro de cada pessoa (a = azul, b = rosa), somando 100 (INI-02).
// Sem gasto nenhum dos dois, as duas metades ficam em 0 (EDGE-01).
export function percentuais(aCentavos: number, bCentavos: number): { a: number; b: number } {
  const total = aCentavos + bCentavos;
  if (total === 0) return { a: 0, b: 0 };
  const a = Math.round((aCentavos * 100) / total);
  return { a, b: 100 - a };
}

// Atalhos do editor de divisão (LAN-05/LAN-06). O primeiro número é a parte
// da pessoa 1 (azul); "tudo-a"/"tudo-b" dão o valor inteiro a uma pessoa.
export type Preset = '50/50' | '60/40' | 'tudo-a' | 'tudo-b';

const PARTE_A: Record<Preset, number> = { '50/50': 50, '60/40': 60, 'tudo-a': 100, 'tudo-b': 0 };

// Centavos da pessoa 1 no atalho, arredondados ao centavo. A pessoa 2 fica
// com `valorCentavos - resultado`, então as duas partes sempre somam o total.
export function aplicarPreset(valorCentavos: number, preset: Preset): number {
  return Math.round((valorCentavos * PARTE_A[preset]) / 100);
}

// LAN-08 / PAR-09: o valor da divisão precisa ser > 0 e <= o valor do
// lançamento (ou da parcela). Devolve a mensagem de erro, ou null se válido.
export function validarValorDivisao(valorCentavos: number, totalCentavos: number): string | null {
  if (valorCentavos > 0 && valorCentavos <= totalCentavos) return null;
  return `O valor da divisão deve ser maior que zero e no máximo ${formatarValorEmReais(totalCentavos)}.`;
}
