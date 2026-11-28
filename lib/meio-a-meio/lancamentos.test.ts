import { describe, expect, it } from 'vitest';
import {
  agruparPorDia,
  contarSemDono,
  filtrarLancamentos,
  somarParte,
  type FiltroLancamentos,
  type ItemFiltravel,
} from './lancamentos';

const TSUYOSHI = 'u-tsuyoshi';
const MILENA = 'u-milena';

type Item = ItemFiltravel & { id: number };

function item(
  id: number,
  data: string,
  valorCentavos: number,
  titularUsuarioId: string | null,
  categoriaId: number | null,
  divisao: [string, number] | null = null
): Item {
  return {
    id,
    data,
    valorCentavos,
    titularUsuarioId,
    categoriaId,
    divisaoParaId: divisao ? divisao[0] : null,
    divisaoValorCentavos: divisao ? divisao[1] : null,
  };
}

const itens: Item[] = [
  item(1, '2026-11-24', 1000, TSUYOSHI, 1),
  item(2, '2026-11-27', 2000, MILENA, 2),
  item(3, '2026-11-27', 5590, TSUYOSHI, 1, [MILENA, 2236]), // dividido
  item(4, '2026-11-28', 3000, TSUYOSHI, null, [MILENA, 3000]), // repasse total
  item(5, '2026-11-28', 4500, null, 2), // cartão sem dono
];

const semFiltro: FiltroLancamentos = { pessoa: null, divididos: false, semDono: false, categoria: 'todas' };
const ids = (lista: Item[]) => lista.map((i) => i.id);

describe('filtrarLancamentos', () => {
  it('LAN-02: sem filtro, lista tudo', () => {
    expect(ids(filtrarLancamentos(itens, semFiltro))).toEqual([1, 2, 3, 4, 5]);
  });

  it('LAN-02: a pessoa vê os lançamentos em que tem parte, como titular com resto ou como destinatária da divisão', () => {
    expect(ids(filtrarLancamentos(itens, { ...semFiltro, pessoa: TSUYOSHI }))).toEqual([1, 3]);
    expect(ids(filtrarLancamentos(itens, { ...semFiltro, pessoa: MILENA }))).toEqual([2, 3, 4]);
  });

  it('LAN-02: um valor de divisão acima do valor é limitado ao valor, e o titular fica sem parte', () => {
    const invalido = [item(6, '2026-11-20', 1000, TSUYOSHI, 1, [MILENA, 5000])];
    expect(ids(filtrarLancamentos(invalido, { ...semFiltro, pessoa: TSUYOSHI }))).toEqual([]);
    expect(ids(filtrarLancamentos(invalido, { ...semFiltro, pessoa: MILENA }))).toEqual([6]);
    expect(somarParte(invalido, MILENA)).toBe(1000);
  });

  it('LAN-02: o total com pessoa soma só a parte dela', () => {
    expect(somarParte(filtrarLancamentos(itens, { ...semFiltro, pessoa: TSUYOSHI }), TSUYOSHI)).toBe(1000 + 3354);
    expect(somarParte(filtrarLancamentos(itens, { ...semFiltro, pessoa: MILENA }), MILENA)).toBe(2000 + 2236 + 3000);
    expect(somarParte(itens, null)).toBe(1000 + 2000 + 5590 + 3000 + 4500);
  });

  it('LAN-02: pessoa combina com o filtro de categoria', () => {
    expect(ids(filtrarLancamentos(itens, { ...semFiltro, pessoa: MILENA, categoria: 2 }))).toEqual([2]);
    expect(ids(filtrarLancamentos(itens, { ...semFiltro, categoria: 1 }))).toEqual([1, 3]);
    expect(ids(filtrarLancamentos(itens, { ...semFiltro, categoria: 'sem_categoria' }))).toEqual([4]);
  });

  it('LAN-03: "Divididos" lista só os lançamentos divididos', () => {
    expect(ids(filtrarLancamentos(itens, { ...semFiltro, divididos: true }))).toEqual([3, 4]);
  });

  it('LAN-04: "Sem dono" lista só os lançamentos de cartão sem dono, e o rótulo conta quantos são', () => {
    expect(ids(filtrarLancamentos(itens, { ...semFiltro, semDono: true }))).toEqual([5]);
    expect(contarSemDono(itens)).toBe(1);
    expect(contarSemDono([...itens, item(7, '2026-11-01', 100, null, null)])).toBe(2);
  });
});

describe('agruparPorDia', () => {
  it('LAN-01: agrupa por dia, do mais recente ao mais antigo, mantendo a ordem dentro do dia', () => {
    const grupos = agruparPorDia(itens);
    expect(grupos.map((g) => [g.data, ids(g.itens)])).toEqual([
      ['2026-11-28', [4, 5]],
      ['2026-11-27', [2, 3]],
      ['2026-11-24', [1]],
    ]);
  });
});
