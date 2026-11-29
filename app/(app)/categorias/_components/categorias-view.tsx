'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useMemo, useState, type FormEvent } from 'react';
import { MiniSplitBar } from '@/components/meio-a-meio/divisao';
import { IconPicker, useSugestaoIcone } from '@/components/meio-a-meio/icon-picker';
import { CategoryTile } from '@/components/meio-a-meio/marcadores';
import { useToast } from '@/components/meio-a-meio/toast';
import { ICONES, rotuloIcone, type Chave } from '@/lib/meio-a-meio/icones';
import { criarCategoria, editarCategoria } from '@/server/categorizacao/gerenciar-categorias';
import type { CategoriaComUso } from '@/server/categorizacao/listar-categorias-com-uso';

// Categorias Meio a Meio (captures/categorias-claro.png, categorias-escuro.png).

const MENSAGEM = {
  semNome: 'Digite o nome da categoria.',
  semIcone: 'Escolha um ícone para criar a categoria.',
  limite: 'Limite de 24 categorias atingido. Remova uma categoria para liberar um ícone.',
  nomeRepetido: (nome: string) => `Já existe uma categoria chamada ${nome}.`,
  criada: (nome: string, icone: Chave) => `Categoria ${nome} criada com o ícone de ${rotuloIcone(icone)}.`,
};
// Recusa do servidor por nome repetido (corrida entre a lista e a gravação).
const NOME_REPETIDO_SERVIDOR = 'Já existe uma categoria ativa com esse nome.';

type CategoriasViewProps = {
  categorias: CategoriaComUso[];
  mesCurto: string;
};

function usadosPor(categorias: CategoriaComUso[], exceto?: number): Map<Chave, string> {
  return new Map(categorias.filter((c) => c.id !== exceto).map((c) => [c.icone as Chave, c.nome]));
}

function nomeExiste(categorias: CategoriaComUso[], nome: string, exceto?: number): CategoriaComUso | undefined {
  const alvo = nome.trim().toLocaleLowerCase('pt-BR');
  return categorias.find((c) => c.id !== exceto && c.nome.toLocaleLowerCase('pt-BR') === alvo);
}

function textoUso(qtd: number, mesCurto: string): string {
  if (qtd === 0) return 'nenhum lançamento ainda';
  return `${qtd} ${qtd === 1 ? 'lançamento' : 'lançamentos'} em ${mesCurto}`;
}

export function CategoriasView({ categorias, mesCurto }: CategoriasViewProps) {
  const [toast, mostrarToast] = useToast();
  const [editando, setEditando] = useState<number | null>(null);

  return (
    <>
      <div className="mm-ph">
        <div>
          <h1>Categorias</h1>
          <p>Compartilhadas pelas duas contas</p>
        </div>
      </div>

      {categorias.length > 0 && (
        <ul className="mm-card mm-catlist" aria-label="Categorias">
          {categorias.map((c) =>
            editando === c.id ? (
              <EditarCategoria
                key={c.id}
                categoria={c}
                categorias={categorias}
                onFechar={() => setEditando(null)}
                onSalvo={() => {
                  setEditando(null);
                  mostrarToast(`Categoria ${c.nome} salva.`);
                }}
              />
            ) : (
              <li key={c.id} className="mm-crow" data-categoria={c.nome}>
                <CategoryTile icone={c.icone as Chave} tamanho="lg" />
                <div className="mm-crow__nome">
                  <b>{c.nome}</b>
                  {c.revisar && <span className="mm-revisar">Revise o ícone</span>}
                  <small>{textoUso(c.qtd, mesCurto)}</small>
                </div>
                <MiniSplitBar aCentavos={c.aCentavos} bCentavos={c.bCentavos} rotulo={`Parte de cada pessoa em ${c.nome}`} />
                <button
                  type="button"
                  className="mm-btn mm-btn--g mm-btn--sm"
                  aria-label={`Editar ${c.nome}`}
                  onClick={() => setEditando(c.id)}
                >
                  Editar
                </button>
              </li>
            )
          )}
        </ul>
      )}

      <NovaCategoria categorias={categorias} onCriada={mostrarToast} />
      {toast}
    </>
  );
}

