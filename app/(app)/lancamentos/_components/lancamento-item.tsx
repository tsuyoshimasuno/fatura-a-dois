'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { SplitEditor } from '@/components/meio-a-meio/divisao';
import { CategoryTag, CategoryTile, PersonMarker } from '@/components/meio-a-meio/marcadores';
import { ICONES, type Chave } from '@/lib/meio-a-meio/icones';
import { formatarValorEmReais } from '@/lib/moeda';
import { corrigirCategoriaLancamento } from '@/server/categorizacao/corrigir-categoria';
import type { LancamentoParaCorrecao } from '@/server/categorizacao/corrigir-categoria';
import { criarCategoriaComIconeSugerido } from '@/server/categorizacao/gerenciar-categorias';
import type { Pessoa } from '@/server/perfil/perfil';
import { dividirLancamento, removerDivisao } from '@/server/visualizacao/dividir-lancamento';

type Categoria = { id: number; nome: string };

type LancamentoItemProps = {
  item: LancamentoParaCorrecao;
  // Dono do cartão; ausente quando o cartão ainda não tem dono.
  dono: Pessoa | undefined;
  pessoas: Pessoa[];
  categorias: Categoria[];
  aberto: boolean;
  onAbrir: (abrir: boolean) => void;
};

function iconeValido(icone: string | null): Chave | null {
  return icone && ICONES.some((i) => i.chave === icone) ? (icone as Chave) : null;
}

// Uma linha da lista: marcador do dono (PES-02), dividido (PES-03) ou sem
// dono com hachura (PES-04), categoria com ícone (LAN-11), parcela "n/N"
// (LAN-10) e o editor de divisão na própria linha (LAN-05 a LAN-08). Estorno
// (valor negativo) não oferece divisão (EDGE-04).
export function LancamentoItem({ item, dono, pessoas, categorias, aberto, onAbrir }: LancamentoItemProps) {
  const router = useRouter();
  const [corrigindo, setCorrigindo] = useState(false);

  const azul = pessoas.find((p) => p.cor === 'azul');
  const rosa = pessoas.find((p) => p.cor === 'rosa');
  const outro = dono ? pessoas.find((p) => p.usuarioId !== dono.usuarioId) : undefined;
  const dividido = item.divisaoParaId !== null && item.divisaoValorCentavos !== null;
  const podeDividir = Boolean(dono && outro && azul && rosa && item.valorCentavos > 0);
  const parcela =
    item.parcelaNumero !== null && item.parcelaTotal !== null && item.parcelaTotal > 1
      ? `${item.parcelaNumero}/${item.parcelaTotal}`
      : null;
  const categoriaNome = item.categoriaRemovida ? 'Categoria removida' : item.categoriaNome;
  const icone = item.categoriaRemovida ? null : iconeValido(item.categoriaIcone);

  const marcador = !dono ? (
    <PersonMarker tipo="sem-dono" />
  ) : dividido ? (
    <PersonMarker tipo="dividido" />
  ) : (
    <PersonMarker tipo="dono" cor={dono.cor} inicial={dono.inicial} nome={dono.nome} />
  );

  async function salvar(valorParaOutro: number) {
    const resposta = await dividirLancamento(item.id, outro!.usuarioId, valorParaOutro, item.divisaoValorCentavos);
    if (resposta.ok) {
      onAbrir(false);
      router.refresh();
    }
    return resposta;
  }

  async function remover() {
    const resposta = await removerDivisao(item.id, item.divisaoValorCentavos as number);
    if (resposta.ok) {
      onAbrir(false);
      router.refresh();
    }
    return resposta;
  }

  const classe = ['mm-row', aberto ? 'mm-row--edit' : '', !dono ? 'mm-hatch' : ''].filter(Boolean).join(' ');

  return (
    <li className={classe} data-lancamento={item.estabelecimento}>
      {marcador}
      <div className="mm-row__t">
        {podeDividir ? (
          <button
            type="button"
            className="mm-row__nome"
            aria-expanded={aberto}
            aria-label={`${aberto ? 'Fechar divisão de' : 'Dividir'} ${item.estabelecimento}`}
            onClick={() => onAbrir(!aberto)}
          >
            {item.estabelecimento}
          </button>
        ) : (
          <b className="mm-row__nome">{item.estabelecimento}</b>
        )}
        <div className="mm-row__meta">
          <button
            type="button"
            className="mm-cat-btn"
            aria-expanded={corrigindo}
            aria-label={`Categoria: ${categoriaNome ?? 'Sem categoria'}. Corrigir categoria de ${item.estabelecimento}`}
            onClick={() => setCorrigindo((v) => !v)}
          >
            <CategoryTag icone={icone} nome={categoriaNome} />
          </button>
          {!dono && <span className="mm-mut">cartão final {item.cartaoFinal} ainda sem dono</span>}
          {parcela && <span className="mm-inst">{parcela}</span>}
        </div>
      </div>
      <span className="mm-row__dir">
        {!dono && (
          <Link href="/cartoes" className="mm-link">
            Mapear cartão
          </Link>
        )}
        <span className={`mm-num${dono ? '' : ' mm-mut'}`}>{formatarValorEmReais(item.valorCentavos)}</span>
      </span>

      {aberto && podeDividir && (
        <div className="mm-row__extra">
          <SplitEditor
            totalCentavos={item.valorCentavos}
            azul={azul!}
            rosa={rosa!}
            donoCor={dono!.cor}
            valorDivididoCentavos={dividido ? item.divisaoValorCentavos : null}
            onSalvar={salvar}
            onRemover={remover}
            onFechar={() => onAbrir(false)}
          />
        </div>
      )}
      {corrigindo && (
        <div className="mm-row__extra">
          <CorrigirCategoria
            item={item}
            categorias={categorias}
            onFeito={() => {
              setCorrigindo(false);
              router.refresh();
            }}
          />
        </div>
      )}
    </li>
  );
}

