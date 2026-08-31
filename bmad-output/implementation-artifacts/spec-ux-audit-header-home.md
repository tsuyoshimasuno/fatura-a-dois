---
title: 'Auditoria UX -- Header/Navegacao + Home (rodada 1)'
type: 'bugfix'
created: '2026-08-30'
status: 'done'
review_loop_iteration: 0
followup_review_recommended: false
context: []
warnings: []
baseline_revision: '85bd9291097c0ddb827b1c6c2f2df193b09d9e43'
final_revision: '787484c3c0bec1619a3ded584f95698501eb2bcf'
---

<intent-contract>

## Intent

**Problem:** A auditoria de UI/UX/IA feita nesta sessao (Artifact "Fatura a Dois UX Audit") encontrou 3 achados no escopo Header/Navegacao + Home: (1) `<html lang="en">` com conteudo 100% pt-BR, (2) o card de resumo do dashboard mistura o total combinado do mes com o aviso "Pendente de revisao (N)" sem hierarquia visual entre as duas informacoes, e (3) risco de a rotulagem do item de nav "Cartoes" nao comunicar que a tela e uma fila de pendencias.

**Approach:** Corrigir o atributo `lang`; dar destaque visual de "atencao" ao aviso de pendencia no dashboard reaproveitando o token/pill `--pending`/`.badge-pending` ja usado na propria sidebar para o mesmo conceito (sem alterar dado, logica ou adicionar CTA nova); investigar o item 3 e decidir com justificativa se algum ajuste minimo de rotulagem em nav.tsx se sustenta sem tocar a pagina /cartoes -- se nao, documentar a decisao de nao mudar nada.

## Boundaries & Constraints

**Always:** Mudanca de hierarquia visual no dashboard usa apenas tokens/classes ja existentes em `app/globals.css` (ex.: `--pending`, `.badge-pending`, `.hint`) -- nunca introduzir cor/token novo. Preservar 100% da logica/dado exibido em `app/(app)/page.tsx` (nenhuma mudanca de calculo, filtro ou link). Escopo restrito a `app/layout.tsx`, `app/(app)/page.tsx` e (se justificado) `app/(app)/_components/nav.tsx` -- nenhum outro arquivo de pagina (lancamentos, cartoes, categorias, parcelas, upload, autenticacao) pode ser tocado nesta rodada.

**Block If:** Nenhum decisao aqui depende de informacao que so o usuario tem -- os 3 achados e o escopo ja vieram definidos pelo usuario a partir da auditoria aprovada.

**Never:** Nao redesenhar a navegacao (sidebar/nav) ou o layout do dashboard alem do ajuste pontual descrito. Nao adicionar uma segunda CTA/link concorrente no card de resumo. Nao tocar `components/ui/sidebar.tsx` a menos que o item 3 exija (investigar primeiro; se a conclusao for "sem mudanca", nao editar o arquivo). Nao tocar nenhuma pagina fora do escopo (lancamentos, cartoes, categorias, parcelas, upload, login/esqueci-senha/redefinir-senha).

</intent-contract>

## Code Map

- `app/layout.tsx` -- linha 26, `<html lang="en">` a corrigir para `lang="pt-BR"`.
- `app/(app)/page.tsx` -- linhas 140-145, bloco condicional `resumo.pendentes.itens.length > 0` que renderiza o aviso de pendencia dentro do card de resumo combinado.
- `app/globals.css` -- linhas ~491-505 (`.badge-pending`, usa `var(--pending)`) e `.hint` (~1194-1197): tokens/classes existentes a reaproveitar, sem criar novos.
- `app/(app)/_components/nav.tsx` -- array `LINKS` (linhas 27-33) e item `Cartoes`; investigar item 3, editar somente se justificado.

## Tasks & Acceptance

