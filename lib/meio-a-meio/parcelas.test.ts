import { describe, expect, it } from 'vitest';
import type { CompetenciaProjetada, ItemParcelaProjetada } from '@/server/parcelas/projetar-parcelas-futuras';
import { alturasBarras, projetarPorPessoa } from './parcelas';

const TSUYOSHI = 'u-tsuyoshi';
const MILENA = 'u-milena';
const CARTAO_T = 10;
const CARTAO_M = 20;
const CARTAO_SEM_DONO = 30;
const donoPorCartao = new Map<number, string | null>([
  [CARTAO_T, TSUYOSHI],
  [CARTAO_M, MILENA],
  [CARTAO_SEM_DONO, null],
]);
const pessoas = [TSUYOSHI, MILENA] as const;

function parcela(cartaoId: number, valorCentavos: number, divisao: [string, number] | null = null): ItemParcelaProjetada {
  return {
    compraParceladaId: 1,
    cartaoId,
    estabelecimento: 'Loja',
    parcelaNumero: 4,
    totalParcelas: 10,
    valorCentavos,
    competenciaAno: 2026,
    competenciaMes: 12,
    divisaoParaId: divisao ? divisao[0] : null,
    divisaoValorCentavos: divisao ? divisao[1] : null,
  };
}

function competencia(itens: ItemParcelaProjetada[], mes = 12): CompetenciaProjetada {
  return {
    competenciaAno: 2026,
    competenciaMes: mes,
    totalCentavos: itens.reduce((s, i) => s + i.valorCentavos, 0),
    itens,
  };
}

describe('projetarPorPessoa', () => {
  it('PAR-02: parcela não dividida vai inteira para o dono do cartão', () => {
    const [resultado] = projetarPorPessoa(
      [competencia([parcela(CARTAO_T, 10000), parcela(CARTAO_M, 4000)])],
      donoPorCartao,
      pessoas
    );
    expect(resultado).toEqual({ competenciaAno: 2026, competenciaMes: 12, aCentavos: 10000, bCentavos: 4000, total: 14000 });
  });

  it('PAR-02: parcela dividida dá o valor herdado ao destinatário e o resto ao dono do cartão', () => {
    const [resultado] = projetarPorPessoa(
      [competencia([parcela(CARTAO_T, 10000, [MILENA, 3000]), parcela(CARTAO_M, 8000, [TSUYOSHI, 4000])])],
      donoPorCartao,
      pessoas
    );
    expect(resultado.aCentavos).toBe(7000 + 4000);
    expect(resultado.bCentavos).toBe(3000 + 4000);
    expect(resultado.total).toBe(18000);
  });

  it('PAR-02: o valor herdado é limitado ao valor da parcela', () => {
    const [resultado] = projetarPorPessoa(
      [competencia([parcela(CARTAO_T, 10000, [MILENA, 15000])])],
      donoPorCartao,
      pessoas
    );
    expect(resultado.aCentavos).toBe(0);
    expect(resultado.bCentavos).toBe(10000);
    expect(resultado.total).toBe(10000);
  });

  it('PAR-02: parcela de cartão sem dono entra só no total; a parte dividida ainda vai ao destinatário', () => {
    const [resultado] = projetarPorPessoa(
      [competencia([parcela(CARTAO_SEM_DONO, 5000), parcela(CARTAO_SEM_DONO, 6000, [MILENA, 2000])])],
      donoPorCartao,
      pessoas
    );
    expect(resultado).toEqual({ competenciaAno: 2026, competenciaMes: 12, aCentavos: 0, bCentavos: 2000, total: 11000 });
  });

  it('PAR-02: uma linha por competência, na ordem recebida', () => {
    const resultado = projetarPorPessoa(
      [competencia([parcela(CARTAO_T, 1000)], 12), competencia([parcela(CARTAO_M, 2000)], 1)],
      donoPorCartao,
      pessoas
    );
    expect(resultado.map((r) => [r.competenciaMes, r.aCentavos, r.bCentavos])).toEqual([
      [12, 1000, 0],
      [1, 0, 2000],
    ]);
  });
});

describe('alturasBarras', () => {
  it('PAR-03: as barras são proporcionais ao total de cada competência, com a maior na altura máxima', () => {
    expect(alturasBarras([10000, 5000, 2500, 0], 120)).toEqual([120, 60, 30, 0]);
    expect(alturasBarras([3000, 9000], 90)).toEqual([30, 90]);
  });

  it('PAR-03: sem nenhum total, todas as barras ficam em 0', () => {
    expect(alturasBarras([0, 0], 120)).toEqual([0, 0]);
    expect(alturasBarras([], 120)).toEqual([]);
  });
});
