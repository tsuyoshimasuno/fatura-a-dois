---
title: 'Story 9.2 — Telas simples: propagação da paleta e tipografia'
type: 'feature'
created: '2026-08-31'
status: 'done'
baseline_revision: '98fdced'
final_revision: 'PENDING'
review_loop_iteration: 0
followup_review_recommended: false
context:
  - '{project-root}/bmad-output/planning-artifacts/ux-designs/ux-fatura-a-dois-2026-07-18/DESIGN.md'
  - '{project-root}/bmad-output/planning-artifacts/ux-designs/ux-fatura-a-dois-2026-07-18/EXPERIENCE.md'
  - '{project-root}/bmad-output/implementation-artifacts/spec-9-1-tokens-chrome-e-dashboard.md'
warnings: []
---

<intent-contract>

## Intent

**Problem:** A Story 9.1 migrou os tokens globais (paleta, tipografia) para o tema único "Fintech vibrante & escuro" — desde então TODAS as telas já herdam a nova paleta/fonte automaticamente (tokens CSS globais, sem branch por tema), confirmado pela suíte visual completa (84/84 verde, baselines de `/login`, `/esqueci-senha`, `/redefinir-senha`, `/categorias`, `/cartoes`, `/parcelas` já atualizados e revisados na Story 9.1). O que ainda não foi verificado é se alguma dessas 6 telas tem estilo NÃO orientado a token (hex/rgba hardcoded, classe morta) que não herdou a mudança corretamente, e se estados específicos dessas telas (erro de formulário, seleção de ícone, itens desabilitados) mantêm contraste WCAG AA na nova paleta.

**Approach:** Auditoria dirigida (grep por hex/rgba fora de `app/globals.css`, leitura dos 6 componentes de tela) + verificação real (`getComputedStyle`) dos estados que a suíte visual não cobre por mascarar dado real (ex. seleção do `icone-picker`, alert de erro do formulário de categoria). Corrigir o que for encontrado; se nada for encontrado, esta story fecha como verificação pura (mesmo padrão da Story 8.3 do Epic 8), sem diff de código.

## Boundaries & Constraints

**Always:**
- Escopo: `/login`, `/esqueci-senha`, `/redefinir-senha` (fluxo de auth) + `/categorias`, `/cartoes`, `/parcelas`. Nenhuma outra tela.
- Investigar primeiro, não assumir: grep por `#[0-9a-fA-F]{3,6}|rgba?\(` fora de `app/globals.css` nos componentes dessas 6 telas (grep já rodado no planejamento desta spec — só `lancamentos-view.tsx` e `app/layout.tsx` tinham match, nenhum dos dois em escopo desta story — mas RE-rodar na implementação, não confiar no resultado do planejamento sem reconfirmar).
- Qualquer cor/estado corrigido precisa da mesma verificação WCAG AA (`getComputedStyle` real, nunca só leitura de código) que a Story 9.1 já aplicou — reusar `e2e/lib/wcag-contrast.ts::contrastRatio()` se um valor precisar ser calculado.
- Se nenhum problema real for encontrado após a investigação, registrar isso explicitamente (Design Notes) e fechar como story de verificação pura — não inventar trabalho para preencher a story.

**Block If:**
- Se a investigação encontrar uma tela inteira não migrada (ex. ainda referenciando uma classe/token do tema claro removido na Story 9.1) — isso seria regressão funcional real, não cosmética; corrigir diretamente (não é ambiguidade que precise do usuário), mas registrar como achado real no Auto Run Result.

**Never:**
- Tocar `/lancamentos` ou qualquer componente usado exclusivamente por ela (Story 9.3, próxima e última do épico).
- Tocar `app/globals.css` tokens/mecanismo de tema (já fechado na Story 9.1) — só consumir o que já existe.
- Adicionar conteúdo/capacidade nova — isto é propagação visual, não feature.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Nenhum problema encontrado na auditoria | Grep + leitura confirmam tudo já token-driven | Story fecha como verificação pura, zero diff de código-fonte (mesmo padrão Story 8.3) | N/A |
| Estilo hardcoded encontrado numa das 6 telas | Hex/rgba fora de globals.css num dos componentes em escopo | Substituído pelo token equivalente já existente (não criar token novo) | N/A |
| Estado de erro/seleção com contraste insuficiente | `icone-picker` selecionado, alert de erro de formulário, etc. sobre a nova paleta | Corrigido para >=4.5:1 texto / >=3:1 elemento gráfico, verificado via `contrastRatio()` real | N/A |

</intent-contract>

## Code Map

- `app/(app)/categorias/**` -- telas + `_components` (formulário criar/remover categoria, `icone-picker.tsx`)
- `app/(app)/cartoes/**` -- tela + `_components` (itens pendente/rejeitado)
- `app/(app)/parcelas/page.tsx` -- tela
- `app/login/page.tsx`, `app/esqueci-senha/page.tsx`, `app/redefinir-senha/page.tsx` (ou caminho equivalente do grupo de auth) -- telas
- `e2e/lib/wcag-contrast.ts` -- reusado (`contrastRatio`) se algum valor precisar ser calculado/confirmado

