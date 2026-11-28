import type { ReactNode } from 'react';
import type { Chave } from '@/lib/meio-a-meio/icones';

// Peças básicas do Meio a Meio (captures/pecas-claro.png e pecas-escuro.png):
// marcador de pessoa, marca e etiqueta de categoria com ícone. Cores sempre
// pelos tokens de app/globals.css, nos dois temas.

export type CorPessoa = 'azul' | 'rosa';

type Tamanho = 'md' | 'sm';

type PersonMarkerProps = { tamanho?: Tamanho } & (
  | { tipo: 'dono'; cor: CorPessoa; inicial: string; nome: string }
  | { tipo: 'dividido' }
  | { tipo: 'sem-dono' }
);

// PES-02 (círculo cheio com a inicial na cor da pessoa), PES-03 (metade azul,
// metade rosa) e PES-04 (tracejado com "?").
export function PersonMarker(props: PersonMarkerProps) {
  const tamanho = props.tamanho === 'sm' ? ' mm-who--sm' : '';
  if (props.tipo === 'dono') {
    return (
      <span
        role="img"
        aria-label={props.nome}
        data-marcador={props.cor}
        className={`mm-who mm-who--${props.cor}${tamanho}`}
      >
        <span aria-hidden="true">{props.inicial}</span>
      </span>
    );
  }
  if (props.tipo === 'dividido') {
    return (
      <span
        role="img"
        aria-label="Dividido"
        data-marcador="dividido"
        className={`mm-who mm-who--dividido${tamanho}`}
      />
    );
  }
  return (
    <span
      role="img"
      aria-label="Sem dono"
      data-marcador="sem-dono"
      className={`mm-who mm-who--sem-dono${tamanho}`}
    >
      <span aria-hidden="true">?</span>
    </span>
  );
}

// Ponto pequeno de pessoa, para filtros, legendas e títulos.
export function PersonDot({ tipo }: { tipo: CorPessoa | 'dividido' | 'sem-dono' }) {
  return <span aria-hidden="true" className={`mm-dot mm-dot--${tipo}`} />;
}

// PES-05: pílula metade azul, metade rosa, ao lado de "Fatura a Dois".
export function BrandMark() {
  return (
    <span className="mm-brand">
      <span className="mm-logo" aria-hidden="true" data-marca="">
        <i />
        <i />
      </span>
      Fatura a Dois
    </span>
  );
}

