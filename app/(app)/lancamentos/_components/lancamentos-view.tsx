'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { MiniSplitBar } from '@/components/meio-a-meio/divisao';
import { PersonDot, PersonMarker } from '@/components/meio-a-meio/marcadores';
import { NOME_MES } from '@/lib/competencia';
import { agruparPorDia, contarSemDono, filtrarLancamentos, somarParte, type FiltroCategoria } from '@/lib/meio-a-meio/lancamentos';
import { artigo } from '@/lib/meio-a-meio/pessoas';
import { formatarValorEmReais } from '@/lib/moeda';
import type { LancamentoParaCorrecao } from '@/server/categorizacao/corrigir-categoria';
import type { Pessoa } from '@/server/perfil/perfil';
import { LancamentoItem } from './lancamento-item';

// Lançamentos Meio a Meio (captures/lancamentos-claro.png, lancamentos-escuro.png).

export type FiltroPessoa = 'todos' | 'divididos' | 'sem-dono';

type Categoria = { id: number; nome: string };

type LancamentosViewProps = {
  lancamentos: LancamentoParaCorrecao[];
  categorias: Categoria[];
  pessoas: Pessoa[];
  // Total resolvido de cada pessoa, na ordem de `pessoas` (azul primeiro).
  totais: number[];
  semDonoCentavos: number;
  filtroInicial: FiltroPessoa;
  mes: number;
  ano: number;
};

const DIAS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];

// "Sábado, 28 de novembro" (LAN-01).
function rotuloDia(data: string): string {
  const [ano, mes, dia] = data.split('-').map(Number);
  const semana = new Date(ano, mes - 1, dia).getDay();
  return `${DIAS[semana]}, ${dia} de ${NOME_MES[mes].toLowerCase()}`;
}

function mesVizinho(ano: number, mes: number, passo: 1 | -1): { ano: number; mes: number } {
  const m = mes + passo;
  if (m === 0) return { ano: ano - 1, mes: 12 };
  if (m === 13) return { ano: ano + 1, mes: 1 };
  return { ano, mes: m };
}