**Execution:**
- [x] `app/layout.tsx` -- trocar `lang="en"` por `lang="pt-BR"` no elemento `<html>` -- corrige idioma declarado para bater com o conteudo real (pt-BR), relevante para leitores de tela.
- [x] `app/(app)/page.tsx` -- no bloco do aviso "Pendente de revisao" (~linhas 140-145), dar destaque visual de atencao reaproveitando `.badge-pending`/`var(--pending)` (ex.: um pill com a contagem, no mesmo padrao ja usado em `nav.tsx` para pendentes de cartao/lancamento) para diferenciar esse aviso de um hint neutro, mantendo o total do card como informacao primaria (CardTitle, inalterado) e sem adicionar link/CTA novo -- resolve a falta de hierarquia visual apontada na auditoria.
- [x] `app/(app)/_components/nav.tsx` -- investigar se a rotulagem do item "Cartoes" precisa de ajuste minimo para comunicar que a tela e uma fila de pendencias; SE a conclusao for que nenhuma mudanca no nivel de nav se justifica sem tocar a pagina /cartoes (fora de escopo), nao editar o arquivo e registrar a decisao e o motivo no Design Notes deste spec.

**Acceptance Criteria:**
- Given a pagina inicial e servida com qualquer conteudo, when o HTML e inspecionado, then o elemento `<html>` tem `lang="pt-BR"`.
- Given o dashboard mostra o card de resumo combinado do mes com `resumo.pendentes.itens.length > 0`, when a pagina renderiza, then o total combinado continua sendo a informacao com maior destaque visual (CardTitle) e o aviso de pendencia aparece com um sinal visual de atencao (reaproveitando `--pending`/`.badge-pending`), sem nenhum link ou CTA novo alem do "Ver gastos →" ja existente.
- Given `resumo.pendentes.itens.length === 0`, when a pagina renderiza, then o bloco de aviso de pendencia continua nao sendo exibido (comportamento condicional preservado).
- Given o item de nav "Cartoes" foi investigado, when a rodada termina, then o spec documenta explicitamente a decisao tomada (mudar ou nao) e o motivo.

## Design Notes

O aviso de pendencia no dashboard hoje usa `<p className="hint">` (mesma classe usada para o hint neutro de parcelas do card seguinte) -- visualmente identico a uma informacao neutra, apesar de ser um aviso de algo incompleto. A app ja tem um vocabulario visual dedicado para "contagem que precisa de atencao": `.badge-pending` (pill com `background: var(--pending)`), usado em `nav.tsx` para os badges de cartoes/lancamentos pendentes ao lado dos itens de menu. Reaproveitar esse mesmo pill (reposicionado, com `margin-right` em vez do `margin-left` usado em nav.tsx) para a contagem de "pendente(s) de revisao" no dashboard cria hierarquia visual sem inventar um token novo e sem competir com a CTA principal do card.

Para o item 3 (rotulagem de "Cartoes"): `nav.tsx` ja exibe um `badge-pending` com a contagem de `pendentesCartoes` ao lado do proprio item de nav quando ha pendencias (linhas ~214-218 e ~358-362) -- ou seja, o sinal "isto tem itens pendentes" ja existe na propria nav, de forma consistente com o ajuste do item 2 acima. Renomear o rotulo "Cartoes" (ex. para "Cartoes pendentes") mudaria o significado do item para quando a fila estiver vazia (ele continua sendo o unico ponto de entrada para mapear cartao, nao so para "pendencias") e arriscaria reduzir reconhecimento/wayfinding de um item ja estabelecido -- mudanca desproporcional ao ganho, dado que o sinal de pendencia ja existe via badge. Conclusao confirmada durante a implementacao: mantido o rotulo "Cartoes" sem alteracao em `nav.tsx`. Motivo: o badge `.badge-pending` ja aparece ao lado do item quando `pendentesCartoes > 0` (linhas ~214-218 no painel mobile, ~358-362 na sidebar desktop), entregando o sinal "isto tem itens pendentes" sem depender do texto do rotulo -- consistente com o ajuste do item 2 acima, que usa o mesmo pill para o mesmo proposito. Renomear o rotulo fixo (ex. "Cartoes pendentes") ficaria incorreto quando a fila estiver vazia, ja que o item continua sendo o unico ponto de entrada para mapear cartao (nao so para tratar pendencias) -- mudanca desproporcional ao ganho, dado que o sinal ja existe via badge. Nenhuma linha de `nav.tsx` foi alterada nesta rodada.

## Verification

**Commands:**
- `npm run lint` -- expected: sem novos erros/warnings introduzidos pelas mudancas.

