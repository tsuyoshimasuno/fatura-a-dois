// Filtros e agrupamento da tela Lançamentos (LAN-02 a LAN-04), tirados de
// `app/(app)/lancamentos/_components/lancamentos-view.tsx` para serem testáveis.

export type ItemFiltravel = {
  data: string;
  valorCentavos: number;
  categoriaId: number | null;
  titularUsuarioId: string | null;
  divisaoParaId: string | null;
  divisaoValorCentavos: number | null;
};

// 'todas' mostra tudo, 'sem_categoria' isola `categoriaId: null`, e um número
// filtra por uma categoria (mesmos três casos da tela de hoje).
export type FiltroCategoria = 'todas' | 'sem_categoria' | number;

export type FiltroLancamentos = {
  pessoa: string | null;
  divididos: boolean;
  semDono: boolean;
  categoria: FiltroCategoria;
};

// Valor atribuído ao destinatário, limitado ao valor do lançamento (mesma
// defesa em profundidade de hoje), ou null se não dividido.
function valorAtribuido(item: ItemFiltravel): number | null {
  return item.divisaoParaId !== null ? Math.min(item.divisaoValorCentavos as number, item.valorCentavos) : null;
}

// LAN-02: a pessoa aparece se for o titular com resto > 0 ou o destinatário
// da divisão. Repasse total deixa o titular sem resto e o item some do filtro dele.
function temParte(item: ItemFiltravel, pessoa: string): boolean {
  const atribuido = valorAtribuido(item);
  const restanteParaTitular = atribuido !== null ? item.valorCentavos - atribuido : item.valorCentavos;
  return (item.titularUsuarioId === pessoa && restanteParaTitular > 0) || item.divisaoParaId === pessoa;
}

export function filtrarLancamentos<T extends ItemFiltravel>(itens: readonly T[], filtro: FiltroLancamentos): T[] {
  return itens.filter((item) => {
    if (filtro.pessoa && !temParte(item, filtro.pessoa)) return false;
    if (filtro.divididos && item.divisaoParaId === null) return false;
    if (filtro.semDono && item.titularUsuarioId !== null) return false;
    if (filtro.categoria === 'sem_categoria') return item.categoriaId === null;
    if (typeof filtro.categoria === 'number') return item.categoriaId === filtro.categoria;
    return true;
  });
}

// LAN-04: quantidade de lançamentos de cartão sem dono, para o rótulo do filtro.
export function contarSemDono(itens: readonly ItemFiltravel[]): number {
  return itens.filter((item) => item.titularUsuarioId === null).length;
}

// LAN-02: total da lista; com pessoa, só a fração que é dela.
export function somarParte(itens: readonly ItemFiltravel[], pessoa: string | null): number {
  return itens.reduce((soma, item) => {
    if (!pessoa) return soma + item.valorCentavos;
    const atribuido = valorAtribuido(item);
    if (item.divisaoParaId === pessoa) return soma + (atribuido as number);
    if (item.titularUsuarioId !== pessoa) return soma;
    return soma + (atribuido !== null ? Math.max(0, item.valorCentavos - atribuido) : item.valorCentavos);
  }, 0);
}

// LAN-01: grupos por dia, do mais recente ao mais antigo; dentro do dia, a
// ordem recebida.
export function agruparPorDia<T extends { data: string }>(itens: readonly T[]): { data: string; itens: T[] }[] {
  const grupos = new Map<string, T[]>();
  for (const item of itens) {
    const grupo = grupos.get(item.data);
    if (grupo) grupo.push(item);
    else grupos.set(item.data, [item]);
  }
  return Array.from(grupos, ([data, doDia]) => ({ data, itens: doDia })).sort((a, b) => b.data.localeCompare(a.data));
}
