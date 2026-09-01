---
title: 'Story 9.1 — Tokens, chrome compartilhado e dashboard: tema único e primeira fatia visível'
type: 'feature'
created: '2026-08-30'
status: 'done'
baseline_revision: 'b8d5013c38b3af9ae1e8b28752a7b863e7bc81c3'
final_revision: 'PENDING'
review_loop_iteration: 0
followup_review_recommended: false
context:
  - '{project-root}/bmad-output/planning-artifacts/ux-designs/ux-fatura-a-dois-2026-07-18/DESIGN.md'
  - '{project-root}/bmad-output/planning-artifacts/ux-designs/ux-fatura-a-dois-2026-07-18/EXPERIENCE.md'
  - '{project-root}/bmad-output/implementation-artifacts/epic-9-context.md'
warnings: ['oversized']
---

<intent-contract>

## Intent

**Problem:** O produto usa uma paleta clara por padrão + escura só via `prefers-color-scheme` (sem toggle) — visualmente "sem vida" segundo o usuário, que escolheu uma direção "Fintech vibrante & escuro" num canvas de design. Metade do casal (SO em modo claro) nunca via o modo escuro atual.

**Approach:** Tornar o tema escuro o ÚNICO tema do produto (sempre-on, via `@custom-variant dark` + classe `dark` fixa em `<html>`, migrando os valores do bloco `@media (prefers-color-scheme: dark)` para `:root` e removendo esse bloco); recalibrar a paleta para os novos tons Fintech (fundo/superfície/accent), reverificando WCAG AA de cada par tocado; adotar `Space Grotesk` como fonte de títulos/valores monetários de destaque; adicionar uma mini-barra estática de composição de gasto por categoria no dashboard. Escopo desta story: tokens globais + sidebar (`nav.tsx`) + dashboard (`/`) apenas — outras telas ficam para as Stories 9.2/9.3.

## Boundaries & Constraints

