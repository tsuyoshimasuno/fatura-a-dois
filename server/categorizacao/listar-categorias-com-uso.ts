import { and, asc, eq, isNull, sql } from 'drizzle-orm';
import { db } from '@/db';
import { cartao, categoria, lancamento } from '@/db/schema';
import { listarContasCasal } from '@/server/ingestao/mapear-cartao';
import { obterPessoas } from '@/server/perfil/perfil';
import { obterResumoGastos } from '@/server/visualizacao/resumo-gastos';

export type CategoriaComUso = {
  id: number;
  nome: string;
  icone: string;
  revisar: boolean;
  qtd: number;
  aCentavos: number;
  bCentavos: number;
};

// Categorias ativas com o uso numa competência (CAT-01, EDGE-02): quantos
// lançamentos (cartão "não é do casal" fica de fora, como no resumo) e o
// valor de cada pessoa, `a` = azul e `b` = rosa. O valor por pessoa é o de
// `obterResumoGastos`: a parte do titular menos a divisão enviada, mais as
// divisões recebidas.
export async function listarCategoriasComUso(ano: number, mes: number): Promise<CategoriaComUso[]> {
  const contas = await listarContasCasal();
  const [categorias, contagens, resumo, pessoas] = await Promise.all([
    db.select().from(categoria).where(isNull(categoria.removidoEm)).orderBy(asc(categoria.nome)),
    db
      .select({ categoriaId: lancamento.categoriaId, qtd: sql<number>`count(*)::int` })
      .from(lancamento)
      .innerJoin(cartao, eq(lancamento.cartaoId, cartao.id))
      .where(and(eq(lancamento.competenciaAno, ano), eq(lancamento.competenciaMes, mes), eq(cartao.terceiro, false)))
      .groupBy(lancamento.categoriaId),
    obterResumoGastos(ano, mes, contas),
    obterPessoas(),
  ]);

  const qtdPorCategoria = new Map(contagens.map((c) => [c.categoriaId, c.qtd]));
  const valorDe = (usuarioId: string | undefined, categoriaId: number) =>
    resumo.pessoas
      .find((p) => p.usuarioId === usuarioId)
      ?.categorias.find((c) => c.categoriaId === categoriaId)?.totalCentavos ?? 0;
  const [azul, rosa] = pessoas;

  return categorias.map((c) => ({
    id: c.id,
    nome: c.nome,
    icone: c.icone,
    revisar: c.iconeRevisar,
    qtd: qtdPorCategoria.get(c.id) ?? 0,
    aCentavos: valorDe(azul?.usuarioId, c.id),
    bCentavos: valorDe(rosa?.usuarioId, c.id),
  }));
}
