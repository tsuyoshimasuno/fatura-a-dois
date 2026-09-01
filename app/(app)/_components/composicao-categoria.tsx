import { indiceCorCategoria } from '@/lib/categoria-cor';
import type { CategoriaResumo } from '@/server/visualizacao/resumo-gastos';

type ComposicaoCategoriaProps = {
  // Já agregada entre as duas pessoas por `categoriaId` (ver
  // app/(app)/page.tsx) -- este componente não soma nada, só desenha o que
  // recebe. Nenhuma query nova (Boundaries da spec-9-1-tokens-chrome-e-
  // dashboard.md): o campo `categorias` já vem de `obterResumoGastos`.
  categorias: CategoriaResumo[];
};

// Mini barra ESTÁTICA de composição de gasto por categoria (Story 9.1,
// spec-9-1-tokens-chrome-e-dashboard.md) -- exclusiva do card "Gastos de
// {mês}" do dashboard, primeira exceção deliberada ao princípio "recibo
// organizado, não app fintech com gráficos" (ver DESIGN.md/EXPERIENCE.md
// rodada 15). Sem interação (onClick/:hover funcional/drill-down/link) por
// decisão explícita do usuário -- não é precedente para novos widgets do
// dashboard sem decisão própria. Cor de cada segmento via o mesmo hash
// determinístico já usado em /lancamentos (`indiceCorCategoria`,
// lib/categoria-cor.ts) -- nenhuma cor nova introduzida, só reaproveita as
// 6 vars `--category-color-1..6` já existentes em app/globals.css.
export function ComposicaoCategoria({ categorias }: ComposicaoCategoriaProps) {
  const comGasto = categorias.filter((categoria) => categoria.totalCentavos > 0);
  const totalCentavos = comGasto.reduce((soma, categoria) => soma + categoria.totalCentavos, 0);

  // Guarda defensiva (mesma convenção "pura, nunca lança" de
  // lib/categoria-cor.ts) -- na prática app/(app)/page.tsx já decide se
  // renderiza este componente (só quando há >=1 categoria com gasto, ver
  // Boundaries da spec), mas nunca desenhar uma barra vazia ou dividir por
  // zero se este componente for chamado sem nenhum gasto categorizado.
  if (comGasto.length === 0 || totalCentavos === 0) {
    return null;
  }

  return (
    <div className="composicao-categoria">
      {/* `aria-hidden`: puramente visual, redundante com a legenda abaixo
          (lista semântica normal, sem aria extra) -- que já carrega o nome
          de cada categoria pra tecnologia assistiva. Percentual/valor exato
          não é anunciado em nenhum dos dois (fora do escopo pedido: "ponto
          colorido + nome", sem número). */}
      <div className="composicao-categoria-barra" aria-hidden="true">
        {comGasto.map((categoria) => {
          const indice = indiceCorCategoria(categoria.nome);
          const percentual = (categoria.totalCentavos / totalCentavos) * 100;
          // Piso de largura visível (achado do review adversarial): sem
          // isto, uma categoria com fatia muito pequena rende um segmento
          // sub-pixel/invisível na barra enquanto ainda aparece na legenda
          // abaixo -- a barra e a legenda pareceriam discordar sobre quais
          // categorias existem. `min-width` (não recalculado nos demais
          // percentuais) deixa o `flex-shrink` padrão do container
          // absorver a diferença proporcionalmente entre todos os
          // segmentos quando a soma dos pisos ultrapassa 100%.
          return (
            <span
              key={categoria.categoriaId}
              className="composicao-categoria-segmento"
              style={{ width: `${percentual}%`, background: `var(--category-color-${indice + 1})` }}
            />
          );
        })}
      </div>
      <ul className="composicao-categoria-legenda">
        {comGasto.map((categoria) => {
          const indice = indiceCorCategoria(categoria.nome);
          return (
            <li key={categoria.categoriaId} className="composicao-categoria-legenda-item">
              <span
                className="composicao-categoria-dot"
                aria-hidden="true"
                style={{ background: `var(--category-color-${indice + 1})` }}
              />
              {categoria.nome}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
