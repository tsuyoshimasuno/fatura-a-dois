import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { NOME_MES } from '@/lib/competencia';
import { formatarValorEmReais } from '@/lib/moeda';
import { listarCartoesPendentes } from '@/server/ingestao/mapear-cartao';
import { obterResumoGastos, type CategoriaResumo } from '@/server/visualizacao/resumo-gastos';
import { obterComprometimentoLimiteMensal } from '@/server/parcelas/comprometimento-limite';
import { projetarParcelasFuturas } from '@/server/parcelas/projetar-parcelas-futuras';
import { listarLancamentosParaCorrecao } from '@/server/categorizacao/corrigir-categoria';
import { ComposicaoCategoria } from './_components/composicao-categoria';

// Mês seguinte ao informado, com virada de ano (`mes` 1-indexado) -- mesmo
// princípio de `avancarCompetencia` em
// server/parcelas/projetar-parcelas-futuras.ts, mas não importado de lá
// porque aquela função é privada ao módulo (não exportada) e o Code Map desta
// story não autoriza modificar aquele arquivo para exportá-la.
function proximaCompetencia(ano: number, mes: number): { ano: number; mes: number } {
  return mes === 12 ? { ano: ano + 1, mes: 1 } : { ano, mes: mes + 1 };
}

// Agrega `categorias` das duas pessoas por `categoriaId` para o componente
// `<ComposicaoCategoria>` (Story 9.1) -- nenhuma query nova, só reduz o
// campo `categorias` que `obterResumoGastos` já retorna por pessoa (cada
// pessoa já vem com sua própria lista somada, ver
// server/visualizacao/resumo-gastos.ts). Ordenado por totalCentavos desc
// (maior fatia primeiro), mesmo critério já usado por `obterResumoGastos`
// dentro de cada pessoa.
function agregarCategoriasDoCasal(pessoas: { categorias: CategoriaResumo[] }[]): CategoriaResumo[] {
  const porCategoria = new Map<number, CategoriaResumo>();

  for (const pessoa of pessoas) {
    for (const categoria of pessoa.categorias) {
      const existente = porCategoria.get(categoria.categoriaId);
      porCategoria.set(categoria.categoriaId, {
        categoriaId: categoria.categoriaId,
        nome: categoria.nome,
        totalCentavos: (existente?.totalCentavos ?? 0) + categoria.totalCentavos,
      });
    }
  }

  return Array.from(porCategoria.values()).sort((a, b) => b.totalCentavos - a.totalCentavos);
}