// Correção da categoria do lançamento, com criação rápida de categoria
// (comportamento de hoje, agora aberto pela etiqueta da categoria).
function CorrigirCategoria({
  item,
  categorias,
  onFeito,
}: {
  item: LancamentoParaCorrecao;
  categorias: Categoria[];
  onFeito: () => void;
}) {
  const [categoriaId, setCategoriaId] = useState(
    !item.categoriaRemovida && item.categoriaId !== null ? String(item.categoriaId) : ''
  );
  const [extra, setExtra] = useState<Categoria | null>(null);
  const [criando, setCriando] = useState(false);
  const [emVoo, setEmVoo] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const opcoes = extra && !categorias.some((c) => c.id === extra.id) ? [...categorias, extra] : categorias;

  async function corrigir(event: FormEvent) {
    event.preventDefault();
    if (!categoriaId) {
      setErro('Selecione uma categoria.');
      return;
    }
    setEmVoo(true);
    setErro(null);
    try {
      const r = await corrigirCategoriaLancamento(item.id, Number(categoriaId));
      if (r.ok) onFeito();
      else setErro(r.message ?? 'Falha ao corrigir categoria.');
    } catch {
      setErro('Falha inesperada ao corrigir categoria. Tente novamente.');
    } finally {
      setEmVoo(false);
    }
  }

  async function criar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const nome = String(new FormData(form).get('nome') ?? '');
    setEmVoo(true);
    setErro(null);
    try {
      const r = await criarCategoriaComIconeSugerido(nome);
      if (r.ok && r.categoria) {
        setExtra({ id: r.categoria.id, nome: r.categoria.nome });
        setCategoriaId(String(r.categoria.id));
        setCriando(false);
      } else {
        setErro(r.message ?? 'Falha ao criar categoria.');
      }
    } catch {
      setErro('Falha inesperada ao criar categoria. Tente novamente.');
    } finally {
      setEmVoo(false);
    }
  }

  return (
    <>
      <form className="mm-corrige" onSubmit={corrigir}>
        <CategoryTile icone={null} />
        <label className="sr-only" htmlFor={`categoria-${item.id}`}>
          Categoria de {item.estabelecimento}
        </label>
        <select
          id={`categoria-${item.id}`}
          value={categoriaId}
          onChange={(e) => setCategoriaId(e.target.value)}
          disabled={emVoo}
        >
          <option value="" disabled>
            Selecione a categoria
          </option>
          {opcoes.map((c) => (
            <option key={c.id} value={c.id}>
              {c.nome}
            </option>
          ))}
        </select>
        <button type="submit" className="mm-btn mm-btn--k mm-btn--sm" disabled={emVoo}>
          Corrigir
        </button>
        {!criando && (
          <button type="button" className="mm-btn mm-btn--g mm-btn--sm" onClick={() => setCriando(true)}>
            + Nova categoria
          </button>
        )}
      </form>
      {criando && (
        <form className="mm-corrige" onSubmit={criar}>
          <label className="mm-inp mm-inp--sm" style={{ width: '14rem' }}>
            <span className="sr-only">Nome da nova categoria</span>
            <input name="nome" type="text" placeholder="Nome da categoria" required disabled={emVoo} />
          </label>
          <button type="submit" className="mm-btn mm-btn--k mm-btn--sm" disabled={emVoo}>
            Criar
          </button>
          <button type="button" className="mm-btn mm-btn--g mm-btn--sm" onClick={() => setCriando(false)}>
            Cancelar
          </button>
        </form>
      )}
      {erro && (
        <p className="mm-erro" role="alert">
          {erro}
        </p>
      )}
    </>
  );
}