export function LancamentosView({
  lancamentos,
  categorias,
  pessoas,
  totais,
  semDonoCentavos,
  filtroInicial,
  mes,
  ano,
}: LancamentosViewProps) {
  // 'todos', 'divididos', 'sem-dono' ou o id da pessoa escolhida.
  const [filtro, setFiltro] = useState<string>(filtroInicial);
  const [categoria, setCategoria] = useState<FiltroCategoria>('todas');
  const [aberto, setAberto] = useState<number | null>(null);

  const itens = useMemo(
    () => lancamentos.map((item) => ({ ...item, categoriaId: item.categoriaRemovida ? null : item.categoriaId })),
    [lancamentos]
  );

  const pessoaFiltro = pessoas.some((p) => p.usuarioId === filtro) ? filtro : null;
  const filtrados = useMemo(
    () =>
      filtrarLancamentos(itens, {
        pessoa: pessoaFiltro,
        divididos: filtro === 'divididos',
        semDono: filtro === 'sem-dono',
        categoria,
      }),
    [itens, pessoaFiltro, filtro, categoria]
  );
  const grupos = agruparPorDia(filtrados);
  const qtdSemDono = contarSemDono(itens);
  const pessoaPorId = new Map(pessoas.map((p) => [p.usuarioId, p]));
  const [azul, rosa] = pessoas;
  const algumFiltro = filtro !== 'todos' || categoria !== 'todas';

  const pessoaEscolhida = pessoaFiltro ? pessoaPorId.get(pessoaFiltro) : undefined;
  const rotuloTotal = pessoaEscolhida
    ? `Parte d${artigo(pessoaEscolhida.cor)} ${pessoaEscolhida.nome}`
    : algumFiltro
      ? 'Total do filtro'
      : `Total de ${NOME_MES[mes].toLowerCase()}`;
  const totalMostrado = algumFiltro ? somarParte(filtrados, pessoaFiltro) : totais.reduce((s, t) => s + t, 0);

  const anterior = mesVizinho(ano, mes, -1);
  const proximo = mesVizinho(ano, mes, 1);

  const botoes: { valor: string; rotulo: string; ponto: 'azul' | 'rosa' | 'dividido' | 'sem-dono' | null }[] = [
    { valor: 'todos', rotulo: 'Todos', ponto: null },
    ...pessoas.map((p) => ({ valor: p.usuarioId, rotulo: p.nome, ponto: p.cor })),
    { valor: 'divididos', rotulo: 'Divididos', ponto: 'dividido' as const },
    { valor: 'sem-dono', rotulo: `Sem dono · ${qtdSemDono}`, ponto: 'sem-dono' as const },
  ];

  return (
    <>
      <div className="mm-ph">
        <div>
          <h1>Lançamentos</h1>
          <p>
            {lancamentos.length} lançamentos na fatura de {NOME_MES[mes].toLowerCase()}
          </p>
        </div>
        <nav className="mm-mswitch" aria-label="Mês da fatura">
          <Link href={`/lancamentos?mes=${anterior.mes}&ano=${anterior.ano}`} aria-label="Mês anterior">
            ‹
          </Link>
          <span>
            {NOME_MES[mes]} {ano}
          </span>
          <Link href={`/lancamentos?mes=${proximo.mes}&ano=${proximo.ano}`} aria-label="Próximo mês">
            ›
          </Link>
        </nav>
      </div>

      <div className="mm-filtros">
        <div className="mm-seg" role="group" aria-label="Filtrar por pessoa">
          {botoes.map((b) => (
            <button key={b.valor} type="button" aria-pressed={filtro === b.valor} onClick={() => setFiltro(b.valor)}>
              {b.ponto && <PersonDot tipo={b.ponto} />}
              {b.rotulo}
            </button>
          ))}
        </div>
        <label className="mm-sel">
          <span className="sr-only">Categoria</span>
          <select
            value={categoria === 'todas' ? '' : categoria === 'sem_categoria' ? 'sem' : String(categoria)}
            onChange={(e) => {
              const v = e.target.value;
              setCategoria(v === '' ? 'todas' : v === 'sem' ? 'sem_categoria' : Number(v));
            }}
          >
            <option value="">Todas as categorias</option>
            <option value="sem">Sem categoria</option>
            {categorias.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nome}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="mm-lgrid">
        <section className="mm-card mm-lista" aria-label="Lançamentos">
          {grupos.length === 0 ? (
            <p className="mm-vazio">
              {algumFiltro ? 'Nenhum lançamento encontrado para este filtro.' : 'Nenhum lançamento nesta competência.'}
            </p>
          ) : (
            grupos.map((grupo) => (
              <div key={grupo.data}>
                <h2 className="mm-day">{rotuloDia(grupo.data)}</h2>
                <ul>
                  {grupo.itens.map((item) => (
                    <LancamentoItem
                      key={item.id}
                      item={item}
                      dono={item.titularUsuarioId ? pessoaPorId.get(item.titularUsuarioId) : undefined}
                      pessoas={pessoas}
                      categorias={categorias}
                      aberto={aberto === item.id}
                      onAbrir={(abrir) => setAberto(abrir ? item.id : null)}
                    />
                  ))}
                </ul>
              </div>
            ))
          )}
        </section>

        <aside className="mm-card mm-side" aria-label="Resumo">
          <div>
            <div className="mm-side__lbl">{rotuloTotal}</div>
            <div className="mm-side__tot" data-total="">
              {formatarValorEmReais(totalMostrado)}
            </div>
          </div>
          {azul && rosa && (
            <>
              <MiniSplitBar aCentavos={totais[0]} bCentavos={totais[1]} />
              {pessoas.map((p, i) => (
                <div key={p.usuarioId} className="mm-kv">
                  <PersonMarker tipo="dono" cor={p.cor} inicial={p.inicial} nome={p.nome} tamanho="sm" />
                  <span>{p.nome}</span>
                  <span className="mm-num">{formatarValorEmReais(totais[i])}</span>
                </div>
              ))}
            </>
          )}
          <div className="mm-kv">
            <PersonMarker tipo="sem-dono" tamanho="sm" />
            <span>Sem dono · {qtdSemDono}</span>
            <span className="mm-num mm-mut">{formatarValorEmReais(semDonoCentavos)}</span>
          </div>
          <p>Os lançamentos sem dono não entram na conta de ninguém até o cartão ser mapeado.</p>
        </aside>
      </div>
    </>
  );
}