**Manual checks (if no CLI):**
- Ler o HTML renderizado de `/` (ou o componente) e confirmar `<html lang="pt-BR">`.
- Ler o JSX final do card de resumo em `app/(app)/page.tsx` e confirmar que o total continua em `CardTitle` inalterado e que o aviso de pendencia usa o pill `--pending`/`.badge-pending`, sem CTA nova.
- Confirmar que nenhum arquivo fora de `app/layout.tsx`, `app/(app)/page.tsx` e (se aplicavel) `app/(app)/_components/nav.tsx` foi alterado.

## Review Triage Log

### 2026-08-30 — Review pass
- intent_gap: 0
- bad_spec: 0
- patch: 2 (high 1, medium 1, low 0)
- defer: 2 (medium 2)
- reject: 9 (low 9)
- addressed_findings:
  - `[high]` `[patch]` JSX whitespace collapsing left no space between the `.badge-pending` count and "Pendente de revisão" (`</span>` immediately followed by text on the next line with only indentation between them, same gotcha already guarded elsewhere in the same file via `{' '}`) -- fixed by adding `{' '}` after the closing `</span>` in `app/(app)/page.tsx`.
  - `[medium]` `[patch]` The badge's `aria-label` ("N pendente(s) de revisão") duplicated "de revisão" already present in the adjacent sentence, causing a screen reader to announce the phrase twice back-to-back -- fixed by shortening the `aria-label` to "N pendente(s)", matching the exact wording convention already used for the same pattern in `nav.tsx`.
  - `[medium]` `[defer]` Second, more prominent usage of `.badge-pending`'s known-insufficient contrast (~3.27:1) added to the homepage -- pre-existing, documented, accepted baseline (not this story's bug), logged to `deferred-work.md` for whoever revisits `--pending` contrast.
  - `[medium]` `[defer]` No new automated test coverage for the `lang="pt-BR"` fix or the new dashboard badge usage, despite existing structural/contrast e2e suites that could cover both -- logged to `deferred-work.md`; out of scope for this small/cosmetic-adjustment round.

## Auto Run Result

**Summary:** Corrigido `<html lang="en">` para `lang="pt-BR"`; dado destaque visual de atenção ao aviso "Pendente de revisão" no card de resumo do dashboard, reaproveitando o pill `.badge-pending`/`var(--pending)` já usado em `nav.tsx`; investigado o rótulo "Cartões" na nav e decidido, com justificativa, não alterá-lo (o badge de pendência já sinaliza a fila).

**Files changed:**
- `app/layout.tsx` -- `lang="en"` -> `lang="pt-BR"`.
- `app/(app)/page.tsx` -- pill `.badge-pending` reposicionado antes do texto "Pendente de revisão", com correção de espaçamento JSX e `aria-label` simplificado (achados do review).
- `app/(app)/_components/nav.tsx` -- não alterado (decisão documentada).

**Review findings breakdown:** 2 patches aplicados (espaço ausente entre pill e texto; aria-label duplicando "de revisão"), 2 itens deferidos (superfície de contraste conhecido aumentada; falta de cobertura de teste nova), 9 rejeitados (nitpicks de estilo/comentário, convenções já existentes no código, riscos hipotéticos de baixa probabilidade já presentes no mesmo padrão usado em `nav.tsx`).

**Follow-up review recommendation:** false -- mudança pequena e localizada (2 patches de baixo/médio risco, sem mudança de lógica/dados/API), já revisada nesta mesma passada.

**Verification performed:** `npm run lint` sem novos erros/warnings nos 2 arquivos tocados (confirmado via grep -- todos os 1269 problemas pré-existentes vêm de `ds-bundle/_ds_bundle.js` vendorizado, `.ds-sync/*` e `postcss.config.mjs`, não relacionados). Diff lido linha a linha confirmando escopo (só os 2 arquivos previstos tocados, `nav.tsx` intacto).

**Residual risks:** Gap de contraste pré-existente de `.badge-pending` (~3.27:1) agora aparece 2x na home em vez de só na nav -- aceito como débito já conhecido (ver `deferred-work.md`). Sem cobertura de teste automatizado nova para os 2 achados desta rodada -- também registrado em `deferred-work.md`.
