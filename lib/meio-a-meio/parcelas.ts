import type { CompetenciaProjetada } from '@/server/parcelas/projetar-parcelas-futuras';

export type CompetenciaPorPessoa = {
  competenciaAno: number;
  competenciaMes: number;
  aCentavos: number;
  bCentavos: number;
  total: number;
};

// PAR-02: cada parcela futura vai para o dono do cartão, menos o valor da
// divisão herdada (limitado ao valor da parcela), que vai para o destinatário.
// `pessoas` = [azul, rosa]. Parcela de cartão sem dono entra só no total.
export function projetarPorPessoa(
  competencias: readonly CompetenciaProjetada[],
  donoPorCartao: ReadonlyMap<number, string | null>,
  pessoas: readonly [string, string]
): CompetenciaPorPessoa[] {
  const [a, b] = pessoas;
  return competencias.map((competencia) => {
    const parte = new Map<string, number>();
    const somar = (usuarioId: string | null | undefined, valor: number) => {
      if (usuarioId) parte.set(usuarioId, (parte.get(usuarioId) ?? 0) + valor);
    };
    let total = 0;

    for (const item of competencia.itens) {
      total += item.valorCentavos;
      const dividido =
        item.divisaoParaId !== null ? Math.min(item.divisaoValorCentavos ?? 0, item.valorCentavos) : 0;
      somar(item.divisaoParaId, dividido);
      somar(donoPorCartao.get(item.cartaoId), item.valorCentavos - dividido);
    }

    return {
      competenciaAno: competencia.competenciaAno,
      competenciaMes: competencia.competenciaMes,
      aCentavos: parte.get(a) ?? 0,
      bCentavos: parte.get(b) ?? 0,
      total,
    };
  });
}

// PAR-03: altura de cada barra proporcional ao total, com o maior em `alturaMax`.
export function alturasBarras(totais: readonly number[], alturaMax: number): number[] {
  const maior = Math.max(0, ...totais);
  return totais.map((total) => (maior === 0 ? 0 : (total / maior) * alturaMax));
}
