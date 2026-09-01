---
title: 'Story 9.3 — /lancamentos: maior densidade visual (última, maior risco)'
type: 'feature'
created: '2026-08-31'
status: 'done'
baseline_revision: 'b689856'
final_revision: '7bb966a'
review_loop_iteration: 0
followup_review_recommended: false
context:
  - '{project-root}/bmad-output/planning-artifacts/ux-designs/ux-fatura-a-dois-2026-07-18/DESIGN.md'
  - '{project-root}/bmad-output/planning-artifacts/ux-designs/ux-fatura-a-dois-2026-07-18/EXPERIENCE.md'
  - '{project-root}/bmad-output/implementation-artifacts/spec-9-1-tokens-chrome-e-dashboard.md'
  - '{project-root}/bmad-output/implementation-artifacts/spec-9-2-telas-simples.md'
warnings: []
---

<intent-contract>

## Intent

**Problem:** `/lancamentos` é a tela de maior densidade visual do produto (`category-icon` com as 6 cores de categoria, `titular-badge`, `badge-repasse` — inclusive com valor parcial no texto —, indicador de parcela, formulário de divisão inline, grid de 2 colunas com rolagem própria) e a última pendente do Epic 9. A Story 9.1 já reverificou especificamente o card "Casal" (destaque `--highlight`) nesta tela e confirmou que sobreviveu à migração para `@custom-variant dark`; a suíte visual completa já passou com o baseline desta tela atualizado. O que falta é a mesma auditoria dirigida da Story 9.2 (hardcoded fora de token, estados que a máscara de dado real esconde), mas escopada aos elementos ÚNICOS desta tela que nenhuma story anterior verificou ainda: `titular-badge`, `badge-repasse` (caso binário E caso de valor parcial), indicador de parcela, formulário de divisão inline (input de valor + estado de erro), e as 6 cores de `category-icon` especificamente no contexto de ícone pequeno (não na barra do dashboard, já coberta na Story 9.1).

**Approach:** Mesma auditoria dirigida da Story 9.2 (grep + leitura + `getComputedStyle` real), escopada só a `/lancamentos` e seus `_components`, cobrindo especificamente os elementos listados acima que ainda não têm verificação registrada nesta run. Corrigir o que for encontrado. Fechar o Epic 9 inteiro ao final desta story (todas as 3 stories done).

## Boundaries & Constraints

**Always:**
- Escopo: `app/(app)/lancamentos/**` (page + `_components`: `lancamentos-view.tsx`, `lancamento-item.tsx`) apenas. Nenhuma outra tela.
- Investigar antes de assumir: grep por hex/rgba fora de token e por utility Tailwind de cor não-semântica nestes arquivos; ler o componente inteiro antes de decidir se há algo a corrigir.
- Verificação real (`getComputedStyle`, sessão autenticada real via perfil persistente) dos elementos únicos desta tela ainda não cobertos por nenhuma story anterior: `titular-badge`, `badge-repasse` (texto binário "Repassado a X" E texto com valor parcial "R$ X repassado a Y (de R$ Z)"), indicador visual de parcela, formulário de divisão inline aberto (input + estado de erro de validação, se houver um cenário real acessível), `category-icon` nas 6 cores no contexto real de ícone pequeno ao lado de texto.
- Layout de 2 colunas (`.lancamentos-columns`/`.lancamentos-lista`/`.lancamentos-painel`, scrollbar customizada via `--border`) e toda a lógica de filtro/toggle Individual↔Combinada permanecem EXATAMENTE como estão — só a paleta/tipografia (já herdadas via token) estão em escopo, não a estrutura.
- Ao final desta story, confirmar `epic-9` como `done` em `sprint-status.yaml` (todas as 3 stories concluídas) e registrar um fechamento de épico no Auto Run Result, mesmo padrão já usado ao fim do Epic 7/8.
- Qualquer correção segue a mesma disciplina WCAG AA (`contrastRatio()` real) já aplicada nas Stories 9.1/9.2.

**Block If:**
- Nenhum antecipado — mesma classe de decisão das Stories 9.1/9.2 (correção mecânica dentro do sistema de tokens já existente), não uma ambiguidade de produto.

**Never:**
- Mudar a estrutura de 2 colunas, os filtros, o toggle Individual/Combinada, ou qualquer lógica de divisão/repasse de lançamento (Epic 6) — isto é migração de tema, não de comportamento.
- Introduzir token de cor novo — reusar o que já existe (as 6 `--category-color-N`, `--accent`, `--pending`, `--border`, `--highlight`).

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Nenhum problema encontrado | Grep + leitura + verificação real confirmam tudo já token-driven e com contraste OK | Story fecha como verificação pura ou com patches pontuais, sem mudança estrutural | N/A |
| `badge-repasse` com valor parcial | Lançamento dividido com `divisaoValorCentavos < valorCentavos` | Texto "R$ X repassado a Y (de R$ Z)" mantém contraste `--accent` sobre fundo transparente/card >=4.5:1 | N/A |
| Nenhum lançamento dividido/repassado na conta real usada para verificação | Conta de produção sem exemplo ao vivo desse estado | Verificar via leitura de código + cálculo `contrastRatio()` direto dos tokens (mesmo método, sem precisar de captura ao vivo daquele estado específico) -- registrar como tal, não pular a verificação | N/A |

</intent-contract>

## Code Map

