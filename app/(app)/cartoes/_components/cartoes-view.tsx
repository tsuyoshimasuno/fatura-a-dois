'use client';

import { useState } from 'react';
import { ConfirmDialog } from '@/components/meio-a-meio/confirm-dialog';
import { PersonMarker } from '@/components/meio-a-meio/marcadores';
import { useToast } from '@/components/meio-a-meio/toast';
import { NOME_MES } from '@/lib/competencia';
import { artigo } from '@/lib/meio-a-meio/pessoas';
import { formatarValorEmReais } from '@/lib/moeda';
import {
  desfazerRejeicaoCartao,
  mapearCartao,
  rejeitarCartaoTerceiro,
  type CartaoAtribuido,
} from '@/server/ingestao/mapear-cartao';
import { trocarDonoCartao } from '@/server/ingestao/trocar-dono-cartao';
import type { Pessoa } from '@/server/perfil/perfil';

// Cartões Meio a Meio (captures/cartoes-claro.png, cartoes-escuro.png):
// pendentes primeiro, depois os cartões de cada pessoa, depois os marcados
// como "não é do casal".

export type CartaoPendente = {
  id: number;
  final4: string;
  competencia: { ano: number; mes: number } | null;
  qtdLancamentos: number;
  somaCentavos: number;
  primeiroUso: string | null;
};

type CartoesViewProps = {
  pendentes: CartaoPendente[];
  grupos: { pessoa: Pessoa; cartoes: CartaoAtribuido[] }[];
  rejeitados: { id: number; final4: string }[];
  mes: number;
};

const MENSAGEM = {
  atribuido: 'Cartão atribuído.',
  falhaAtribuir: 'Falha ao atribuir cartão.',
  falhaRejeitar: 'Falha ao rejeitar cartão.',
  falhaTrocar: 'Falha ao trocar o dono do cartão.',
  falhaDesfazer: 'Falha ao desfazer a marcação do cartão.',
};

function Plastico({ final4, cor }: { final4: string; cor?: 'azul' | 'rosa' }) {
  return (
    <div className={`mm-plastic${cor ? ` mm-plastic--${cor}` : ''}`} aria-hidden="true">
      <span className="mm-plastic__chip" />
      <span className="mm-plastic__n">•••• {final4}</span>
    </div>
  );
}

// "26/11" a partir de "2026-11-26".
function diaMes(data: string): string {
  const [, mes, dia] = data.split('-');
  return `${dia}/${mes}`;
}

