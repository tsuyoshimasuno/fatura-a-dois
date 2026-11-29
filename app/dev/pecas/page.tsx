import { notFound } from 'next/navigation';
import { CategoryTag, PersonMarker } from '@/components/meio-a-meio/marcadores';
import { paginasDevLiberadas } from '@/lib/meio-a-meio/dev';
import type { Chave } from '@/lib/meio-a-meio/icones';

// AD-018: folha de peças (captures/pecas-claro.png, pecas-escuro.png) com os
// componentes de verdade do Meio a Meio, só para conferir a captura. Fora de
// produção e fora da Vercel; lá, not-found.

export const dynamic = 'force-dynamic';

const TAGS: { icone: Chave | null; nome: string | null }[] = [
  { icone: 'carrinho', nome: 'Mercado' },
  { icone: 'talheres', nome: 'Restaurantes' },
  { icone: 'casa', nome: 'Casa' },
  { icone: 'carro', nome: 'Transporte' },
  { icone: 'play', nome: 'Lazer' },
  { icone: 'coracao', nome: 'Saúde' },
  { icone: 'camiseta', nome: 'Roupas' },
  { icone: null, nome: null },
];

export default function PecasPage() {
  if (!paginasDevLiberadas()) notFound();

  return (
    <main className="mm-pecas">
      <section className="mm-card mm-pecas__folha" aria-label="Folha de peças">
        <div className="mm-pecas__linha">
          <PersonMarker tipo="dono" cor="azul" inicial="T" nome="Tsuyoshi" />
          <PersonMarker tipo="dono" cor="rosa" inicial="M" nome="Milena" />
          <PersonMarker tipo="dividido" />
          <PersonMarker tipo="sem-dono" />
          <span className="mm-pecas__legenda">Tsuyoshi · Milena · dividido · sem dono</span>
          <span className="mm-pecas__botoes">
            <button type="button" className="mm-btn mm-btn--k">
              Salvar
            </button>
            <button type="button" className="mm-btn mm-btn--azul">
              É do Tsuyoshi
            </button>
            <button type="button" className="mm-btn mm-btn--rosa">
              É da Milena
            </button>
            <button type="button" className="mm-btn mm-btn--g">
              Cancelar
            </button>
          </span>
        </div>
        <div className="mm-pecas__linha">
          {TAGS.map((t) => (
            <CategoryTag key={t.nome ?? 'sem'} icone={t.icone} nome={t.nome} />
          ))}
        </div>
      </section>
    </main>
  );
}