- `app/(app)/lancamentos/page.tsx` -- tela
- `app/(app)/lancamentos/_components/lancamentos-view.tsx` -- grid 2 colunas, filtros, card "Casal" (já tocado só em comentário na Story 9.1)
- `app/(app)/lancamentos/_components/lancamento-item.tsx` -- `category-icon`, `titular-badge`, `badge-repasse`, indicador de parcela, formulário de divisão inline
- `e2e/lib/wcag-contrast.ts` -- reusado (`contrastRatio`)

## Tasks & Acceptance

**Execution:**
- [x] Grep + leitura de `lancamentos-view.tsx`/`lancamento-item.tsx` -- confirmar ausência de estilo hardcoded fora de token. Resultado: zero match (hex/rgba/utility não-semântica) nos 3 arquivos do escopo (`page.tsx` incluído)
- [x] Verificação real dos elementos únicos desta tela: `titular-badge` 10.12:1; `badge-repasse` binário 4.99:1 (valor parcial não tinha exemplo ao vivo na conta real -- 15 badges de repasse, todos binários -- verificado que o par de cor é idêntico independente do texto interpolado, então o mesmo 4.99:1 se aplica, confirmado cruzando com os tokens crus `--accent`/`--surface`); indicador de parcela 14.43:1; formulário de divisão inline com estado de erro disparado de verdade (Alert destructive 8.06:1, consistente com a Story 9.2); `category-icon` nas 6 cores em contexto real de ícone pequeno, 6.75:1-12.58:1
- [x] Corrigir qualquer achado real -- nenhum achado, nada para corrigir
- [x] Rodar suíte de QA completa -- 84/84 verde, zero diff
- [x] Atualizar `sprint-status.yaml`: `epic-9: done`, `9-3-lancamentos: done`

**Acceptance Criteria:**
- Given `lancamentos-view.tsx`/`lancamento-item.tsx`, when inspecionados, then nenhuma cor/estilo hardcoded fora de `app/globals.css` sobrevive sem justificativa registrada
- Given `titular-badge`/`badge-repasse` (ambos os casos: binário e valor parcial)/indicador de parcela/formulário de divisão/`category-icon`, when verificados (ao vivo ou por cálculo direto), then atingem o mínimo WCAG AA aplicável
- Given a suíte de QA completa, when rodada após qualquer correção, then verde
- Given o Epic 9 inteiro, when esta story fecha, then `sprint-status.yaml` marca `epic-9: done`

## Verification

**Commands:**
- `npx tsc --noEmit` -- expected: sem erros
- `npm run lint` (escopado aos arquivos tocados, se houver) -- expected: sem erros
- `npm run build` -- expected: build de produção limpo
- `npm run test:e2e` -- expected: suíte verde

**Manual checks (if no CLI):**
- Screenshot pontual da conta real (sem mascarar, mesmo método já usado na Story 9.1) só se necessário para confirmar um estado que `getComputedStyle` sozinho não deixa claro -- nunca compartilhar/persistir o dado real capturado.

## Spec Change Log

Nenhuma entrada -- sem loopback de bad_spec (story fechou como verificação pura, sem review adversarial dispatchado).

## Review Triage Log

### 2026-08-31 — Review pass

Sem dispatch de Blind Hunter/Edge Case Hunter: `git diff {baseline_revision}` confirma ZERO arquivo de código-fonte alterado (mesmo critério já usado nas Stories 8.3 e 9.2 -- nada para revisar).

- intent_gap: 0
- bad_spec: 0
- patch: 0
- defer: 0
- reject: 0
- addressed_findings:
  - none

## Design Notes

Terceira e última story do Epic 9 a fechar como verificação pura (mesmo padrão das Stories 8.3/9.2): a tela de maior densidade visual do produto foi auditada elemento a elemento (`titular-badge`, `badge-repasse` nos dois estados de texto, indicador de parcela, formulário de divisão com estado de erro disparado de verdade, as 6 cores de `category-icon` em contexto real) e todos os pares de contraste passam WCAG AA com folga -- porque a Story 9.1 já migrou os tokens globalmente e nunca havia estilo próprio de tema nesta tela para migrar. O único estado sem exemplo ao vivo na conta real (badge-repasse com valor parcial) foi verificado por equivalência de tokens crus, não pulado -- o CSS do componente não muda por conteúdo de texto, só a interpolação da string muda, então o par de cor medido no estado binário é o mesmo par que renderizaria no estado parcial.

## Auto Run Result

Status: done

**Resumo:** Verificação pura (zero diff de código-fonte) de `/lancamentos`, a tela de maior densidade visual e último item pendente do Epic 9. Todos os elementos únicos desta tela (badges, indicador de parcela, formulário de divisão, ícones de categoria) confirmados com contraste WCAG AA adequado na nova paleta. **EPIC 9 CONCLUÍDO: 3/3 stories done (9.1 tokens+chrome+dashboard, 9.2 telas simples, 9.3 lançamentos)** -- redesign "Fintech Vibrante & Escuro" completo em todo o produto.

**Arquivos alterados:** nenhum (código-fonte). `sprint-status.yaml` (epic-9 e 9-3 -> done) + este spec.

**Review findings:** N/A -- sem diff de código, sem dispatch de revisor.

**Verificação:** `npx tsc --noEmit` limpo; `npm run build` limpo; `npm run test:e2e` 84/84 verde, zero diff. Script descartável de verificação removido sem resíduo.

**Riscos residuais:** nenhum novo desta story. Os já registrados em `deferred-work.md` pela Story 9.1 (colisão de cor da paleta fechada em contas com muitas categorias, viewport mobile não verificado, divergência barra-vs-cabeçalho em mês com estornos, etc.) continuam válidos para o produto como um todo.
