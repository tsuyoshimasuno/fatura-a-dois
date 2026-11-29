'use client';

import { useState } from 'react';
import { SplitEditor } from '@/components/meio-a-meio/divisao';
import { CategoryTag, PersonDot, PersonMarker } from '@/components/meio-a-meio/marcadores';
import { NOME_MES } from '@/lib/competencia';
import { ICONES, type Chave } from '@/lib/meio-a-meio/icones';
import { alturasBarras, type CompetenciaPorPessoa } from '@/lib/meio-a-meio/parcelas';
import { formatarValorEmReais } from '@/lib/moeda';
import type { CompraEmAndamento } from '@/server/parcelas/compras-em-andamento';
import { dividirCompraParcelada, removerDivisaoCompra } from '@/server/parcelas/dividir-compra';
import type { Pessoa } from '@/server/perfil/perfil';

type ParcelasViewProps = {
  competencias: CompetenciaPorPessoa[];
  compras: CompraEmAndamento[];
  pessoas: Pessoa[];
};

// Geometria do gráfico (mesmas medidas da captura): base em y=150, maior
// barra com 120 de altura, barras de 80 a cada 120.
const BASE = 150;
const ALTURA_MAX = 120;

// "1.240,00": o valor sem o "R$", como nos rótulos da captura.
function semMoeda(centavos: number): string {
  return formatarValorEmReais(centavos).replace(/^R\$\s*/, '');
}