export function CartoesView({ pendentes, grupos, rejeitados, mes }: CartoesViewProps) {
  const [toast, mostrarToast] = useToast();
  const [emVoo, setEmVoo] = useState<string | null>(null);
  const [troca, setTroca] = useState<{ id: number; final4: string; para: Pessoa } | null>(null);
  const mesCurto = NOME_MES[mes].slice(0, 3).toLowerCase();
  const pessoas = grupos.map((g) => g.pessoa);

  // Executa a ação; sem sucesso, o cartão fica onde estava e aparece a
  // mensagem de CAR-09.
  async function executar(chave: string, acao: () => Promise<{ ok: boolean }>, ok: string | null, falha: string) {
    if (emVoo) return false;
    setEmVoo(chave);
    try {
      const resposta = await acao();
      if (!resposta.ok) {
        mostrarToast(falha);
        return false;
      }
      if (ok) mostrarToast(ok);
      // As ações já revalidam /cartoes: a resposta traz a tela atualizada.
      return true;
    } catch {
      mostrarToast(falha);
      return false;
    } finally {
      setEmVoo(null);
    }
  }

  async function confirmarTroca() {
    if (!troca) return;
    await executar(`trocar-${troca.id}`, () => trocarDonoCartao(troca.id), null, MENSAGEM.falhaTrocar);
    setTroca(null);
  }

  return (
    <>
      <div className="mm-ph">
        <div>
          <h1>Cartões</h1>
          <p>Diga de quem é cada cartão. Os gastos dele vão para a conta dessa pessoa.</p>
        </div>
      </div>

      {pendentes.length === 0 ? (
        <p className="mm-card mm-vazio">Nenhum cartão pendente de mapeamento.</p>
      ) : (
        pendentes.map((cartao) => (
          <section key={cartao.id} className="mm-card mm-pcard" aria-label={`Cartão final ${cartao.final4}`}>
            <Plastico final4={cartao.final4} />
            <div className="mm-pinfo">
              <b>
                {cartao.competencia
                  ? `Cartão novo na fatura de ${NOME_MES[cartao.competencia.mes].toLowerCase()}`
                  : 'Cartão novo'}
              </b>
              <p>
                {cartao.qtdLancamentos} lançamentos, {formatarValorEmReais(cartao.somaCentavos)}
                {cartao.primeiroUso && ` · primeiro uso em ${diaMes(cartao.primeiroUso)}`}
              </p>
            </div>
            <div className="mm-assign">
              {pessoas.map((p) => (
                <button
                  key={p.usuarioId}
                  type="button"
                  className={`mm-btn mm-btn--${p.cor}`}
                  disabled={emVoo !== null}
                  onClick={() =>
                    void executar(
                      `atribuir-${cartao.id}`,
                      () => mapearCartao(cartao.id, p.usuarioId),
                      MENSAGEM.atribuido,
                      MENSAGEM.falhaAtribuir
                    )
                  }
                >
                  É d{artigo(p.cor)} {p.nome}
                </button>
              ))}
              <button
                type="button"
                className="mm-btn mm-btn--g"
                disabled={emVoo !== null}
                onClick={() =>
                  void executar(`rejeitar-${cartao.id}`, () => rejeitarCartaoTerceiro(cartao.id), null, MENSAGEM.falhaRejeitar)
                }
              >
                Não é do casal
              </button>
            </div>
          </section>
        ))
      )}

      <div className="mm-owners">
        {grupos.map(({ pessoa, cartoes }) => {
          const soma = cartoes.reduce((s, c) => s + c.somaCentavos, 0);
          const outra = pessoas.find((p) => p.usuarioId !== pessoa.usuarioId);
          return (
            <section key={pessoa.usuarioId} className="mm-card mm-owner" aria-label={`Cartões d${artigo(pessoa.cor)} ${pessoa.nome}`}>
              <h2>
                <PersonMarker tipo="dono" cor={pessoa.cor} inicial={pessoa.inicial} nome={pessoa.nome} tamanho="sm" />
                Cartões d{artigo(pessoa.cor)} {pessoa.nome}
                <span className="mm-mut">
                  {cartoes.length} {cartoes.length === 1 ? 'cartão' : 'cartões'} · {formatarValorEmReais(soma)} em {mesCurto}
                </span>
              </h2>
              {cartoes.length === 0 ? (
                <p className="mm-owner__vazio">Nenhum cartão</p>
              ) : (
                <ul className="mm-owner__list">
                  {cartoes.map((c) => (
                    <li key={c.id} className="mm-owner__item" data-cartao={c.final4}>
                      <Plastico final4={c.final4} cor={pessoa.cor} />
                      <small>
                        {formatarValorEmReais(c.somaCentavos)} em {mesCurto}
                      </small>
                      {outra && (
                        <button
                          type="button"
                          className="mm-owner__trocar"
                          aria-label={`Trocar dono do cartão final ${c.final4}`}
                          disabled={emVoo !== null}
                          onClick={() => setTroca({ id: c.id, final4: c.final4, para: outra })}
                        >
                          Trocar dono
                        </button>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          );
        })}
      </div>

      {rejeitados.map((c) => (
        <div key={c.id} className="mm-card mm-rej" data-cartao={c.final4}>
          <span>•••• {c.final4} · marcado como &quot;não é do casal&quot;</span>
          <button
            type="button"
            className="mm-btn mm-btn--g mm-btn--sm"
            disabled={emVoo !== null}
            onClick={() => void executar(`desfazer-${c.id}`, () => desfazerRejeicaoCartao(c.id), null, MENSAGEM.falhaDesfazer)}
          >
            Desfazer
          </button>
        </div>
      ))}

      <ConfirmDialog
        aberto={troca !== null}
        titulo="Trocar dono do cartão"
        mensagem={
          troca
            ? `Todos os lançamentos do cartão final ${troca.final4}, inclusive de meses anteriores, passarão para ${troca.para.nome}.`
            : ''
        }
        confirmar="Trocar dono"
        emVoo={emVoo !== null}
        onConfirmar={() => void confirmarTroca()}
        onCancelar={() => setTroca(null)}
      />
      {toast}
    </>
  );
}
