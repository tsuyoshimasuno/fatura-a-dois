'use client';

import { useState, type CSSProperties } from 'react';
import { aplicarPreset, percentuais, validarValorDivisao, type Preset } from '@/lib/meio-a-meio/divisao';
import { formatarValorEmReais } from '@/lib/moeda';
import type { CorPessoa } from './marcadores';

// Barra de divisão e editor de divisão do Meio a Meio
// (captures/inicio-claro.png, inicio-celular.png, lancamentos-claro.png).

export type PessoaDivisao = { nome: string; cor: CorPessoa };

// Parte exata de cada pessoa na largura (INI-02); com total zero, as duas
// metades ficam em 0% (EDGE-01).
function larguras(aCentavos: number, bCentavos: number): { a: string; b: string } {
  const total = aCentavos + bCentavos;
  if (total <= 0) return { a: '0%', b: '0%' };
  const a = (aCentavos * 100) / total;
  return { a: `${a}%`, b: `${100 - a}%` };
}

// Metade de 0%: sem preenchimento, para não sobrar uma faixa da cor.
function semEspaco(centavos: number): { padding?: number } {
  return centavos > 0 ? {} : { padding: 0 };
}

type SplitBarProps = {
  azul: PessoaDivisao;
  rosa: PessoaDivisao;
  aCentavos: number;
  bCentavos: number;
  orientacao?: 'horizontal' | 'vertical';
};

// Metade da barra grande: com gasto, cresce na proporção exata da parte
// (INI-02); sem gasto, fica sem cor (0%) mas ainda mostra nome, 0% e
// R$ 0,00, no tamanho do próprio texto (EDGE-01).
function metade(centavos: number): { className: string; style: CSSProperties } {
  return centavos > 0
    ? { className: '', style: { flexGrow: centavos, flexBasis: 0 } }
    : { className: ' mm-metade--vazia', style: {} };
}