function NovaCategoria({ categorias, onCriada }: { categorias: CategoriaComUso[]; onCriada: (m: string) => void }) {
  const router = useRouter();
  const usados = useMemo(() => usadosPor(categorias), [categorias]);
  const sugestao = useSugestaoIcone(usados, { sugerir: true });
  const [nome, setNome] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  const [emVoo, setEmVoo] = useState(false);
  const noLimite = categorias.length >= ICONES.length;

  async function criar(event: FormEvent) {
    event.preventDefault();
    if (noLimite || emVoo) return;
    const nomeTratado = nome.trim();
    if (!nomeTratado) return setErro(MENSAGEM.semNome);
    // CAT-12 antes de CAT-10: um nome repetido não ganha sugestão de ícone
    // (o ícone casado é da própria categoria), e o aviso certo é o do nome.
    const existente = nomeExiste(categorias, nomeTratado);
    if (existente) return setErro(MENSAGEM.nomeRepetido(existente.nome));
    if (!sugestao.icone) return setErro(MENSAGEM.semIcone);

    const icone = sugestao.icone;
    setEmVoo(true);
    setErro(null);
    try {
      const r = await criarCategoria(nomeTratado, icone);
      if (r.ok) {
        setNome('');
        sugestao.reiniciar();
        onCriada(MENSAGEM.criada(nomeTratado, icone));
        router.refresh();
      } else {
        setErro(r.message === NOME_REPETIDO_SERVIDOR ? MENSAGEM.nomeRepetido(nomeTratado) : (r.message ?? 'Falha ao criar categoria.'));
        router.refresh();
      }
    } catch {
      setErro('Falha inesperada ao criar categoria. Tente novamente.');
    } finally {
      setEmVoo(false);
    }
  }

  return (
    <form className="mm-card mm-newcat" onSubmit={criar} noValidate>
      <label className="mm-rotulo" htmlFor="nova-categoria-nome">
        Nova categoria · experimente digitar
      </label>
      <div className="mm-newcat__linha">
        <span className="mm-inp">
          <CategoryTile icone={sugestao.icone} />
          <input
            id="nova-categoria-nome"
            type="text"
            autoComplete="off"
            placeholder="Ex.: Pet, Farmácia, Viagem"
            value={nome}
            disabled={noLimite}
            onChange={(e) => {
              setNome(e.target.value);
              setErro(null);
              sugestao.aoMudarNome(e.target.value);
            }}
          />
        </span>
        <button type="submit" className="mm-btn mm-btn--k mm-btn--lg" disabled={noLimite || emVoo}>
          Criar
        </button>
      </div>
      <IconPicker
        icone={sugestao.icone}
        usados={usados}
        mensagem={noLimite ? MENSAGEM.limite : (erro ?? sugestao.mensagem)}
        erro={noLimite || erro !== null || sugestao.ocupado}
        onEscolher={(chave) => {
          setErro(null);
          sugestao.escolher(chave);
        }}
      />
    </form>
  );
}

function EditarCategoria({
  categoria,
  categorias,
  onFechar,
  onSalvo,
}: {
  categoria: CategoriaComUso;
  categorias: CategoriaComUso[];
  onFechar: () => void;
  onSalvo: () => void;
}) {
  const router = useRouter();
  const usados = useMemo(() => usadosPor(categorias, categoria.id), [categorias, categoria.id]);
  const sugestao = useSugestaoIcone(usados, { sugerir: false, inicial: categoria.icone as Chave });
  const [nome, setNome] = useState(categoria.nome);
  const [erro, setErro] = useState<string | null>(null);
  const [emVoo, setEmVoo] = useState(false);

  async function salvar(event: FormEvent) {
    event.preventDefault();
    const nomeTratado = nome.trim();
    if (!nomeTratado) return setErro(MENSAGEM.semNome);
    if (!sugestao.icone) return setErro('Escolha um ícone para a categoria.');
    const existente = nomeExiste(categorias, nomeTratado, categoria.id);
    if (existente) return setErro(MENSAGEM.nomeRepetido(existente.nome));
    setEmVoo(true);
    setErro(null);
    try {
      const r = await editarCategoria(categoria.id, nomeTratado, sugestao.icone);
      if (r.ok) {
        onSalvo();
        router.refresh();
      } else {
        setErro(r.message === NOME_REPETIDO_SERVIDOR ? MENSAGEM.nomeRepetido(nomeTratado) : (r.message ?? 'Falha ao editar categoria.'));
      }
    } catch {
      setErro('Falha inesperada ao editar categoria. Tente novamente.');
    } finally {
      setEmVoo(false);
    }
  }

  return (
    <li className="mm-crow mm-crow--edit" data-categoria={categoria.nome}>
      <form className="mm-newcat" onSubmit={salvar} noValidate aria-label={`Editar ${categoria.nome}`}>
        <div className="mm-newcat__linha">
          <span className="mm-inp">
            <CategoryTile icone={sugestao.icone} />
            <input
              aria-label="Nome da categoria"
              type="text"
              autoComplete="off"
              value={nome}
              onChange={(e) => {
                setNome(e.target.value);
                setErro(null);
              }}
            />
          </span>
          <button type="submit" className="mm-btn mm-btn--k" disabled={emVoo}>
            Salvar
          </button>
          <button type="button" className="mm-btn mm-btn--g" onClick={onFechar} disabled={emVoo}>
            Cancelar
          </button>
        </div>
        <IconPicker
          icone={sugestao.icone}
          usados={usados}
          mensagem={erro ?? sugestao.mensagem}
          erro={erro !== null}
          onEscolher={(chave) => {
            setErro(null);
            sugestao.escolher(chave);
          }}
        />
        <Link href={`/categorias/${categoria.id}/remover`} className="mm-link">
          Remover categoria
        </Link>
      </form>
    </li>
  );
}