function Grafico({ competencias }: { competencias: CompetenciaPorPessoa[] }) {
  const alturas = alturasBarras(
    competencias.map((c) => c.total),
    ALTURA_MAX
  );
  const descricao = competencias
    .map((c) => `${NOME_MES[c.competenciaMes]} ${formatarValorEmReais(c.total)}`)
    .join('; ');

  return (
    <svg viewBox="0 0 520 178" role="img" aria-label={descricao} className="mm-chart__svg">
      <line className="mm-chart__base" x1="0" y1={BASE} x2="520" y2={BASE} />
      <line className="mm-chart__gl" x1="0" y1={BASE - ALTURA_MAX} x2="520" y2={BASE - ALTURA_MAX} strokeDasharray="3 4" />
      {competencias.map((c, i) => {
        const x = 30 + i * 120;
        const escala = c.total > 0 ? alturas[i] / c.total : 0;
        const ha = c.aCentavos * escala;
        const hb = c.bCentavos * escala;
        const hu = Math.max(0, alturas[i] - ha - hb);
        return (
          <g key={`${c.competenciaAno}-${c.competenciaMes}`} data-competencia={c.competenciaMes}>
            {ha > 0 && <rect className="mm-chart__a" x={x} y={BASE - ha} width="80" height={ha} />}
            {hb > 0 && <rect className="mm-chart__b" x={x} y={BASE - ha - hb} width="80" height={hb} />}
            {hu > 0 && <rect className="mm-chart__u" x={x} y={BASE - alturas[i]} width="80" height={hu} />}
            <text className="mm-chart__tk" x={x + 40} y={BASE - alturas[i] - 8} textAnchor="middle">
              {semMoeda(c.total)}
            </text>
            <text className="mm-chart__tm" x={x + 40} y="170" textAnchor="middle">
              {NOME_MES[c.competenciaMes].slice(0, 3).toLowerCase()}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

function iconeValido(icone: string | null): Chave | null {
  return icone && ICONES.some((i) => i.chave === icone) ? (icone as Chave) : null;
}

function Compra({ compra, pessoas }: { compra: CompraEmAndamento; pessoas: Pessoa[] }) {
  const [aberto, setAberto] = useState(false);
  const dono = pessoas.find((p) => p.usuarioId === compra.donoId);
  const outro = dono ? pessoas.find((p) => p.usuarioId !== dono.usuarioId) : undefined;
  const azul = pessoas.find((p) => p.cor === 'azul');
  const rosa = pessoas.find((p) => p.cor === 'rosa');
  const dividida = compra.divisaoParaId !== null && compra.divisaoValorCentavos !== null;
  const tipo = !dono ? 'sem-dono' : dividida ? 'dividido' : dono.cor;
  const podeDividir = Boolean(dono && outro && azul && rosa && compra.valorCentavos > 0);

  async function depois(resposta: { ok: boolean; message?: string }) {
    // A ação revalida /parcelas: a resposta já traz a tela atualizada.
    if (resposta.ok) setAberto(false);
    return resposta;
  }

  return (
    <li className={`mm-prow${aberto ? ' mm-prow--edit' : ''}`} data-compra={compra.estabelecimento}>
      {!dono ? (
        <PersonMarker tipo="sem-dono" />
      ) : dividida ? (
        <PersonMarker tipo="dividido" />
      ) : (
        <PersonMarker tipo="dono" cor={dono.cor} inicial={dono.inicial} nome={dono.nome} />
      )}
      <div className="mm-prow__info">
        <span className="mm-prow__nm">
          {podeDividir ? (
            // AD-016: a compra é o controle que abre "Dividir compra"; a área
            // clicável cobre a linha toda (.mm-prow__abrir::after).
            <button
              type="button"
              className="mm-prow__abrir"
              aria-expanded={aberto}
              aria-label={`Dividir compra ${compra.estabelecimento}`}
              onClick={() => setAberto((v) => !v)}
            >
              {compra.estabelecimento}
            </button>
          ) : (
            <b>{compra.estabelecimento}</b>
          )}
          <CategoryTag icone={iconeValido(compra.categoriaIcone)} nome={compra.categoriaNome} />
        </span>
        <span className={`mm-dots mm-dots--${tipo}`} aria-hidden="true">
          {Array.from({ length: compra.totalParcelas }, (_, i) => (
            <i key={i} className={i < compra.parcelaNumero ? 'mm-dots__f' : undefined} />
          ))}
        </span>
      </div>
      <div className="mm-prow__dir">
        <span className="mm-num">{formatarValorEmReais(compra.valorCentavos)}</span>
        <small>
          {compra.parcelaNumero} de {compra.totalParcelas}
        </small>
      </div>
      {aberto && podeDividir && (
        <div className="mm-prow__extra">
          <SplitEditor
            totalCentavos={compra.valorCentavos}
            azul={azul!}
            rosa={rosa!}
            donoCor={dono!.cor}
            valorDivididoCentavos={dividida ? compra.divisaoValorCentavos : null}
            rotuloValor={`Valor por parcela de ${outro!.nome}`}
            onSalvar={async (valor) => depois(await dividirCompraParcelada(compra.compraId, outro!.usuarioId, valor))}
            onRemover={async () => depois(await removerDivisaoCompra(compra.compraId))}
            onFechar={() => setAberto(false)}
          />
        </div>
      )}
    </li>
  );
}

export function ParcelasView({ competencias, compras, pessoas }: ParcelasViewProps) {
  const [azul, rosa] = pessoas;
  return (
    <>
      <div className="mm-ph">
        <div>
          <h1>Parcelas</h1>
          <p>
            {compras.length === 1
              ? '1 compra parcelada em andamento'
              : `${compras.length} compras parceladas em andamento`}
          </p>
        </div>
      </div>

      {compras.length === 0 && competencias.length === 0 ? (
        <p className="mm-card mm-vazio">Nenhuma compra parcelada em andamento no momento.</p>
      ) : (
        <div className="mm-pgrid">
          <section className="mm-card mm-chart" aria-labelledby="parcelas-grafico">
            <h2 id="parcelas-grafico">O que já está comprometido</h2>
            <p>Soma das parcelas que ainda vão cair, por mês e por pessoa</p>
            <Grafico competencias={competencias} />
            <div className="mm-legend">
              {azul && (
                <span>
                  <PersonDot tipo="azul" />
                  {azul.nome}
                </span>
              )}
              {rosa && (
                <span>
                  <PersonDot tipo="rosa" />
                  {rosa.nome}
                </span>
              )}
              <span>Compras divididas entram na proporção da divisão</span>
            </div>
          </section>
          <section className="mm-card mm-plist" aria-labelledby="parcelas-compras">
            <h2 id="parcelas-compras">Compras em andamento</h2>
            <ul>
              {compras.map((compra) => (
                <Compra key={compra.compraId} compra={compra} pessoas={pessoas} />
              ))}
            </ul>
          </section>
        </div>
      )}
    </>
  );
}
