import Link from 'next/link';
import { SplitBar } from '@/components/meio-a-meio/divisao';
import { CategoryTile, PersonDot, PersonMarker } from '@/components/meio-a-meio/marcadores';
import { NOME_MES } from '@/lib/competencia';
import type { Chave } from '@/lib/meio-a-meio/icones';
import { artigo } from '@/lib/meio-a-meio/pessoas';
import { estadoInicio, topCategorias } from '@/lib/meio-a-meio/resumo';
import { formatarValorEmReais } from '@/lib/moeda';
import { listarLancamentosParaCorrecao } from '@/server/categorizacao/corrigir-categoria';
import { listarCategorias } from '@/server/categorizacao/gerenciar-categorias';
import { listarCartoesPendentes } from '@/server/ingestao/mapear-cartao';
import { projetarParcelasFuturas } from '@/server/parcelas/projetar-parcelas-futuras';
import { obterPessoas, type Pessoa } from '@/server/perfil/perfil';
import { obterResumoGastos, type CategoriaResumo } from '@/server/visualizacao/resumo-gastos';

// Início Meio a Meio (captures/inicio-claro.png, inicio-escuro.png,
// inicio-celular.png), sem a data de vencimento (AD-007).

function proximaCompetencia(ano: number, mes: number): { ano: number; mes: number } {
  return mes === 12 ? { ano: ano + 1, mes: 1 } : { ano, mes: mes + 1 };
}

const MENSAGEM_FALHA = 'Não foi possível carregar o resumo agora. Tente novamente em instantes.';

async function carregar(ano: number, mes: number) {
  const [pessoas, pendentesCartoes, resumo, lancamentos, competencias, categorias] = await Promise.all([
    obterPessoas(),
    listarCartoesPendentes(),
    obterResumoGastos(ano, mes),
    listarLancamentosParaCorrecao(ano, mes),
    projetarParcelasFuturas(),
    listarCategorias(),
  ]);
  return { pessoas, pendentesCartoes, resumo, totalLancamentos: lancamentos.length, competencias, categorias };
}