// Barra grande do Início: cada metade do tamanho da parte da pessoa, com
// valor e percentual inteiro (INI-01, INI-02). No celular fica vertical
// (INI-06).
export function SplitBar({ azul, rosa, aCentavos, bCentavos, orientacao = 'horizontal' }: SplitBarProps) {
  const pct = percentuais(aCentavos, bCentavos);
  const ma = metade(aCentavos);
  const mb = metade(bCentavos);

  if (orientacao === 'vertical') {
    return (
      <div className="mm-vsplit" data-divisao="vertical">
        <div className={`mm-vsplit__a${ma.className}`} style={ma.style} data-pessoa="azul">
          <span className="mm-vsplit__v">{formatarValorEmReais(aCentavos)}</span>
          <span className="mm-vsplit__n">
            {azul.nome} · {pct.a}%
          </span>
        </div>
        <div className={`mm-vsplit__b${mb.className}`} style={mb.style} data-pessoa="rosa">
          <span className="mm-vsplit__v">{formatarValorEmReais(bCentavos)}</span>
          <span className="mm-vsplit__n">
            {rosa.nome} · {pct.b}%
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="mm-split" data-divisao="horizontal">
      <div className={`mm-split__a${ma.className}`} style={ma.style} data-pessoa="azul">
        <div className="mm-split__w">
          {azul.nome} <span className="mm-split__pct">{pct.a}%</span>
        </div>
        <div className="mm-split__val">{formatarValorEmReais(aCentavos)}</div>
      </div>
      <div className={`mm-split__b${mb.className}`} style={mb.style} data-pessoa="rosa">
        <div className="mm-split__w">
          <span className="mm-split__pct">{pct.b}%</span> {rosa.nome}
        </div>
        <div className="mm-split__val">{formatarValorEmReais(bCentavos)}</div>
      </div>
    </div>
  );
}

// Barrinha de 12px com a parte de cada pessoa (resumo de Lançamentos,
// linhas de Categorias).
export function MiniSplitBar({ aCentavos, bCentavos, rotulo }: { aCentavos: number; bCentavos: number; rotulo?: string }) {
  const largura = larguras(aCentavos, bCentavos);
  return (
    <div className="mm-mini" role={rotulo ? 'img' : undefined} aria-label={rotulo} aria-hidden={rotulo ? undefined : true}>
      <span className="mm-mini__a" style={{ width: largura.a }} />
      <span className="mm-mini__b" style={{ width: largura.b }} />
    </div>
  );
}

// Centavos digitados no campo ("27,95", "27.95", "1.249,90"); NaN se não for número.
function lerCentavos(texto: string): number {
  const limpo = texto.trim().replace(/^R\$\s*/, '');
  const normalizado = limpo.includes(',') ? limpo.replace(/\./g, '').replace(',', '.') : limpo;
  if (!/^-?\d+(\.\d{0,2})?$/.test(normalizado)) return Number.NaN;
  return Math.round(Number(normalizado) * 100);
}

function textoCentavos(centavos: number): string {
  return (centavos / 100).toFixed(2).replace('.', ',');
}

type Resultado = { ok: boolean; message?: string };

type SplitEditorProps = {
  totalCentavos: number;
  azul: PessoaDivisao;
  rosa: PessoaDivisao;
  // Dono do cartão: fica com o resto. O valor exato é o que vai para a outra pessoa.
  donoCor: CorPessoa;
  // Valor já dividido com a outra pessoa, ou null quando ainda não dividido.
  valorDivididoCentavos: number | null;
  // Rótulo do campo de valor exato; por padrão "Valor de [outra pessoa]".
  rotuloValor?: string;
  onSalvar: (valorParaOutroCentavos: number) => Promise<Resultado>;
  onRemover: () => Promise<Resultado>;
  // Fecha o editor sem mudar nada (LAN-12, "Tudo [dono]" sem divisão salva).
  onFechar?: () => void;
};

const PRESETS: { preset: Preset; rotulo: (azul: string, rosa: string) => string }[] = [
  { preset: '50/50', rotulo: () => '50/50' },
  { preset: '60/40', rotulo: () => '60/40' },
  { preset: 'tudo-a', rotulo: (azul) => `Tudo ${azul}` },
  { preset: 'tudo-b', rotulo: (_azul, rosa) => `Tudo ${rosa}` },
];

// Editor de divisão (LAN-05 a LAN-08, PAR-04, PAR-09): barra, atalhos, campo
// de valor exato (AD-001), "Remover divisão" e "Salvar divisão". O editor só
// mostra e valida; quem o usa chama a ação do servidor em onSalvar/onRemover
// e fecha o editor quando ela der certo.
export function SplitEditor({
  totalCentavos,
  azul,
  rosa,
  donoCor,
  valorDivididoCentavos,
  rotuloValor,
  onSalvar,
  onRemover,
  onFechar,
}: SplitEditorProps) {
  const outro = donoCor === 'azul' ? rosa : azul;
  // Partes da pessoa azul e da rosa a partir do valor que vai para a outra pessoa.
  const partes = (paraOutro: number) => {
    const doDono = totalCentavos - paraOutro;
    return donoCor === 'azul' ? { a: doDono, b: paraOutro } : { a: paraOutro, b: doDono };
  };
  const paraOutroDoPreset = (preset: Preset) => {
    const a = aplicarPreset(totalCentavos, preset);
    return donoCor === 'azul' ? totalCentavos - a : a;
  };

  const [campo, setCampo] = useState(() =>
    textoCentavos(valorDivididoCentavos ?? paraOutroDoPreset('50/50')),
  );
  const [erro, setErro] = useState<string | null>(null);
  const [emVoo, setEmVoo] = useState(false);
  // LAN-12: o último atalho escolhido foi "Tudo [dono do cartão]" e o campo
  // não foi mexido depois.
  const presetDoDono: Preset = donoCor === 'azul' ? 'tudo-a' : 'tudo-b';
  const [tudoDono, setTudoDono] = useState(false);

  const digitado = lerCentavos(campo);
  const paraOutroNaBarra = Number.isNaN(digitado) ? 0 : Math.min(Math.max(digitado, 0), totalCentavos);
  const { a, b } = partes(paraOutroNaBarra);
  const largura = larguras(a, b);

  function escolherPreset(preset: Preset) {
    setCampo(textoCentavos(paraOutroDoPreset(preset)));
    setTudoDono(preset === presetDoDono);
    setErro(null);
  }

  async function executar(acao: () => Promise<Resultado>) {
    setEmVoo(true);
    setErro(null);
    try {
      const resultado = await acao();
      if (!resultado.ok) setErro(resultado.message ?? 'Não foi possível salvar a divisão.');
    } catch {
      setErro('Não foi possível salvar a divisão.');
    } finally {
      setEmVoo(false);
    }
  }

  function salvar() {
    // LAN-12: salvar "Tudo [dono]" desfaz a divisão; sem divisão salva, nada muda.
    if (tudoDono) {
      if (valorDivididoCentavos !== null) void executar(onRemover);
      else onFechar?.();
      return;
    }
    const valor = lerCentavos(campo);
    const mensagem = validarValorDivisao(Number.isNaN(valor) ? 0 : valor, totalCentavos);
    if (mensagem) {
      setErro(mensagem);
      return;
    }
    void executar(() => onSalvar(valor));
  }

  return (
    <div className="mm-divbox">
      <div className="mm-divbar" data-divisao="editor">
        <span className="mm-divbar__a" style={{ width: largura.a, ...semEspaco(a) }}>
          {azul.nome} · {formatarValorEmReais(a)}
        </span>
        <span className="mm-divbar__b" style={{ width: largura.b, ...semEspaco(b) }}>
          {rosa.nome} · {formatarValorEmReais(b)}
        </span>
      </div>
      <label className="mm-divvalor">
        {rotuloValor ?? `Valor de ${outro.nome}`}
        <span className="mm-inp mm-inp--sm">
          R$
          <input
            type="text"
            inputMode="decimal"
            autoComplete="off"
            value={campo}
            onChange={(e) => {
              setCampo(e.target.value);
              setTudoDono(false);
              setErro(null);
            }}
          />
        </span>
      </label>
      <div className="mm-acts">
        <div className="mm-presets">
          {PRESETS.map(({ preset, rotulo }) => (
            <button
              key={preset}
              type="button"
              className="mm-btn mm-btn--g mm-btn--sm"
              onClick={() => escolherPreset(preset)}
              disabled={emVoo}
            >
              {rotulo(azul.nome, rosa.nome)}
            </button>
          ))}
        </div>
        <button
          type="button"
          className="mm-btn mm-btn--g mm-btn--sm"
          onClick={() => void executar(onRemover)}
          disabled={emVoo || valorDivididoCentavos === null}
        >
          Remover divisão
        </button>
        <button type="button" className="mm-btn mm-btn--k mm-btn--sm" onClick={salvar} disabled={emVoo}>
          Salvar divisão
        </button>
      </div>
      {erro && (
        <p className="mm-erro" role="alert">
          {erro}
        </p>
      )}
    </div>
  );
}
