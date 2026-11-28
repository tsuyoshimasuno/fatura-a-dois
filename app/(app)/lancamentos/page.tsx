import { competenciaValida } from '@/lib/competencia';
import { listarLancamentosParaCorrecao } from '@/server/categorizacao/corrigir-categoria';
import { listarCategorias } from '@/server/categorizacao/gerenciar-categorias';
import { listarContasCasal } from '@/server/ingestao/mapear-cartao';
import { obterPessoas } from '@/server/perfil/perfil';
import { obterResumoGastos } from '@/server/visualizacao/resumo-gastos';
import { LancamentosView, type FiltroPessoa } from './_components/lancamentos-view';

// Filtro inicial vindo do link "Revisar →" do Início (INI-03) ou de outro link
// direto; qualquer outro valor abre em "Todos".
function filtroValido(bruto: string | undefined): FiltroPessoa {
  return bruto === 'sem-dono' || bruto === 'divididos' ? bruto : 'todos';
}

type LancamentosPageProps = {
  searchParams: Promise<{ mes?: string; ano?: string; filtro?: string }>;
};

export default async function LancamentosPage({ searchParams }: LancamentosPageProps) {
  const params = await searchParams;
  const { mes, ano } = competenciaValida(params.mes, params.ano);

  const [lancamentos, categorias, contas, pessoas] = await Promise.all([
    listarLancamentosParaCorrecao(ano, mes),
    listarCategorias(),
    listarContasCasal(),
    obterPessoas(),
  ]);
  const resumo = await obterResumoGastos(ano, mes, contas);

  // Lançamentos de cartão sem dono: ainda não entram na conta de ninguém.
  const semDono = resumo.pendentes.itens.filter((item) => item.motivo === 'titular_pendente');

  return (
    <main className="mm-body">
      <LancamentosView
        // Remonta ao trocar de mês ou de filtro pela URL.
        key={`${ano}-${mes}-${params.filtro ?? ''}`}
        lancamentos={lancamentos}
        categorias={categorias.map((c) => ({ id: c.id, nome: c.nome }))}
        pessoas={pessoas}
        totais={pessoas.map((p) => resumo.pessoas.find((r) => r.usuarioId === p.usuarioId)?.totalCentavos ?? 0)}
        semDonoCentavos={semDono.reduce((soma, item) => soma + item.valorCentavos, 0)}
        filtroInicial={filtroValido(params.filtro)}
        mes={mes}
        ano={ano}
      />
    </main>
  );
}