// Desenhos dos 24 ícones da biblioteca (CAT-02), copiados dos símbolos da
// captura `meio-a-meio.html`, na mesma ordem de `ICONES`.
const DESENHOS: Record<Chave, ReactNode> = {
  carrinho: (
    <>
      <path d="M6 6h15l-1.5 9h-12z" />
      <path d="M6 6 5 3H2" />
      <circle cx="9" cy="20" r="1.2" />
      <circle cx="18" cy="20" r="1.2" />
    </>
  ),
  talheres: (
    <>
      <path d="M5 3v5a2 2 0 0 0 4 0V3" />
      <path d="M7 10v11" />
      <path d="M17 21V3c-2 0-3.5 2.5-3.5 6s1.5 4 3.5 4" />
    </>
  ),
  cafe: (
    <>
      <path d="M4 9h13v4a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z" />
      <path d="M17 10h1.5a2.5 2.5 0 0 1 0 5H17" />
      <path d="M8 3v3M12 3v3" />
    </>
  ),
  casa: (
    <>
      <path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z" />
      <path d="M9 21v-6h6v6" />
    </>
  ),
  carro: (
    <>
      <path d="M5 11l2-5h10l2 5" />
      <rect x="3" y="11" width="18" height="6" rx="2" />
      <circle cx="7.5" cy="17" r="1.5" />
      <circle cx="16.5" cy="17" r="1.5" />
    </>
  ),
  combustivel: (
    <>
      <path d="M4 21V5a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v16" />
      <path d="M3 21h12" />
      <path d="M14 9h2a2 2 0 0 1 2 2v5a1.5 1.5 0 0 0 3 0V8l-3-3" />
      <path d="M7 8h4" />
    </>
  ),
  coracao: <path d="M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.5-7 10-7 10z" />,
  remedio: (
    <>
      <path d="M10.5 3.5a5 5 0 0 1 7 7l-7 7a5 5 0 0 1-7-7z" />
      <path d="M7 7l7 7" />
    </>
  ),
  play: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M10 8.5l5 3.5-5 3.5z" />
    </>
  ),
  musica: (
    <>
      <path d="M9 18V5l12-2v13" />
      <circle cx="6" cy="18" r="3" />
      <circle cx="18" cy="16" r="3" />
    </>
  ),
  camiseta: <path d="M8 3 3 6l2 4 3-1v12h8V9l3 1 2-4-5-3c0 2-1.8 3-4 3s-4-1-4-3z" />,
  sacola: (
    <>
      <path d="M5 7h14l-1 14H6z" />
      <path d="M9 7a3 3 0 0 1 6 0" />
    </>
  ),
  presente: (
    <>
      <rect x="3" y="8" width="18" height="4" rx="1" />
      <path d="M5 12v9h14v-9M12 8v13" />
      <path d="M12 8C10 4 7 4 7 6s3 2 5 2zM12 8c2-4 5-4 5-2s-3 2-5 2z" />
    </>
  ),
  aviao: (
    <>
      <path d="M22 2 11 13" />
      <path d="M22 2 15 22l-4-9-9-4z" />
    </>
  ),
  livro: (
    <>
      <path d="M3 5h6a3 3 0 0 1 3 3v12a2 2 0 0 0-2-2H3z" />
      <path d="M21 5h-6a3 3 0 0 0-3 3v12a2 2 0 0 1 2-2h7z" />
    </>
  ),
  celular: (
    <>
      <rect x="7" y="2" width="10" height="20" rx="2" />
      <path d="M11 18h2" />
    </>
  ),
  wifi: (
    <>
      <path d="M2 9a15 15 0 0 1 20 0" />
      <path d="M5 12.5a10 10 0 0 1 14 0" />
      <path d="M8.5 16a5 5 0 0 1 7 0" />
      <circle cx="12" cy="19.5" r="1" />
    </>
  ),
  raio: <path d="M13 2 4 14h7l-1 8 9-12h-7z" />,
  haltere: <path d="M6 7v10M18 7v10M3 10v4M21 10v4M6 12h12" />,
  pata: (
    <>
      <circle cx="8" cy="6.5" r="1.6" />
      <circle cx="16" cy="6.5" r="1.6" />
      <circle cx="4.8" cy="11.5" r="1.6" />
      <circle cx="19.2" cy="11.5" r="1.6" />
      <path d="M12 12c-3 0-5 3-5 5.5S9 21 12 21s5-1 5-3.5S15 12 12 12z" />
    </>
  ),
  tesoura: (
    <>
      <circle cx="6" cy="6" r="3" />
      <circle cx="6" cy="18" r="3" />
      <path d="M8.1 8.1 20 20M8.1 15.9 20 4" />
    </>
  ),
  chave: (
    <path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.5 2.5-2.4-.6-.6-2.4z" />
  ),
  'guarda-chuva': (
    <>
      <path d="M3 12a9 9 0 0 1 18 0z" />
      <path d="M12 12v7a2 2 0 0 0 4 0" />
    </>
  ),
  etiqueta: (
    <>
      <path d="M3 12V3h9l9 9-9 9z" />
      <circle cx="7.5" cy="7.5" r="1.2" />
    </>
  ),
};

// O rótulo acessível fica no elemento pai, nunca no SVG.
export function IconeCategoria({ chave }: { chave: Chave }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {DESENHOS[chave]}
    </svg>
  );
}

// Quadrado neutro com o ícone da categoria, ou tracejado com "?" quando o
// lançamento não tem categoria (LAN-11).
export function CategoryTile({ icone, tamanho = 'md' }: { icone: Chave | null; tamanho?: 'md' | 'lg' }) {
  const lg = tamanho === 'lg' ? ' mm-ic--lg' : '';
  if (!icone) {
    return (
      <span className={`mm-ic mm-ic--vazio${lg}`} aria-hidden="true" data-icone="">
        ?
      </span>
    );
  }
  return (
    <span className={`mm-ic${lg}`} aria-hidden="true" data-icone={icone}>
      <IconeCategoria chave={icone} />
    </span>
  );
}

// Etiqueta de categoria: ícone mais o nome; sem categoria, "Sem categoria"
// com o quadrado tracejado (LAN-11).
export function CategoryTag({ icone, nome }: { icone: Chave | null; nome: string | null }) {
  return (
    <span className="mm-cat">
      <CategoryTile icone={nome ? icone : null} />
      {nome ?? 'Sem categoria'}
    </span>
  );
}