// "Onde [pessoa] gastou": as 3 maiores categorias, com a barra relativa à maior.
function OndeGastou({
  pessoa,
  categorias,
  iconePorCategoria,
}: {
  pessoa: Pessoa;
  categorias: CategoriaResumo[];
  iconePorCategoria: Map<number, Chave>;
}) {
  const top = topCategorias({ categorias }, 3).filter((c) => c.totalCentavos > 0);
  const maior = top[0]?.totalCentavos ?? 0;
  return (
    <section className="mm-col" aria-label={`Onde ${artigo(pessoa.cor)} ${pessoa.nome} gastou`}>
      <h2>
        <PersonDot tipo={pessoa.cor} />
        Onde {artigo(pessoa.cor)} {pessoa.nome} gastou
      </h2>
      {top.length === 0 ? (
        <p className="mm-col__vazio">Nenhum gasto neste mês.</p>
      ) : (
        <ul>
          {top.map((categoria) => (
            <li key={categoria.categoriaId} className="mm-crow2">
              <CategoryTile icone={iconePorCategoria.get(categoria.categoriaId) ?? null} />
              <span>{categoria.nome}</span>
              <span className="mm-crow2__bar" aria-hidden="true">
                <span
                  className={`mm-fill--${pessoa.cor}`}
                  style={{ width: `${(categoria.totalCentavos * 100) / maior}%` }}
                />
              </span>
              <span className="mm-crow2__v">{formatarValorEmReais(categoria.totalCentavos)}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export default async function Home() {
  const agora = new Date();
  const ano = agora.getFullYear();
  const mes = agora.getMonth() + 1;

  let dados: Awaited<ReturnType<typeof carregar>> | null = null;
  try {
    dados = await carregar(ano, mes);
  } catch (error) {
    console.error('Falha ao carregar dados do Início:', error);
  }

  // INI-07
  if (!dados) {
    return (
      <main className="mm-body">
        <p className="mm-alert" role="alert">
          {MENSAGEM_FALHA}
        </p>
      </main>
    );
  }

  const { pessoas, pendentesCartoes, resumo, totalLancamentos, competencias, categorias } = dados;
  const azul = pessoas.find((p) => p.cor === 'azul');
  const rosa = pessoas.find((p) => p.cor === 'rosa');
  const resumoDe = (pessoa: Pessoa | undefined) => resumo.pessoas.find((r) => r.usuarioId === pessoa?.usuarioId);
  const aCentavos = resumoDe(azul)?.totalCentavos ?? 0;
  const bCentavos = resumoDe(rosa)?.totalCentavos ?? 0;
  const iconePorCategoria = new Map(categorias.map((c) => [c.id, c.icone as Chave]));

  const estado = estadoInicio({ totalLancamentos, pendentesCartoes: pendentesCartoes.length });

  // INI-03: lançamentos de cartão sem dono ainda não entram na divisão.
  const semDono = resumo.pendentes.itens.filter((item) => item.motivo === 'titular_pendente');
  const somaSemDono = semDono.reduce((soma, item) => soma + item.valorCentavos, 0);

  const proxima = proximaCompetencia(ano, mes);
  const totalProximoMes =
    competencias.find((c) => c.competenciaAno === proxima.ano && c.competenciaMes === proxima.mes)?.totalCentavos ?? 0;

  return (
    <main className="mm-body">
      <div className="mm-month">
        <h1>
          {NOME_MES[mes]} <strong>{formatarValorEmReais(aCentavos + bCentavos)}</strong>
        </h1>
      </div>

      {estado === 'fatura-nao-enviada' ? (
        // INI-04
        <div className="mm-alert mm-alert--grande">
          <b>Fatura de {NOME_MES[mes]} ainda não enviada</b>
          <Link href="/upload" className="mm-alert__go">
            Enviar fatura →
          </Link>
        </div>
      ) : estado === 'cartoes-pendentes' ? (
        // INI-05
        <div className="mm-alert mm-alert--grande">
          <b>{pendentesCartoes.length} cartão(ões) pendente(s) de mapeamento</b>
          <Link href="/cartoes" className="mm-alert__go">
            Mapear cartões →
          </Link>
        </div>
      ) : (
        azul &&
        rosa && (
          <>
            <div className="mm-inicio-hbar">
              <SplitBar azul={azul} rosa={rosa} aCentavos={aCentavos} bCentavos={bCentavos} />
            </div>
            <div className="mm-inicio-vbar">
              <SplitBar azul={azul} rosa={rosa} aCentavos={aCentavos} bCentavos={bCentavos} orientacao="vertical" />
            </div>
          </>
        )
      )}

      {semDono.length > 0 && (
        <div className="mm-alert mm-alert--ini" data-aviso="sem-dono">
          <PersonMarker tipo="sem-dono" tamanho="sm" />
          <span className="mm-alert__longo">
            {semDono.length} lançamentos sem dono, somando {formatarValorEmReais(somaSemDono)}. Eles ainda não entram na
            divisão.
          </span>
          <span className="mm-alert__curto">
            {semDono.length} sem dono · {formatarValorEmReais(somaSemDono)}
          </span>
          <Link href="/lancamentos?filtro=sem-dono" className="mm-alert__go">
            Revisar →
          </Link>
        </div>
      )}

      {estado !== 'fatura-nao-enviada' && azul && rosa && (
        <div className="mm-cols">
          <OndeGastou pessoa={azul} categorias={resumoDe(azul)?.categorias ?? []} iconePorCategoria={iconePorCategoria} />
          <OndeGastou pessoa={rosa} categorias={resumoDe(rosa)?.categorias ?? []} iconePorCategoria={iconePorCategoria} />
        </div>
      )}

      {totalProximoMes > 0 && (
        <Link href="/parcelas" className="mm-next">
          <span>{NOME_MES[proxima.mes]} já começa com parcelas comprometidas</span>
          <strong>{formatarValorEmReais(totalProximoMes)}</strong>
        </Link>
      )}
    </main>
  );
}
