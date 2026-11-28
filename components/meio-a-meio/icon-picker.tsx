'use client';

import { useState } from 'react';
import { ICONES, mensagemSugestao, rotuloIcone, sugerirIcone, type Chave } from '@/lib/meio-a-meio/icones';
import { IconeCategoria } from './marcadores';

// Seletor de ícone de categoria (captures/categorias-claro.png): grade dos 24
// ícones, os já usados por outra categoria desabilitados, e a sugestão pelo
// nome a cada tecla (CAT-03 a CAT-08).

const MENSAGEM_SEM_NOME = 'Digite o nome para ver a sugestão de ícone.';

type OpcoesSugestao = {
  // Criação sugere pelo nome; a edição só mostra o ícone atual.
  sugerir: boolean;
  inicial?: Chave | null;
};

// Estado do ícone escolhido e da mensagem. `aoMudarNome` vai no onChange do
// campo de nome: sugere a cada tecla (CAT-03 a CAT-06) até alguém escolher um
// ícone na grade, e volta a sugerir quando o nome é apagado (CAT-07).
export function useSugestaoIcone(usados: ReadonlyMap<Chave, string>, { sugerir, inicial = null }: OpcoesSugestao) {
  const [icone, setIcone] = useState<Chave | null>(inicial);
  const [manual, setManual] = useState(false);
  const [mensagem, setMensagem] = useState(sugerir ? MENSAGEM_SEM_NOME : '');
  // O ícone casado já é de outra categoria e nenhum livre casa (CAT-05).
  const [ocupado, setOcupado] = useState(false);

  function aoMudarNome(nome: string) {
    if (!sugerir) return;
    if (!nome.trim()) {
      setIcone(null);
      setManual(false);
      setOcupado(false);
      setMensagem(MENSAGEM_SEM_NOME);
      return;
    }
    if (manual) return;
    const sugestao = sugerirIcone(nome, usados);
    setIcone(sugestao.tipo === 'sugerido' || sugestao.tipo === 'alternativa' ? sugestao.icone : null);
    setMensagem(mensagemSugestao(sugestao));
    setOcupado(sugestao.tipo === 'ocupado');
  }

  function escolher(chave: Chave) {
    setIcone(chave);
    setManual(true);
    setOcupado(false);
    setMensagem(`Ícone escolhido: ${rotuloIcone(chave)}`);
  }

  function reiniciar() {
    setIcone(inicial);
    setManual(false);
    setOcupado(false);
    setMensagem(sugerir ? MENSAGEM_SEM_NOME : '');
  }

  return { icone, mensagem, ocupado, aoMudarNome, escolher, reiniciar };
}

type IconPickerProps = {
  icone: Chave | null;
  // Ícone -> nome da categoria ativa que o usa (sem a própria categoria, na edição).
  usados: ReadonlyMap<Chave, string>;
  // Mensagem da sugestão, ou um erro do formulário quando `erro`.
  mensagem: string;
  erro?: boolean;
  onEscolher: (chave: Chave) => void;
};

// Como na captura, o nome do ícone sugerido ou escolhido vai em negrito.
function MensagemSugestao({ texto }: { texto: string }) {
  const corte = texto.lastIndexOf(': ');
  if (corte < 0) return <>{texto}</>;
  return (
    <>
      {texto.slice(0, corte + 2)}
      <b>{texto.slice(corte + 2)}</b>
    </>
  );
}

export function IconPicker({ icone, usados, mensagem, erro = false, onEscolher }: IconPickerProps) {
  return (
    <div className="mm-picker">
      <span className={erro ? 'mm-sug mm-sug--erro' : 'mm-sug'} aria-live="polite">
        {erro ? mensagem : <MensagemSugestao texto={mensagem} />}
      </span>
      <span className="mm-rotulo">Ícone (obrigatório, um por categoria)</span>
      <div className="mm-icons" role="radiogroup" aria-label="Ícone da categoria">
        {ICONES.map(({ chave, rotulo }) => {
          const usadoPor = usados.get(chave);
          // CAT-08: ícone de outra categoria fica desabilitado, com "Usado por [categoria]".
          const nome = usadoPor ? `Usado por ${usadoPor}` : rotulo;
          return (
            <button
              key={chave}
              type="button"
              role="radio"
              aria-checked={icone === chave}
              aria-label={nome}
              title={nome}
              disabled={Boolean(usadoPor)}
              data-icone={chave}
              onClick={() => onEscolher(chave)}
            >
              <IconeCategoria chave={chave} />
            </button>
          );
        })}
      </div>
      <span className="mm-dica">
        Você pode trocar a sugestão clicando em outro ícone. Ícones já usados por outra categoria ficam apagados.
      </span>
    </div>
  );
}