export default async function Home() {
  const agora = new Date();
  const anoAtual = agora.getFullYear();
  const mesAtual = agora.getMonth() + 1;

  // Antes desta story, "/" não tinha nenhuma dependência de dado. Com
  // `force-dynamic` no layout, uma falha aqui não derruba o app inteiro (o
  // layout já degrada para badge zerado), mas ainda derrubaria só esta
  // página sem tratamento -- degrada para uma mensagem de erro simples em vez
  // de crashar, já que o dashboard é conveniência de leitura, não algo
  // crítico que deva impedir o usuário de navegar pelo resto do app.
  let dadosDashboard: {
    pendentesCartoes: Awaited<ReturnType<typeof listarCartoesPendentes>>;
    resumo: Awaited<ReturnType<typeof obterResumoGastos>>;
    totalLancamentos: number;
    competencias: Awaited<ReturnType<typeof projetarParcelasFuturas>>;
    comprometimentos: Awaited<ReturnType<typeof obterComprometimentoLimiteMensal>>;
  } | null = null;

  try {
    // As quatro leituras da competência atual/parcelas não dependem uma da
    // outra -- disparadas em paralelo. `obterComprometimentoLimiteMensal`
    // precisa do resultado de `projetarParcelasFuturas`, então essa é
    // sequencial (mesmo padrão de app/(app)/parcelas/page.tsx).
    const [pendentesCartoes, resumo, lancamentosDaCompetencia, competencias] = await Promise.all([
      listarCartoesPendentes(),
      obterResumoGastos(anoAtual, mesAtual),
      listarLancamentosParaCorrecao(anoAtual, mesAtual),
      projetarParcelasFuturas(),
    ]);
    const comprometimentos = await obterComprometimentoLimiteMensal(competencias);

    dadosDashboard = {
      pendentesCartoes,
      resumo,
      totalLancamentos: lancamentosDaCompetencia.length,
      competencias,
      comprometimentos,
    };
  } catch (error) {
    console.error('Falha ao carregar dados do dashboard:', error);
  }

  if (!dadosDashboard) {
    return (
      <main className="page">
        <div className="page-header">
          <h1 className="page-title">Fatura a Dois</h1>
        </div>
        <p className="hint">Não foi possível carregar o resumo agora. Tente novamente em instantes.</p>
      </main>
    );
  }

  const { pendentesCartoes, resumo, totalLancamentos, competencias, comprometimentos } = dadosDashboard;

  // "Fatura ainda não enviada": nenhum lançamento existe para a competência
  // do mês calendário atual -- checado via `listarLancamentosParaCorrecao`
  // (não filtra por cartão terceiro, ao contrário de `pessoas`/`pendentes` de
  // `obterResumoGastos`), para não confundir "upload já feito, mas só de
  // lançamentos de um cartão marcado terceiro" com "nada foi enviado ainda".
  const faturaNaoEnviada = totalLancamentos === 0;

  const totalCombinado = resumo.pessoas.reduce((soma, pessoa) => soma + pessoa.totalCentavos, 0);

  // Story 9.1: dado para `<ComposicaoCategoria>` -- agregação pura, sem
  // query nova (reduz o campo `categorias` que `obterResumoGastos` já
  // retorna por pessoa). `temGastoCategorizado` decide se o componente é
  // renderizado (Boundaries: omitir inteiro, sem placeholder, se nenhuma
  // categoria tem gasto ainda -- ex. só pendentes).
  const categoriasDoCasal = agregarCategoriasDoCasal(resumo.pessoas);
  const temGastoCategorizado = categoriasDoCasal.some((categoria) => categoria.totalCentavos > 0);

  const proxima = proximaCompetencia(anoAtual, mesAtual);
  const totalProximoMes = competencias.find(
    (competencia) =>
      competencia.competenciaAno === proxima.ano && competencia.competenciaMes === proxima.mes
  )?.totalCentavos;
  const comprometimentoProximoMes = comprometimentos.find(
    (comprometimento) =>
      comprometimento.competenciaAno === proxima.ano && comprometimento.competenciaMes === proxima.mes
  );

  return (
    <main className="page">
      <div className="page-header">
        <h1 className="page-title">Fatura a Dois</h1>
        <p className="page-subtitle">
          Status da competência atual e atalhos para o que precisa de atenção.
        </p>
      </div>

      {faturaNaoEnviada ? (
        <Card>
          <CardHeader>
            <CardTitle asChild className="text-[22.5px] font-bold">
              <h2>Fatura de {NOME_MES[mesAtual]} ainda não enviada</h2>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Link href="/upload" className="link">
              Enviar fatura →
            </Link>
          </CardContent>
        </Card>
      ) : pendentesCartoes.length > 0 ? (
        <Card>
          <CardHeader>
            <CardTitle asChild className="text-[22.5px] font-bold">
              <h2>{pendentesCartoes.length} cartão(ões) pendente(s) de mapeamento</h2>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Link href="/cartoes" className="link">
              Mapear cartões →
            </Link>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            {/* Story 9.1: h2 continua com o tamanho/section-title de sempre
                (text-[22.5px]); só o VALOR ganha .valor-destaque (fonte
                geométrica + tabular-nums) -- span dedicado, não o <h2>
                inteiro, pra não aumentar o rótulo "Gastos de {mês}:" junto. */}
            <CardTitle asChild className="text-[22.5px] font-bold">
              <h2>
                Gastos de {NOME_MES[mesAtual]}: <span className="valor-destaque">{formatarValorEmReais(totalCombinado)}</span>
              </h2>
            </CardTitle>
          </CardHeader>
          <CardContent>
            {/* Boundaries da spec-9-1: só renderizar a barra quando este
                card já renderiza (fatura enviada + sem cartão pendente,
                ramo garantido por já estarmos neste `else`) E há pelo menos
                1 categoria com gasto -- caso contrário omitir o componente
                inteiro, sem placeholder vazio. */}
            {temGastoCategorizado && <ComposicaoCategoria categorias={categoriasDoCasal} />}
            {resumo.pendentes.itens.length > 0 && (
              <p className="hint" style={{ marginBottom: '0.75rem' }}>
                {/* Pill reaproveitado de `.badge-pending`/`var(--pending)` (o
                    mesmo usado em nav.tsx para as contagens de pendência na
                    sidebar) -- reposicionado antes do texto, com
                    `marginRight` em vez do `marginLeft` que o uso em nav.tsx
                    tem, para dar sinal visual de atenção a este aviso sem
                    introduzir cor/token novo (spec-ux-audit-header-home). */}
                <span
                  className="badge-pending"
                  style={{ marginLeft: 0, marginRight: '0.375rem' }}
                  aria-label={`${resumo.pendentes.itens.length} pendente(s)`}
                >
                  {resumo.pendentes.itens.length}
                </span>{' '}
                Pendente de revisão: {formatarValorEmReais(resumo.pendentes.totalCentavos)}{' '}
                -- ainda não contado no total acima.
              </p>
            )}
            <Link href={`/lancamentos?mes=${mesAtual}&ano=${anoAtual}`} className="link">
              Ver gastos →
            </Link>
          </CardContent>
        </Card>
      )}

      {comprometimentoProximoMes && totalProximoMes !== undefined && (
        <Card>
          <CardContent>
            <p className="hint" style={{ marginBottom: '0.5rem' }}>
              {NOME_MES[proxima.mes]} já tem {formatarValorEmReais(totalProximoMes)} comprometido em
              parcelas.
            </p>
            <Link href="/parcelas" className="link">
              Ver parcelas →
            </Link>
          </CardContent>
        </Card>
      )}
    </main>
  );
}