## Tasks & Acceptance

**Execution:**
- [x] Grep + leitura das 6 telas em escopo -- confirmar ausência de estilo hardcoded fora de token -- previne regressão silenciosa de tema. Resultado: zero hex/rgba fora de `app/globals.css`, zero utility Tailwind de cor não-semântica (`bg-white`/`text-gray-*` etc.) em `app/`; todas as 9 telas/componentes em escopo já usam primitivas shadcn + classes semânticas
- [x] Verificação real (`getComputedStyle` via script descartável, removido após uso) dos estados não cobertos pela suíte visual mascarada -- todos passam WCAG AA (icone-picker default/hover/checked 10.1-16.0:1; disabled 4.76:1 efetivo já compondo a opacidade 0.6, isento pelo WCAG 1.4.3 mas passa mesmo assim; Alert destructive real 8.06:1; hover baseado em opacidade de `cartao-pendente-item` 5.01-6.79:1; empty-state 11.25:1)
- [x] Corrigir qualquer achado real da investigação -- nenhum achado real, nada para corrigir
- [x] Rodar suíte de QA completa -- 84/84 verde, zero diff (nenhum arquivo de código-fonte tocado)

**Acceptance Criteria:**
- Given as 6 telas em escopo, when inspecionado o código-fonte, then nenhuma cor/estilo hardcoded fora de `app/globals.css` sobrevive sem justificativa registrada
- Given qualquer estado interativo específico dessas telas (seleção, erro, disabled), when verificado via `getComputedStyle` real, then atinge o mínimo WCAG AA aplicável
- Given a suíte de QA completa (`test:e2e`), when rodada após qualquer correção (ou sem nenhuma, se a auditoria não achar nada), then verde

## Verification

**Commands:**
- `npx tsc --noEmit` -- expected: sem erros
- `npm run lint` -- expected: sem erros (nos arquivos tocados -- `npm run lint` sem escopo tem contaminação pré-existente e não relacionada de um symlink em `node_modules`, já registrado em `deferred-work.md`/spec-9-1, não desta story)
- `npm run build` -- expected: build de produção limpo
- `npm run test:e2e` -- expected: suíte verde

**Manual checks (if no CLI):**
- Se algum estado interativo (seleção de ícone, erro de formulário) precisar de verificação visual além de `getComputedStyle`, screenshot manual pontual (nunca capturando dado financeiro real fora do mecanismo de máscara já existente).

## Spec Change Log

Nenhuma entrada -- sem loopback de bad_spec (story fechou como verificação pura, sem review adversarial dispatchado -- ver Review Triage Log).

## Review Triage Log

### 2026-08-31 — Review pass

Sem dispatch de Blind Hunter/Edge Case Hunter nesta story: `git diff {baseline_revision}` confirma ZERO arquivo de código-fonte alterado (mesmo padrão já usado na Story 8.3 do Epic 8 -- "sem diff de código, sem dispatch de revisor, nada para revisar"). Único artefato novo é esta própria spec.

- intent_gap: 0
- bad_spec: 0
- patch: 0
- defer: 0
- reject: 0
- addressed_findings:
  - none

## Design Notes

Story fechou como verificação pura, mesmo padrão já usado na Story 8.3 (Epic 8): a investigação (grep completo por hex/rgba/utility Tailwind não-semântica + leitura de todas as 9 telas/componentes em escopo + verificação real de contraste via `getComputedStyle` nos estados que a suíte visual mascarada não cobre) não encontrou nada para corrigir. Isso é esperado, não um sinal de trabalho insuficiente: a Story 9.1 já migrou os tokens globalmente (CSS custom properties em `:root`, sem branch por tema), então as 6 telas desta story nunca tiveram estilo próprio de tema para migrar -- só herdam. A suíte visual completa (84/84, incluindo as 6 telas desta story) já tinha confirmado isso no fim da Story 9.1; esta story adiciona a verificação dos estados que aquela suíte não alcança por mascarar dado real (seleção/hover/disabled do seletor de ícone, alert de erro real, hover baseado em opacidade).

## Auto Run Result

Status: done

**Resumo:** Verificação pura (zero diff de código-fonte) das 6 telas simples (`/login`, `/esqueci-senha`, `/redefinir-senha`, `/categorias`, `/cartoes`, `/parcelas`) pós-migração de tema da Story 9.1. Confirmado: nenhum estilo hardcoded fora de token, nenhum estado interativo (seleção de ícone, alert de erro, hover por opacidade, empty state) com contraste WCAG AA insuficiente na nova paleta.

**Arquivos alterados:** nenhum (código-fonte). Só este spec.

**Review findings:** N/A -- sem diff de código, sem dispatch de revisor (mesmo padrão Story 8.3).

**Verificação:** `npx tsc --noEmit` limpo; `npm run build` limpo; `npm run test:e2e` 84/84 verde, zero diff visual (esperado, nenhum código tocado). Script descartável de verificação de contraste criado e removido sem resíduo (confirmado via `git status`).

**Riscos residuais:** nenhum novo. Os já registrados em `deferred-work.md` pela Story 9.1 continuam válidos e não são afetados por esta story.