**Always:**
- Único tema: nenhum branch de tema claro sobrevive (nem `:root` claro, nem `prefers-color-scheme`). `app/globals.css` ganha `@custom-variant dark (&:where(.dark, .dark *));` logo após os `@import`; `app/layout.tsx` aplica `className="dark"` (fixo) em `<html>`, junto às variables de fonte já existentes.
- Valores de partida para `:root` (candidatos computados via fórmula de luminância relativa WCAG 2.1 durante o planejamento desta spec — **reverificar cada um via `e2e/lib/wcag-contrast.ts::contrastRatio()` num script Node/tsx descartável antes de travar, nunca confiar só nesta tabela**): `--background:#14141C`, `--surface:#1E1E2A` (card), `--surface-sidebar:#191924` (var NOVA, só sidebar — repontar `--color-sidebar` no bloco `@theme inline` de `var(--background)` para `var(--surface-sidebar)`), `--accent:#8B7CFA`, `--accent-hover:#A190FC` (estimado). `--foreground`(#edf0f5), `--muted-foreground`(#c6cbd4), `--border`(#929292), `--danger`(#ff9999), `--pending`(#ffb55b) ficam com os MESMOS valores hex que já tinham no bloco `@media` antigo — computados nesta spec como ainda passando WCAG contra os novos fundos (margens maiores que antes, fundo ficou mais escuro), mas confirmar via script mesmo assim. `--accent-foreground`: computado nesta spec como permanecendo `#000000` (preto sobre o novo `#8B7CFA` dá ~6.36:1, branco daria só ~3.30:1 e FALHARIA o mínimo de texto 4.5:1) — verificar antes de travar, não assumir a inversão que Winston/Sally cogitaram como risco. `--highlight`: precisa de valor NOVO (o antigo foi calibrado contra fundos claros-médios que não existem mais) — escolher um tom com leve matiz de `--accent` (#8B7CFA), luminância baixa o bastante para `--foreground` (#edf0f5) manter ≥4.5:1 sobre ele (relativa ≤0.154 na escala 0-1 desta fórmula), verificado via script. `--category-color-1..6` (claro/escuro) **não mudam** — já verificados contra `--accent-foreground` preto com folga de 7.5-12.6:1 (comentário existente em `app/globals.css`), e `--accent-foreground` permanece preto — só reconfirmar a suposição via script, não recalcular do zero.
- Remover o bloco `@media (prefers-color-scheme: dark) { :root { ... } }` inteiro de `app/globals.css` após migrar seus valores para `:root`. Remover também o `@media (prefers-color-scheme: dark) { html { color-scheme: dark; } }` — vira `html { color-scheme: dark; }` incondicional.
- `h1, h2, h3` (regra global em `app/globals.css`) ganha `font-family: var(--font-space-grotesk), ui-sans-serif, system-ui, sans-serif;` — cobre `.page-title` e os `CardTitle asChild` que renderizam `<h1>`/`<h2>` reais (Story 7.5). Corpo/rótulos/hints continuam `var(--font-geist-sans)`, sem exceção.
- Nova classe `.valor-destaque` em `app/globals.css` (`font-family: var(--font-space-grotesk)...`, `font-weight:700`, `font-size:2.25rem`, `font-variant-numeric: tabular-nums` — este último é requisito obrigatório, não estético) aplicada SOMENTE ao valor de "Gastos de {mês}" no dashboard (`app/(app)/page.tsx`) — não aos demais números da página (ex. "R$ X comprometido em parcelas" no card de próximo mês continua tamanho atual).
- Novo componente `app/(app)/_components/composicao-categoria.tsx`: recebe as `categorias: {categoriaId, nome, totalCentavos}[]` já agregadas (somar entre as duas pessoas de `resumo.pessoas[].categorias`, chave = `categoriaId`), renderiza barra segmentada horizontal (altura 8px, `border-radius: 9999px`, um segmento por categoria com `totalCentavos > 0`, largura = % do total) + legenda abaixo (ponto colorido + nome, mesma cor do segmento). Cor de cada segmento via `classeCorCategoria`/`indiceCorCategoria` de `lib/categoria-cor.ts` (mesmo hash de `/lancamentos`) — mapear índice para a var CSS `--category-color-N` diretamente (`background: var(--category-color-N)`), sem introduzir cor nova. ESTÁTICO: sem `onClick`/`:hover` funcional, sem link.
- Renderizar `composicao-categoria` só quando `!faturaNaoEnviada && pendentesCartoes.length === 0` (mesmo card "Gastos de {mês}" que já existe) e só quando há pelo menos 1 categoria com gasto — caso contrário omitir o componente inteiro (sem placeholder vazio).
- Sidebar (`nav.tsx` desktop + painel mobile `.sidebar`): background passa a vir de `--surface-sidebar` (desktop via `--color-sidebar` no `@theme inline`; mobile via a regra `.sidebar { background: ... }` em `app/globals.css`, hoje `var(--background)`).
- `e2e/contrast/contrast.spec.ts` é atualizado na mesma story: como o arquivo lê `getComputedStyle` ao vivo (não hex hardcoded), a maior parte deve continuar passando automaticamente contra os novos valores — rodar a suíte e corrigir qualquer `PARES`/`GAPS_CONHECIDOS` que quebrar; adicionar um par novo cobrindo `--surface-sidebar` + o token de texto/borda que renderiza sobre ele, se ainda não coberto.

**Block If:**
- Se a verificação real (script) mostrar que `--accent-foreground` precisa mesmo inverter para branco (contradizendo o cálculo desta spec) — isso tem efeito cascata em `badge-pending`/`category-icon`/`--color-sidebar-primary-foreground`/as 6 cores de categoria, que precisariam TODAS ser reverificadas contra branco. Não fazer a inversão silenciosamente: se acontecer, tratar como escopo maior que esta story e HALT com blocking condition `accent-foreground flip invalida verificacao das category colors`.
- Se nenhum valor razoável de `--highlight` conseguir ≥4.5:1 para `--foreground` mantendo um matiz perceptível de `--accent` (ex. só passa como cinza quase neutro, sem tom de marca) — HALT com blocking condition `highlight sem solucao dentro do tom de marca`.

**Never:**
- Tocar `/lancamentos`, `/categorias`, `/cartoes`, `/parcelas`, telas de auth, ou qualquer componente usado exclusivamente por elas (Stories 9.2/9.3, fora de escopo).
- Tornar `composicao-categoria` interativo (hover/clique/drill-down) — decisão explícita do usuário, ver `EXPERIENCE.md` rodada 15.
- Adicionar toggle de tema (claro/escuro/sistema) — fora de escopo, decisão do usuário foi tema único sempre escuro.
- Introduzir uma 3ª família tipográfica, ou usar `{typography.font-family-heading}` fora de título/`valor-destaque`.
- Query nova para a composição por categoria — usar só o campo `categorias` já retornado por `obterResumoGastos`.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Gastos normais, múltiplas categorias | `resumo.pessoas` com 2+ pessoas, cada uma com 2+ categorias distintas | Barra com N segmentos (união das categorias das 2 pessoas, valores somados por `categoriaId`), largura proporcional, legenda com todas | Nenhum erro esperado |
| Uma única categoria com gasto | 1 categoria só, resto zerado | Barra com 1 segmento ocupando 100% | Nenhum erro esperado |
| Nenhum gasto ainda categorizado (só pendentes) | `resumo.pessoas[].categorias` todas vazias, mas card "Gastos" ainda renderiza (pendentes > 0 é ramo separado) | Componente `composicao-categoria` omitido inteiramente (sem barra vazia) | Nenhum erro esperado |
| Fatura não enviada / cartões pendentes de mapeamento | `faturaNaoEnviada === true` ou `pendentesCartoes.length > 0` | Card "Gastos de {mês}" nem chega a renderizar (ramos existentes já cobrem isso) — `composicao-categoria` não aparece | Nenhum erro esperado |
| Mais de 6 categorias distintas com gasto | `categoriaId` diferentes, hash de `indiceCorCategoria` colide (6 cores fechadas) | 2+ segmentos podem compartilhar a mesma cor — comportamento já aceito pré-existente de `lib/categoria-cor.ts` (mesmo em `/lancamentos`), não é bug desta story | Nenhum erro esperado |

</intent-contract>

## Code Map

- `app/globals.css` -- tema único (`@custom-variant dark`, remove bloco `@media` dark, novos valores em `:root`, `--surface-sidebar` novo, `color-scheme: dark` incondicional, `h1,h2,h3` com `font-family-heading`, nova classe `.valor-destaque`, `.sidebar { background }` repontado)
- `app/layout.tsx` -- carrega `Space_Grotesk` via `next/font/google`, aplica `className="dark"` fixo em `<html>` junto às variables de fonte
- `app/(app)/_components/nav.tsx` -- nenhuma mudança de lógica; a `<Sidebar>` shadcn e o painel mobile herdam a nova superfície via CSS/tokens, não via prop
- `app/(app)/page.tsx` -- aplica `.valor-destaque` ao valor de "Gastos de {mês}"; agrega `categorias` das duas pessoas e renderiza `<ComposicaoCategoria>` no card
- `app/(app)/_components/composicao-categoria.tsx` -- NOVO componente (barra + legenda, estático)
- `lib/categoria-cor.ts` -- reusado sem alteração (`indiceCorCategoria`/`classeCorCategoria`)
- `e2e/contrast/contrast.spec.ts` -- atualizado para os novos tokens (lê `getComputedStyle`, não hex hardcoded)
- `e2e/lib/wcag-contrast.ts` -- reusado (`contrastRatio`) num script descartável de verificação durante a implementação

## Tasks & Acceptance

**Execution:**
- [x] `app/globals.css` -- adicionar `@custom-variant dark`, migrar valores dark pra `:root`, remover bloco `@media` de cor e o de `color-scheme`, adicionar `--surface-sidebar`, repontar `--color-sidebar` e `.sidebar{background}`, adicionar font-family em `h1,h2,h3`, adicionar `.valor-destaque` -- fecha o mecanismo de tema único e os tokens base
- [x] Script descartável (`tsx` ou `node`, removido após uso) usando `contrastRatio()` de `e2e/lib/wcag-contrast.ts` para verificar TODOS os pares tocados (accent-foreground vs accent; foreground/muted-foreground/border/danger/pending vs background E surface; foreground vs highlight; category-color-1..6 vs accent-foreground; foreground vs surface-sidebar; border vs surface-sidebar) -- prova real antes de travar valor nenhum, mesmo método já usado no projeto (rodada 9). Resultado: `--accent-foreground` confirmado permanecer preto (6.36:1 contra o novo accent); nenhum outro par precisou de valor diferente do estimado na spec (todos com folga maior que antes, fundo ficou mais escuro); `--highlight` novo (`#332C48`) verificado em 11.53:1
- [x] `app/layout.tsx` -- importar `Space_Grotesk`, adicionar `className="dark"` -- ativa o tema único e a fonte nova
- [x] `app/(app)/_components/composicao-categoria.tsx` -- criar componente novo -- elemento visual pedido pelo usuário
- [x] `app/(app)/page.tsx` -- aplicar `.valor-destaque`, agregar `categorias` por `categoriaId` somando as duas pessoas, renderizar `<ComposicaoCategoria>` condicionalmente -- entrega o pedido no dashboard
- [x] `e2e/contrast/contrast.spec.ts` -- rodar, corrigir o que quebrar, adicionar cobertura de `--surface-sidebar` -- mantém a suíte automatizada como guarda-corpo real, não decorativo. `GAPS_CONHECIDOS` ficou vazio (os 3 gaps antigos existiam só no tema claro removido)

**Acceptance Criteria:**
- Given o app aberto em qualquer navegador/SO (claro ou escuro), when carregado, then renderiza sempre no tema escuro novo — nenhum resquício do tema claro aparece em nenhum componente
- Given o dashboard com gastos categorizados na competência, when a página carrega, then o card "Gastos de {mês}" mostra o valor em `.valor-destaque` (fonte geométrica, `tabular-nums`) e a barra de composição por categoria com legenda
- Given o dashboard sem gastos categorizados ainda (só pendentes) ou fatura não enviada, when a página carrega, then o card correspondente renderiza como hoje, sem a barra (sem erro, sem espaço vazio estranho)
- Given qualquer par de cor tocado nesta story, when verificado via `contrastRatio()`, then atinge ≥4.5:1 para texto normal / ≥3:1 para elemento gráfico (WCAG AA) — nenhum valor travado sem essa prova
- Given `e2e/contrast/contrast.spec.ts` e a suíte de QA completa, when rodadas após a mudança, then verde

## Spec Change Log

Nenhuma entrada -- sem loopback de bad_spec nesta story (todos os achados do review foram patch/defer/reject).

## Review Triage Log

### 2026-08-31 — Review pass

- intent_gap: 0
- bad_spec: 0
- patch: 6 (high 0, medium 3, low 3)
- defer: 6 (high 0, medium 3, low 3)
- reject: 4 (high 0, medium 0, low 4)
- addressed_findings:
  - `[medium]` `[patch]` `--highlight` (usado em produção no card "Casal" de `/lancamentos`) não tinha `PARES` próprio em `contrast.spec.ts`, só um comentário à mão -- adicionado `foreground-on-highlight`.
  - `[medium]` `[patch]` Segmentos da barra de composição por categoria podiam renderizar sub-pixel/invisíveis para fatias muito pequenas, discordando da legenda -- `min-width: 3px` adicionado em `.composicao-categoria-segmento` (achado convergente Blind Hunter + Edge Case Hunter).
  - `[medium]` `[patch]` `e2e/structural/app.spec.ts` mantinha uma suspensão `soLight: true` para um gap de contraste de `.badge-pending` que só existia no tema claro, removido nesta story -- gap confirmado resolvido (verificado via `contrast.spec.ts`), entrada removida da lista.
  - `[low]` `[patch]` Comentário em `contrast.spec.ts` (linhas 11-12) ainda descrevia a arquitetura de 2 branches (`:root`/`@media prefers-color-scheme`) removida por esta story -- atualizado.
  - `[low]` `[patch]` Comentário do `@custom-variant dark` em `globals.css` descrevia o variant como infraestrutura especulativa ("caso futuras stories precisem") quando na verdade já é consumido por `dark:` reais em `components/ui/card.tsx`/`button.tsx`/`lancamentos-view.tsx` -- corrigido para explicar a dependência real.
  - `[low]` `[patch]` Comentário em `lancamentos-view.tsx` sobre o empate `--highlight`/`--surface` ainda descrevia o mecanismo antigo (batelamento por `@media`) -- atualizado para `@custom-variant dark`, reverificado empiricamente via `getComputedStyle` real no card "Casal" (permanece `--highlight`, achado do Edge Case Hunter verificado e resolvido como não-bug).
  - defer: `.card` (CSS) morta desde o Épico 7 mas mantida/re-documentada nesta story; redundância de `MODOS_DE_COR = ['light','dark']` agora idênticos em 4 arquivos de teste; colisão de cor da paleta fechada de 6 cores mais consequente no contexto de barra do que no ícone; zero cobertura de teste automatizada para o componente/agregação novos; divergência possível entre o denominador da barra (só positivos) e o total do cabeçalho (líquido) num mês com estornos dominantes; `.valor-destaque`/barra não verificados em viewport estreito -- todos registrados em `deferred-work.md`.
  - reject: alegação de que `@custom-variant dark` seria infraestrutura morta (factualmente incorreta, é consumida por `dark:` reais -- resolvida como clarificação de comentário, não remoção); preocupação sobre `Space_Grotesk` sem `weight` array/build (já verificado via `next build` real bem-sucedido); tie-break de ordenação não especificado em `agregarCategoriasDoCasal` (sem consequência real); recomputação de `indiceCorCategoria` por categoria entre barra/legenda (micro-perf negligível, lista curta).

## Design Notes

`--accent-foreground` permanecer preto (não inverter para branco) é o achado central desta spec — calculado durante o planejamento via a mesma fórmula WCAG 2.1 usada no resto do projeto: `L(#8B7CFA) ≈ 0.268`; contraste contra preto = `(0.268+0.05)/(0+0.05) ≈ 6.36:1` (passa); contra branco = `(1+0.05)/(0.268+0.05) ≈ 3.30:1` (falha o mínimo de texto). Isso significa que `--category-color-1..6` (já verificadas contra preto com folga de 7.5-12.6:1) **não precisam de novos valores** — só reconfirmar a suposição, não recalcular do zero. Tratar este cálculo como ponto de partida informado, não como substituto da verificação por script pedida nas Tasks.

## Verification

**Commands:**
- `npx tsc --noEmit` -- expected: sem erros
- `npm run lint` -- expected: sem erros
- `npm run build` -- expected: build de produção limpo
- `npm run test:e2e` -- expected: suíte verde, incluindo `contrast.spec.ts` atualizado
- `npm run test:e2e:update-snapshots` (se necessário, revisar cada PNG novo manualmente antes de aceitar) -- expected: diffs revisados condizem com o redesign pretendido, não regressão acidental

**Manual checks (if no CLI):**
- Abrir `/` autenticado (real ou fixture) e conferir visualmente: tema escuro aplicado, valor de gastos em destaque, barra de composição com cores batendo com as mesmas categorias em `/lancamentos` (mesmo hash, mesma cor).

## Auto Run Result

Status: done

**Resumo:** Produto migrado para tema único sempre escuro ("Fintech vibrante & escuro") -- `@custom-variant dark` + classe `dark` fixa em `<html>`, bloco `@media (prefers-color-scheme: dark)` removido, paleta recalibrada (fundo/superfície/accent novos, `--surface-sidebar` novo para o chrome de navegação). Segunda família tipográfica (`Space Grotesk`) adotada para títulos e para o novo estilo `.valor-destaque` (números monetários de destaque, `tabular-nums` obrigatório). Novo componente `composicao-categoria` no dashboard: barra estática de composição de gasto por categoria, reaproveitando o hash de cor já existente em `lib/categoria-cor.ts`.

**Arquivos alterados:**
- `app/globals.css` -- tema único, paleta nova, `--surface-sidebar`, `h1,h2,h3` com fonte geométrica, `.valor-destaque`, `.composicao-categoria*`
- `app/layout.tsx` -- `Space_Grotesk` via `next/font/google`, classe `dark` fixa em `<html>`
- `app/(app)/page.tsx` -- `.valor-destaque` no valor de gastos, agregação `agregarCategoriasDoCasal`, render condicional de `<ComposicaoCategoria>`
- `app/(app)/_components/composicao-categoria.tsx` (novo) -- barra + legenda estáticas
- `e2e/contrast/contrast.spec.ts` -- 2 pares novos (`--surface-sidebar`, `--highlight`), `GAPS_CONHECIDOS` esvaziado, comentário de arquitetura atualizado
- `e2e/structural/app.spec.ts` -- suspensão `soLight` obsoleta removida (gap resolvido)
- `app/(app)/lancamentos/_components/lancamentos-view.tsx` -- só comentário (mecanismo de empate `--highlight`/`--surface` reverificado e atualizado, sem mudança de código)
- `bmad-output/implementation-artifacts/deferred-work.md` -- 6 entradas novas

**Review findings:** 16 achados distintos após dedupe (Blind Hunter + Edge Case Hunter, paralelo). 6 patches aplicados (3 medium: `--highlight` sem `PARES` próprio, segmentos da barra sem piso de largura visível, suspensão `soLight` obsoleta de `.badge-pending`; 3 low: 2 comentários desatualizados, 1 comentário clarificado). 6 deferidos (`.card` morta mantida, redundância light/dark em 4 arquivos de teste, colisão de cor mais consequente no contexto de barra, zero teste automatizado para o componente novo, divergência barra-vs-cabeçalho em mês com estornos dominantes, viewport estreito não verificado). 4 rejeitados com justificativa (1 alegação factualmente incorreta sobre `@custom-variant dark`, 1 preocupação já verificada via build real, 2 nitpicks sem consequência real).

**Verificação:** `npx tsc --noEmit` limpo; `npm run lint` limpo nos arquivos tocados (contaminação de um symlink não relacionado -- `node_modules/fatura-a-dois` apontando para o próprio projeto, criado pela ferramenta `.design-sync` -- confirmada como pré-existente e alheia a esta story, não corrigida aqui); `npm run build` limpo; suíte `test:e2e` rodada 3x ao longo da story (84/84 verde nas 2 últimas execuções consecutivas, incluindo 82 baselines visuais atualizados deliberadamente -- revisados manualmente, screenshot real da conta de produção confirmou o dashboard/sidebar renderizando corretamente, incluindo verificação empírica extra do card "Casal" em `/lancamentos` que o review adversarial pediu). Nenhum resíduo de script temporário deixado no repositório.

**Riscos residuais:** todos registrados em `deferred-work.md` (ver Review Triage Log acima) -- nenhum bloqueante para esta story; a mini-barra pode ficar visualmente mais "cheia" que o esperado em contas com muitas categorias (>6, paleta compartilha cor), e o viewport mobile não foi verificado manualmente.
