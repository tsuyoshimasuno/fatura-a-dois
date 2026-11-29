# Meio a Meio Tasks

## Execution Protocol (MANDATORY -- do not skip)

Implement these tasks with the `tlc-spec-driven` skill: **activate it by name and follow its Execute flow and Critical Rules.** Do not search for skill files by filesystem path. The skill is the source of truth for the full flow (per-task cycle, sub-agent delegation, the walk, check_proofs, the Verifier and the screens sub-agent).

**If the skill cannot be activated, STOP and tell the user - do not proceed without it.**

---

**Design**: `.specs/features/meio-a-meio/design.md`
**Status**: Approved
**Approved**: 2026-11-28 - user: "ok para tudo"
**Build**: `npm run build; npx tsc --noEmit; npx eslint app components lib server db scripts e2e`
**Run unit**: `npx vitest run lib/meio-a-meio --reporter=verbose`
**Run integ**: `npx vitest run --config vitest.integration.config.ts --reporter=verbose`
**Run e2e**: `npx playwright test e2e/meio-a-meio --reporter=list`

---

## Test Coverage Matrix

> Generated from codebase, project guidelines, and spec - confirm before Execute. Guidelines found: none - strong defaults applied. Samples: `e2e/structural/app.spec.ts`, `e2e/structural/auth.spec.ts`, `e2e/contrast/contrast.spec.ts`, `e2e/visual/visual.spec.ts` (Playwright, list reporter, one worker). The repo has no unit or integration runner. Vitest is added in T1.

| Code Layer | Required Test Type | Coverage Expectation | Location Pattern | Run Command |
| ---------- | ------------------ | -------------------- | ---------------- | ----------- |
| Pure rules (`lib/meio-a-meio/*`) | unit | All branches; 1:1 to spec ACs; every listed edge case | `lib/meio-a-meio/*.test.ts` | `npx vitest run lib/meio-a-meio --reporter=verbose` |
| Server functions and scripts touching Postgres (`server/**`, `scripts/*.ts`) | integration | Key query paths + every error path in the spec, against the test project | `server/**/*.integ.test.ts`, `scripts/*.integ.test.ts` | `npx vitest run --config vitest.integration.config.ts --reporter=verbose` |
| Pages and their interactions (`app/(app)/**`) | e2e | Every screen in scope: happy path + listed edge cases + error paths, plus the capture picture | `e2e/meio-a-meio/*.spec.ts` | `npx playwright test e2e/meio-a-meio --reporter=list` |
| Presentational components (`components/meio-a-meio/*`, `components/ui/*`) | none | Build gate only. Their behaviour is proven on the screens that render them, and their rules live in `lib/meio-a-meio` | - | build gate only |
| Schema, migrations, CSS, config | none | Build gate only | - | build gate only |

## Gate Check Commands

> Generated from codebase - confirm before Execute.

| Gate Level | When to Use | Command |
| ---------- | ----------- | ------- |
| Quick | After tasks with unit tests only | `npx vitest run lib/meio-a-meio` |
| Full | After tasks with integration or e2e tests | `npx vitest run lib/meio-a-meio; npx vitest run --config vitest.integration.config.ts; npx playwright test e2e/meio-a-meio` |
| Build | After phase completion or config/schema-only tasks | `npm run build; npx tsc --noEmit; npx eslint app components lib server db scripts e2e; npx vitest run lib/meio-a-meio` |

**Precondition for Phase 1:** the user creates a separate Supabase project and saves its keys in `.env.test.local` (same variables as `.env.example`). T2 refuses to start without it. Production is never used by any test.

---

## Execution Plan

### Phase 1: Test harness and data foundation

```
T1 → T2 → T3 → T4 → T5
```

### Phase 2: Pure rules

```
T6 → T7 → T8 → T9 → T10 → T11 → T12 → T13
```

### Phase 3: Server functions

```
T14 → T15 → T16 → T17 → T18 → T19 → T20
```

### Phase 4: Visual system and shared UI

```
T21 → T22 → T23 → T24 → T25 → T26
```

### Phase 5: Screens

```
T27 → T28 → T29 → T30 → T31 → T32 → T33
```

---

## Task Breakdown

### T1: Add Vitest with unit and integration configs ✅

**What**: Install Vitest and `vite-tsconfig-paths`, add `vitest.config.ts` for unit tests and `vitest.integration.config.ts` that loads `.env.test.local`, plus a sanity test.
**Where**: `vitest.config.ts`
**Depends on**: None
**Reuses**: `tsconfig.json` paths
**Requirement**: none (harness for every check)

**Done when**:

- [x] `npx vitest run lib/meio-a-meio` runs and reports 1 passing sanity test
- [x] `vitest.integration.config.ts` exits with a clear message when `.env.test.local` is missing
- [x] Gate check passes: build gate

**Tests**: none
**Gate**: build

**Commit**: `test: adiciona Vitest com configs de unidade e integração`

---

### T2: Point Playwright at the test project ✅

**What**: Add `scripts/dev-test.mts` (loads `.env.test.local`, refuses without it, runs `next dev -p 3100`). Point `playwright.config.ts` at port 3100. Make the fixture sign in programmatically with the test accounts.
**Where**: `scripts/dev-test.mts`
**Depends on**: T1
**Reuses**: `e2e/fixtures/auth.ts`, `scripts/provision-accounts.ts`
**Requirement**: none (harness)

**Done when**:

- [x] `npx playwright test e2e/structural/auth.spec.ts` passes against the test project
- [x] Without `.env.test.local`, the run stops with "Crie .env.test.local com as chaves do projeto Supabase de teste."
- [x] Gate check passes: full gate

**Tests**: e2e
**Gate**: full

**Commit**: `test: e2e roda contra o projeto Supabase de teste`

---

### T3: Migration 0013 (perfil table, icone_revisar) ✅

**What**: Add the `perfil` table and the `categoria.icone_revisar` column to the schema, generate migration `0013`, and apply it to the test project.
**Where**: `db/schema/index.ts`
**Depends on**: T2
**Reuses**: existing schema conventions
**Requirement**: PES-06, CAT-17, TEMA-03

**Done when**:

- [x] `npx drizzle-kit generate` produces `0013_*.sql` with the table and the column
- [x] Migration applied to the test project only
- [x] Gate check passes: build gate

**Tests**: none
**Gate**: build

**Commit**: `feat(db): tabela perfil e coluna icone_revisar`

---

### T4: Seed for the test project ✅

**What**: `e2e/seed/seed.ts` resets the test data and seeds the current competência: two profiles (Tsuyoshi azul, Milena rosa), owned, divided and ownerless lançamentos, a refund, a pending card, a rejected card, a 10-installment purchase, and categories with icons, one flagged "revisar".
**Where**: `e2e/seed/seed.ts`
**Depends on**: T3
**Reuses**: `db/schema`, `scripts/provision-accounts.ts`
**Requirement**: test data for every e2e check

**Done when**:

- [x] Running the seed twice yields the same rows (idempotent)
- [x] It refuses to run when `DATABASE_URL` is not from `.env.test.local`
- [x] An integration test asserts the seeded counts
- [x] Gate check passes: full gate

**Tests**: integration
**Gate**: full

**Commit**: `test: seed determinístico do projeto de teste`

---

### T5: obterPessoas and provision-perfis ✅

**What**: `server/perfil/perfil.ts` exposes `obterPessoas()` (name, colour, initial, blue first). `scripts/provision-perfis.ts` upserts a profile by e-mail.
**Where**: `server/perfil/perfil.ts`
**Depends on**: T4
**Reuses**: `listarContasCasal`, `primeiroNome`
**Requirement**: PES-01, PES-06

**Done when**:

- [x] Integration tests: names and colours come from `perfil`, blue first
- [x] Gate check passes: full gate

**Tests**: integration
**Gate**: full

**Commit**: `feat(perfil): pessoas com nome e cor da conta`

---

### T6: Icon library and sugerirIcone ✅

**What**: `lib/meio-a-meio/icones.ts`: the 24 icons with labels and keywords in library order, and `sugerirIcone(nome, usados)`.
**Where**: `lib/meio-a-meio/icones.ts`
**Depends on**: None (Phase 1 complete)
**Reuses**: keyword list from `captures/meio-a-meio.html`
**Requirement**: CAT-02, CAT-03, CAT-04, CAT-05, CAT-06

**Done when**:

- [x] Unit tests 1:1 for CAT-02 to CAT-06, accent and case insensitive
- [x] Gate check passes: quick gate

**Tests**: unit
**Gate**: quick

**Commit**: `feat(categorias): biblioteca de 24 ícones e sugestão pelo nome`

---

### T7: Icon migration planner ✅

**What**: Add `CHAVE_LEGADA` and `planejarMigracaoIcones(categorias)` to `lib/meio-a-meio/icones.ts`.
**Where**: `lib/meio-a-meio/icones.ts` (modify)
**Depends on**: T6
**Reuses**: `sugerirIcone`
**Requirement**: CAT-16, CAT-17, CAT-18

**Done when**:

- [x] Unit tests: legacy mapping, a shared icon resolved by creation order, the free-icon fallback flags `revisar`, and a second plan changes nothing
- [x] Gate check passes: quick gate

**Tests**: unit
**Gate**: quick

**Commit**: `feat(categorias): plano de migração dos ícones`

---

### T8: Split rules ✅

**What**: `lib/meio-a-meio/divisao.ts`: `percentuais`, `aplicarPreset`, `validarValorDivisao`.
**Where**: `lib/meio-a-meio/divisao.ts`
**Depends on**: T7
**Reuses**: none
**Requirement**: INI-02, LAN-06, LAN-08, PAR-09, EDGE-01

**Done when**:

- [x] Unit tests: rounding sums to 100, 0/0 case, each preset, bounds and the exact message
- [x] Gate check passes: quick gate

**Tests**: unit
**Gate**: quick

**Commit**: `feat(divisao): regras de percentual, atalhos e validação`

---

### T9: Lançamentos filter and grouping ✅

**What**: `lib/meio-a-meio/lancamentos.ts`: `filtrarLancamentos` (person, divided, ownerless, category) lifted from `lancamentos-view.tsx`, and `agruparPorDia`.
**Where**: `lib/meio-a-meio/lancamentos.ts`
**Depends on**: T8
**Reuses**: `app/(app)/lancamentos/_components/lancamentos-view.tsx:102-135`
**Requirement**: LAN-02, LAN-03, LAN-04

**Done when**:

- [x] Unit tests reproduce today's person rule (share-based) and cover "Divididos" and "Sem dono"
- [x] Gate check passes: quick gate

**Tests**: unit
**Gate**: quick

**Commit**: `feat(lancamentos): filtros por pessoa, divididos e sem dono testáveis`

---

### T10: Home rules ✅

**What**: `lib/meio-a-meio/resumo.ts`: `topCategorias(pessoa, 3)` and `estadoInicio({totalLancamentos, pendentesCartoes})`.
**Where**: `lib/meio-a-meio/resumo.ts`
**Depends on**: T9
**Reuses**: `CategoriaResumo` type
**Requirement**: INI-01, INI-04, INI-05

**Done when**:

- [x] Unit tests: ordering, fewer than 3 categories, each home state
- [x] Gate check passes: quick gate

**Tests**: unit
**Gate**: quick

**Commit**: `feat(inicio): regras de top categorias e estado da tela`

---

### T11: Installment projection by person ✅

**What**: `lib/meio-a-meio/parcelas.ts`: `projetarPorPessoa(competencias, donoPorCartao, pessoas)` and `alturasBarras(totais, alturaMax)`.
**Where**: `lib/meio-a-meio/parcelas.ts`
**Depends on**: T10
**Reuses**: `CompetenciaProjetada` type
**Requirement**: PAR-02, PAR-03

**Done when**:

- [x] Unit tests: undivided goes to the owner, divided splits by the inherited amount, the amount is capped at the installment, and bars are proportional to the max
- [x] Gate check passes: quick gate

**Tests**: unit
**Gate**: quick

**Commit**: `feat(parcelas): projeção por pessoa`

---

### T12: Display-name rule ✅

**What**: `lib/meio-a-meio/pessoas.ts`: `nomeExibicao(perfil, email)` and `inicial(nome)`.
**Where**: `lib/meio-a-meio/pessoas.ts`
**Depends on**: T11
**Reuses**: `primeiroNome`
**Requirement**: PES-07

**Done when**:

- [x] Unit tests: a saved name wins, and the fallback uses `primeiroNome`
- [x] Gate check passes: quick gate

**Tests**: unit
**Gate**: quick

**Commit**: `feat(perfil): regra de nome de exibição`

---

### T13: Theme resolution rule ✅

**What**: `lib/meio-a-meio/tema.ts`: `resolverTema(cookie, salvo)`.
**Where**: `lib/meio-a-meio/tema.ts`
**Depends on**: T12
**Reuses**: none
**Requirement**: TEMA-04

**Done when**:

- [x] Unit tests: cookie wins, saved next, null means "follow the device"
- [x] Gate check passes: quick gate

**Tests**: unit
**Gate**: quick

**Commit**: `feat(tema): regra de resolução do tema`

---

### T14: Category icon backfill and migration 0014 ✅

**What**: `scripts/migrar-icones-categorias.ts` applies `planejarMigracaoIcones` in one transaction. Then generate migration `0014` (unique index on the active category's icon, `icone` NOT NULL) and apply both to the test project.
**Where**: `scripts/migrar-icones-categorias.ts`
**Depends on**: None (Phase 2 complete)
**Reuses**: `planejarMigracaoIcones`
**Requirement**: CAT-16, CAT-17, CAT-18

**Done when**:

- [x] Integration test: seeded duplicates and nulls become unique, flagged rows get `icone_revisar`, and a second run changes nothing
- [x] Gate check passes: full gate

**Tests**: integration
**Gate**: full

**Commit**: `feat(categorias): migração de ícones únicos e obrigatórios`

---

### T15: Category create/edit validation ✅

**What**: `criarCategoria`/`editarCategoria` require a known, unused icon, cap active categories at 24, and map `23505` to the CAT-14 message.
**Where**: `server/categorizacao/gerenciar-categorias.ts` (modify)
**Depends on**: T14
**Reuses**: `ICONES` from T6
**Requirement**: CAT-13, CAT-14, CAT-15

**Done when**:

- [x] Integration tests for each rejection and its exact message
- [x] Gate check passes: full gate

**Tests**: integration
**Gate**: full

**Commit**: `feat(categorias): ícone obrigatório, único e limite de 24`

---

### T16: listarCategoriasComUso ✅

**What**: Per category: icon, `revisar`, lançamento count and each person's amount in a competência.
**Where**: `server/categorizacao/listar-categorias-com-uso.ts`
**Depends on**: T15
**Reuses**: `obterResumoGastos` query patterns
**Requirement**: CAT-01, EDGE-02

**Done when**:

- [x] Integration tests against the seed, including a category with no lançamento
- [x] Gate check passes: full gate

**Tests**: integration
**Gate**: full

**Commit**: `feat(categorias): uso por categoria e por pessoa`

---

### T17: Card listings with details ✅

**What**: `listarCartoesPendentes` gains competência, count, sum and first use. Add `listarCartoesAtribuidos(ano, mes)`.
**Where**: `server/ingestao/mapear-cartao.ts` (modify)
**Depends on**: T16
**Reuses**: existing queries
**Requirement**: CAR-02, CAR-05, EDGE-03

**Done when**:

- [x] Integration tests against the seed, including a person with no card
- [x] Gate check passes: full gate

**Tests**: integration
**Gate**: full

**Commit**: `feat(cartoes): detalhes de pendentes e lista de atribuídos`

---

### T18: trocarDonoCartao ✅

**What**: Moves an assigned card to the other account in a transaction, and returns "Falha ao trocar o dono do cartão." on failure.
**Where**: `server/ingestao/trocar-dono-cartao.ts`
**Depends on**: T17
**Reuses**: `mapearCartao` validation
**Requirement**: CAR-07, CAR-09

**Done when**:

- [x] Integration tests: lançamentos of past months follow the card, and an invalid card id yields the message
- [x] Gate check passes: full gate

**Tests**: integration
**Gate**: full

**Commit**: `feat(cartoes): trocar dono do cartão`

---

### T19: Divide an installment purchase ✅

**What**: `dividirCompraParcelada` and `removerDivisaoCompra` act on the purchase's latest imported installment.
**Where**: `server/parcelas/dividir-compra.ts`
**Depends on**: T18
**Reuses**: `dividirLancamento`, `removerDivisao`, `obterDivisaoHerdadaDaCompra`
**Requirement**: PAR-05, PAR-06, PAR-07

**Done when**:

- [x] Integration tests: earlier installments stay unchanged, the inherited division is visible to the next import, and removal clears it
- [x] Gate check passes: full gate

**Tests**: integration
**Gate**: full

**Commit**: `feat(parcelas): dividir compra parcelada`

---

### T20: salvarTema ✅

**What**: A server action that saves `perfil.tema` and sets the `tema` cookie.
**Where**: `server/perfil/salvar-tema.ts`
**Depends on**: T19
**Reuses**: `server/perfil/perfil.ts`
**Requirement**: TEMA-03

**Done when**:

- [x] Integration test: a saved theme is read back for the account
- [x] Gate check passes: full gate

**Tests**: integration
**Gate**: full

**Commit**: `feat(tema): salvar tema na conta`

---

### T21: Meio a Meio tokens and fonts ✅

**What**: Rewrite `app/globals.css` tokens for light (`:root`), dark (`.dark`) and the device fallback, and switch fonts to Bricolage Grotesque and Figtree.
**Where**: `app/globals.css`
**Depends on**: None (Phase 3 complete)
**Reuses**: `@custom-variant dark`
**Requirement**: TEMA-01, PES-01

**Done when**:

- [x] Tokens match the capture's palette for both themes
- [x] Gate check passes: build gate

**Tests**: none
**Gate**: build

**Commit**: `feat(tema): tokens Meio a Meio claro e escuro`

---

### T22: Theme first paint in the layout ✅

**What**: `app/layout.tsx` reads the cookie or the saved theme and stamps `<html class>`, or injects the inline `prefers-color-scheme` script.
**Where**: `app/layout.tsx`
**Depends on**: T21
**Reuses**: `resolverTema`
**Requirement**: TEMA-04, TEMA-07

**Done when**:

- [x] E2E: the SSR HTML carries the saved class, and a device in dark mode with no saved theme renders dark
- [x] Gate check passes: full gate

**Tests**: e2e
**Gate**: full

**Commit**: `feat(tema): primeira pintura sem piscar`

---

### T23: Person and category markers ✅

**What**: `components/meio-a-meio/marcadores.tsx`: `PersonMarker`, `BrandMark`, `CategoryTile` and the 24 icon SVGs.
**Where**: `components/meio-a-meio/marcadores.tsx`
**Depends on**: T22
**Reuses**: SVG conventions from `lib/categoria-icones.tsx`
**Requirement**: PES-02, PES-03, PES-04, PES-05, LAN-11

**Done when**:

- [x] Components match `captures/pecas-claro.png` and `captures/pecas-escuro.png`
- [x] Gate check passes: build gate

**Tests**: none
**Gate**: build

**Commit**: `feat(ui): marcadores de pessoa e categoria`

---

### T24: SplitBar and SplitEditor ✅

**What**: `components/meio-a-meio/divisao.tsx`: a horizontal and vertical split bar, and the split editor with presets, exact amount, remove and save.
**Where**: `components/meio-a-meio/divisao.tsx`
**Depends on**: T23
**Reuses**: `aplicarPreset`, `validarValorDivisao`
**Requirement**: INI-01, LAN-05, PAR-04

**Done when**:

- [x] Editor states match `captures/lancamentos-claro.png` plus the exact-amount field (AD-001)
- [x] Gate check passes: build gate

**Tests**: none
**Gate**: build

**Commit**: `feat(ui): barra e editor de divisão`

---

### T25: IconPicker with live suggestion ✅

**What**: `components/meio-a-meio/icon-picker.tsx`: a grid of 24, disabled used icons, live suggestion messages, and manual pick that stops suggestions.
**Where**: `components/meio-a-meio/icon-picker.tsx`
**Depends on**: T24
**Reuses**: `sugerirIcone`
**Requirement**: CAT-03, CAT-07, CAT-08

**Done when**:

- [x] Matches the picker in `captures/categorias-claro.png`
- [x] Gate check passes: build gate

**Tests**: none
**Gate**: build

**Commit**: `feat(ui): seletor de ícone com sugestão automática`

---

### T26: Top bar, tab bar, mobile header and theme toggle ✅

**What**: `components/meio-a-meio/navegacao.tsx` replaces `nav.tsx` and the sidebar in `app/(app)/layout.tsx`: desktop top bar with badges, "Enviar fatura" and the theme toggle, plus the mobile header and bottom tab bar. Update `e2e/structural/app.spec.ts` for the new navigation.
**Where**: `components/meio-a-meio/navegacao.tsx`
**Depends on**: T25
**Reuses**: `nav.tsx` badge logic, `salvarTema`
**Requirement**: TEMA-02, TEMA-03, TEMA-05, ENV-01, ENV-06

**Done when**:

- [x] E2E for TEMA-02, TEMA-03, TEMA-05, ENV-01 and ENV-06 in `e2e/meio-a-meio/navegacao.spec.ts`
- [x] Gate check passes: full gate

**Tests**: e2e
**Gate**: full

**Commit**: `feat(ui): navegação Meio a Meio com troca de tema`

---

### T27: Início ✅

**What**: Rebuild `app/(app)/page.tsx` to the capture: split bar, ownerless notice, top categories, next month's installments, and the alternate states.
**Where**: `app/(app)/page.tsx`
**Depends on**: None (Phase 4 complete)
**Reuses**: `obterResumoGastos`, `percentuais`, `topCategorias`, `estadoInicio`, `obterPessoas`
**Requirement**: INI-01, INI-03, INI-06, INI-07, PES-01, PES-06

**Done when**:

- [x] Builds `.specs/features/meio-a-meio/captures/inicio-claro.png`, `inicio-escuro.png` and `inicio-celular.png`
- [x] E2E for INI-03, PES-01 and PES-06 in `e2e/meio-a-meio/inicio.spec.ts`
- [x] Gate check passes: full gate

**Tests**: e2e
**Gate**: full

**Commit**: `feat(inicio): tela Início Meio a Meio`

---

### T28: Lançamentos ✅

**What**: Rebuild the Lançamentos view and item to the capture: filters, day groups, side summary, markers and the split editor.
**Where**: `app/(app)/lancamentos/_components/lancamentos-view.tsx`
**Depends on**: T27
**Reuses**: `filtrarLancamentos`, `agruparPorDia`, `SplitEditor`, `dividirLancamento`
**Requirement**: LAN-01, LAN-05, LAN-07, LAN-09, LAN-10, LAN-11, PES-02, PES-03, PES-04, EDGE-04

**Done when**:

- [x] Builds `.specs/features/meio-a-meio/captures/lancamentos-claro.png` and `lancamentos-escuro.png`
- [x] E2E for each listed requirement in `e2e/meio-a-meio/lancamentos.spec.ts`
- [x] Gate check passes: full gate

**Tests**: e2e
**Gate**: full

**Commit**: `feat(lancamentos): tela Lançamentos Meio a Meio`

---

### T29: Cartões ✅

**What**: Rebuild Cartões to the capture: pending with "É do/da [pessoa]", assigned cards by person with "Trocar dono" and confirmation, and rejected cards.
**Where**: `app/(app)/cartoes/page.tsx`
**Depends on**: T28
**Reuses**: `listarCartoesPendentes`, `listarCartoesAtribuidos`, `trocarDonoCartao`, `ConfirmDialog`
**Requirement**: CAR-01, CAR-03, CAR-04, CAR-06, CAR-08

**Done when**:

- [x] Builds `.specs/features/meio-a-meio/captures/cartoes-claro.png` and `cartoes-escuro.png`
- [x] E2E for each listed requirement in `e2e/meio-a-meio/cartoes.spec.ts`
- [x] Gate check passes: full gate

**Tests**: e2e
**Gate**: full

**Commit**: `feat(cartoes): tela Cartões com cartões atribuídos`

---

### T30: Categorias ✅

**What**: Rebuild Categorias to the capture: list with icon, count and person shares, "Revise o ícone", and the create and edit forms with the IconPicker.
**Where**: `app/(app)/categorias/page.tsx`
**Depends on**: T29
**Reuses**: `listarCategoriasComUso`, `IconPicker`, `criarCategoria`, `editarCategoria`
**Requirement**: CAT-01, CAT-07, CAT-08, CAT-09, CAT-10, CAT-11, CAT-12, CAT-17

**Done when**:

- [x] Builds `.specs/features/meio-a-meio/captures/categorias-claro.png` and `categorias-escuro.png`
- [x] E2E for each listed requirement in `e2e/meio-a-meio/categorias.spec.ts`
- [x] Gate check passes: full gate

**Tests**: e2e
**Gate**: full

**Commit**: `feat(categorias): tela Categorias com ícones únicos`

---

### T31: Parcelas ✅

**What**: Rebuild Parcelas to the capture: stacked chart by person, purchase list with progress, and "Dividir compra" with the split editor.
**Where**: `app/(app)/parcelas/page.tsx`
**Depends on**: T30
**Reuses**: `projetarParcelasFuturas`, `projetarPorPessoa`, `alturasBarras`, `SplitEditor`, `dividirCompraParcelada`
**Requirement**: PAR-01, PAR-04, PAR-08

**Done when**:

- [x] Builds `.specs/features/meio-a-meio/captures/parcelas-claro.png` and `parcelas-escuro.png`
- [x] E2E for PAR-04 in `e2e/meio-a-meio/parcelas.spec.ts`
- [x] Gate check passes: full gate

**Tests**: e2e
**Gate**: full

**Commit**: `feat(parcelas): tela Parcelas com compra dividida`

---

### T32: Enviar fatura ✅

**What**: Rebuild the upload screen to the capture: month and year selects, a drop zone with the file name, the .xlsx check and the button.
**Where**: `app/(app)/upload/page.tsx`
**Depends on**: T31
**Reuses**: `processarUpload`
**Requirement**: ENV-02, ENV-03, ENV-04, ENV-05

**Done when**:

- [x] Builds `.specs/features/meio-a-meio/captures/enviar-fatura-claro.png` and `enviar-fatura-escuro.png`
- [x] E2E for ENV-03 and ENV-04 in `e2e/meio-a-meio/enviar-fatura.spec.ts`
- [x] Gate check passes: full gate

**Tests**: e2e
**Gate**: full

**Commit**: `feat(upload): tela Enviar fatura Meio a Meio`

---

### T33: Contrast in both themes and new visual baselines ✅

**What**: Run the contrast suite in light and dark, regenerate the visual snapshots on the test project, and delete the obsolete ones.
**Where**: `e2e/contrast/contrast.spec.ts`
**Depends on**: T32
**Reuses**: `e2e/lib/wcag-contrast.ts`
**Requirement**: TEMA-06

**Done when**:

- [x] `TEMA-06` test passes for every screen in both themes
- [x] The visual suite passes with the new baselines
- [x] Gate check passes: build gate plus full gate

**Tests**: e2e
**Gate**: full

**Commit**: `test: contraste nos dois temas e novas referências visuais`

---

## Checks

**C1** - Every screen uses the capture's palette, fonts, pills and 16px corners, light (TEMA-01, AC 1)
Proof: browser captures/pecas-claro.running.png

**C2** - The same pieces in dark (TEMA-01, AC 1)
Proof: browser captures/pecas-escuro.running.png

**C3** - The moon/sun toggle switches the theme without a reload (TEMA-02, AC 2)
Proof: run e2e | ✓ TEMA-02

**C4** - A theme switched on one device opens on another session of the same account (TEMA-03, AC 3)
Proof: run e2e | ✓ TEMA-03

**C5** - With no saved theme, the device's dark setting renders dark (TEMA-04, AC 4)
Proof: run e2e | ✓ TEMA-04

**C6** - A failed theme save keeps the theme and shows "Não foi possível salvar o tema. Ele vale só neste aparelho por enquanto." (TEMA-05, AC 5)
Proof: run e2e | ✓ TEMA-05

**C7** - Every text/background pair is at least 4.5:1, or 3:1 for large text and marks, in both themes (TEMA-06, AC 6)
Proof: run e2e | ✓ TEMA-06

**C8** - The SSR HTML already carries the saved theme class (TEMA-07, AC 7)
Proof: run e2e | ✓ TEMA-07

**C9** - Tsuyoshi renders `#2443d6` and Milena `#d42a6b` in light (PES-01, AC 1)
Proof: run e2e | ✓ PES-01

**C10** - Each lançamento shows its owner's marker with the initial (PES-02, AC 2)
Proof: run e2e | ✓ PES-02

**C11** - A divided lançamento shows the half-blue, half-pink marker (PES-03, AC 3)
Proof: run e2e | ✓ PES-03

**C12** - An ownerless lançamento shows the dashed "?" marker on a hatched row (PES-04, AC 4)
Proof: run e2e | ✓ PES-04

**C13** - The brand mark is the blue/pink pill (PES-05, AC 5)
Proof: browser captures/pecas-claro.running.png

**C14** - Names come from the account: "Tsuyoshi" and "Milena" (PES-06, AC 6)
Proof: run e2e | ✓ PES-06

**C15** - With no saved name, the e-mail-derived name shows (PES-07, AC 7)
Proof: run unit | ✓ PES-07

**C16** - Início in light matches the capture (INI-01, AC 1)
Proof: browser captures/inicio-claro.running.png

**C17** - Início in dark matches the capture (INI-01, AC 1)
Proof: browser captures/inicio-escuro.running.png

**C18** - The split bar halves follow each share, rounded to whole percentages summing to 100 (INI-02, AC 2)
Proof: run unit | ✓ INI-02

**C19** - The ownerless notice shows the count, the sum and "Revisar →" to the filtered list (INI-03, AC 3)
Proof: run e2e | ✓ INI-03

**C20** - With no lançamento in the competência, the home state is "fatura não enviada" (INI-04, AC 4)
Proof: run unit | ✓ INI-04

**C21** - With a pending card, the home state is "cartões pendentes" (INI-05, AC 5)
Proof: run unit | ✓ INI-05

**C22** - On mobile, the split bar is vertical and the navigation is at the bottom (INI-06, AC 6)
Proof: browser captures/inicio-celular.running.png

**C23** - A failed home load shows "Não foi possível carregar o resumo agora. Tente novamente em instantes." (INI-07, AC 7)
Proof: run e2e | ✓ INI-07

**C24** - Lançamentos in light matches the capture (LAN-01, AC 1)
Proof: browser captures/lancamentos-claro.running.png

**C25** - Lançamentos in dark matches the capture (LAN-01, AC 1)
Proof: browser captures/lancamentos-escuro.running.png

**C26** - The person filter keeps lançamentos where that person has a share (LAN-02, AC 2)
Proof: run unit | ✓ LAN-02

**C27** - "Divididos" keeps only divided lançamentos (LAN-03, AC 3)
Proof: run unit | ✓ LAN-03

**C28** - "Sem dono" keeps only ownerless lançamentos and counts them (LAN-04, AC 4)
Proof: run unit | ✓ LAN-04

**C29** - The split editor shows the presets, the exact-amount field, "Remover divisão" and "Salvar divisão" (LAN-05, AC 5)
Proof: run e2e | ✓ LAN-05

**C30** - A preset sets the split to its amount (60/40 of R$ 55,90 gives R$ 33,54) (LAN-06, AC 6)
Proof: run unit | ✓ LAN-06

**C31** - Saving closes the editor and shows the divided marker (LAN-07, AC 7)
Proof: run e2e | ✓ LAN-07

**C32** - An amount at or below zero, or above the value, is refused with the exact message (LAN-08, AC 8)
Proof: run unit | ✓ LAN-08

**C33** - An ownerless lançamento shows "cartão final 4821 ainda sem dono" and "Mapear cartão" (LAN-09, AC 9)
Proof: run e2e | ✓ LAN-09

**C34** - An installment shows "3/10" (LAN-10, AC 10)
Proof: run e2e | ✓ LAN-10

**C35** - Categories show their icon tile, and an uncategorised one shows "Sem categoria" with "?" (LAN-11, AC 11)
Proof: run e2e | ✓ LAN-11

**C36** - Cartões in light matches the capture (CAR-01, AC 1)
Proof: browser captures/cartoes-claro.running.png

**C37** - Cartões in dark matches the capture (CAR-01, AC 1)
Proof: browser captures/cartoes-escuro.running.png

**C38** - A pending card lists its competência, count, sum and first use (CAR-02, AC 2)
Proof: run integ | ✓ CAR-02

**C39** - "É do Tsuyoshi" assigns the card, moves it to his group and shows "Cartão atribuído." (CAR-03, AC 3)
Proof: run e2e | ✓ CAR-03

**C40** - "Não é do casal" lists the card with "Desfazer" (CAR-04, AC 4)
Proof: run e2e | ✓ CAR-04

**C41** - Per person and per card sums cover the current competência (CAR-05, AC 5)
Proof: run integ | ✓ CAR-05

**C42** - "Trocar dono" asks with the exact confirmation text (CAR-06, AC 6)
Proof: run e2e | ✓ CAR-06

**C43** - A confirmed owner change moves the card and every lançamento, past months included (CAR-07, AC 7)
Proof: run integ | ✓ CAR-07

**C44** - With no pending card, "Nenhum cartão pendente de mapeamento." shows (CAR-08, AC 8)
Proof: run e2e | ✓ CAR-08

**C45** - A failed owner change returns "Falha ao trocar o dono do cartão." and leaves the card (CAR-09, AC 9)
Proof: run integ | ✓ CAR-09

**C46** - Categorias in light matches the capture (CAT-01, AC 1)
Proof: browser captures/categorias-claro.running.png

**C47** - Categorias in dark matches the capture (CAT-01, AC 1)
Proof: browser captures/categorias-escuro.running.png

**C48** - The library holds exactly the 24 named icons in order (CAT-02, AC 2)
Proof: run unit | ✓ CAT-02

**C49** - "Pet" suggests the paw, ignoring case and accents ("FARMÁCIA" suggests remédio) (CAT-03, AC 3)
Proof: run unit | ✓ CAT-03

**C50** - A taken match with a free alternative gives the alternative and the message (CAT-04, AC 4)
Proof: run unit | ✓ CAT-04

**C51** - "Uber" with the car taken selects nothing and names its owner (CAT-05, AC 5)
Proof: run unit | ✓ CAT-05

**C52** - A name with no keyword gives "Nenhuma sugestão para esse nome. Escolha um ícone abaixo." (CAT-06, AC 6)
Proof: run unit | ✓ CAT-06

**C53** - Picking an icon stops auto-suggestion until the name is cleared (CAT-07, AC 7)
Proof: run e2e | ✓ CAT-07

**C54** - Used icons are disabled with "Usado por [categoria]" (CAT-08, AC 8)
Proof: run e2e | ✓ CAT-08

**C55** - "Criar" adds the category and shows the creation message (CAT-09, AC 9)
Proof: run e2e | ✓ CAT-09

**C56** - "Criar" with no icon shows "Escolha um ícone para criar a categoria." (CAT-10, AC 10)
Proof: run e2e | ✓ CAT-10

**C57** - "Criar" with an empty name shows "Digite o nome da categoria." (CAT-11, AC 11)
Proof: run e2e | ✓ CAT-11

**C58** - "Criar" with an existing name shows "Já existe uma categoria chamada [nome]." (CAT-12, AC 12)
Proof: run e2e | ✓ CAT-12

**C59** - A 25th category is refused with the limit message (CAT-13, AC 13)
Proof: run integ | ✓ CAT-13

**C60** - A concurrent duplicate icon saves once and returns the CAT-14 message (CAT-14, AC 14)
Proof: run integ | ✓ CAT-14

**C61** - The server rejects a missing, unknown or used icon (CAT-15, AC 15)
Proof: run integ | ✓ CAT-15

**C62** - The migration plan gives each null or duplicate the suggested icon, or the first free one (CAT-16, AC 16)
Proof: run unit | ✓ CAT-16

**C63** - A category given a fallback icon shows "Revise o ícone" (CAT-17, AC 17)
Proof: run e2e | ✓ CAT-17

**C64** - The 7 legacy keys map to their new icons (CAT-18, AC 18)
Proof: run unit | ✓ CAT-18

**C65** - The desktop navigation ends with the "Enviar fatura" pill linking to the upload screen (ENV-01, AC 1)
Proof: run e2e | ✓ ENV-01

**C66** - Enviar fatura in light matches the capture (ENV-02, AC 2)
Proof: browser captures/enviar-fatura-claro.running.png

**C67** - Enviar fatura in dark matches the capture (ENV-02, AC 2)
Proof: browser captures/enviar-fatura-escuro.running.png

**C68** - A picked .xlsx shows its file name (ENV-03, AC 3)
Proof: run e2e | ✓ ENV-03

**C69** - A non-.xlsx file is refused with "Envie a planilha .xlsx exportada do Itaú." (ENV-04, AC 4)
Proof: run e2e | ✓ ENV-04

**C70** - A valid upload imports with today's rules and messages (ENV-05, AC 5)
Proof: run e2e | ✓ ENV-05

**C71** - Below 768px the header shows "Enviar fatura" beside the theme toggle (ENV-06, AC 6)
Proof: run e2e | ✓ ENV-06

**C72** - Parcelas in light matches the capture, with the AD-008 legend (PAR-01, AC 1)
Proof: browser captures/parcelas-claro.running.png

**C73** - Parcelas in dark matches the capture (PAR-01, AC 1)
Proof: browser captures/parcelas-escuro.running.png

**C74** - Future installments split by the inherited division, and the rest goes to the card owner (PAR-02, AC 2)
Proof: run unit | ✓ PAR-02

**C75** - Bar heights are proportional to each competência's total (PAR-03, AC 3)
Proof: run unit | ✓ PAR-03

**C76** - "Dividir compra" opens the split editor with the amount per installment (PAR-04, AC 4)
Proof: run e2e | ✓ PAR-04

**C77** - Dividing a purchase changes only its latest installment (PAR-05, AC 5)
Proof: run integ | ✓ PAR-05

**C78** - The next imported installment inherits the purchase's division, capped at its value (PAR-06, AC 6)
Proof: run integ | ✓ PAR-06

**C79** - Removing a purchase's division clears its latest installment (PAR-07, AC 7)
Proof: run integ | ✓ PAR-07

**C80** - With no ongoing purchase, "Nenhuma compra parcelada em andamento no momento." shows (PAR-08, AC 8)
Proof: run e2e | ✓ PAR-08

**C81** - An amount per installment out of range is refused with the exact message (PAR-09, AC 9)
Proof: run unit | ✓ PAR-09

**C82** - A person with no spending gets 0% and R$ 0,00 (EDGE-01)
Proof: run unit | ✓ EDGE-01

**C83** - A category with no lançamento reports zero use (EDGE-02)
Proof: run integ | ✓ EDGE-02

**C84** - A person with no card gets "Nenhum cartão" (EDGE-03)
Proof: run integ | ✓ EDGE-03

**C85** - A refund row offers no split editor (EDGE-04)
Proof: run e2e | ✓ EDGE-04

**C86** - Saving "Tudo [dono]" removes the division, and on an undivided lançamento changes nothing with no error (LAN-12)
Proof: run e2e | ✓ LAN-12

---

## Handoff

**Settled mid-build:** 2026-11-28. The user accepted the sub-agent batches, one worker per ~7-task batch, run in sequence: "ok para tudo". The user created the test Supabase project and asked me to create `.env.test.local` ("vc consegue criar o arquivo pra mim?"). I created a template; the user pastes the keys.
**Dispatched:** Batch plan: one worker per phase, run in sequence. Batch 1 is Phase 1 (T1-T5), dispatched at HEAD `a2b090d` on 2026-11-28, returned at `7e2c370` with all done. Batch 2 is Phase 2 (T6-T13), dispatched at HEAD `7e2c370`, returned at `8334402` with all done. Batch 3 is Phase 3 (T14-T20), dispatched at HEAD `8334402`, returned at `94f49a3` with all done (seed now inserts the migrated icons; legacy picker keys mapped to new slugs; production rollout order 0013 → `scripts/migrar-icones-categorias.ts --env` → 0014 → deploy). Batch 4 is Phase 4 (T21-T26), dispatched at HEAD `94f49a3`, returned at `b750dfc` with all done (old sidebar removed; contrast suite stale until T33; no pieces-sheet route yet for C1/C2; EDGE-01 zero bar left to T27; vitest must run from a `C:\` cwd and Playwright prints `ok` not `✓` on Windows unless `TERM_PROGRAM=vscode`). Batch 5 is Phase 5 (T27-T33), dispatched at HEAD `b750dfc`, returned at `5473aa9` with T27-T32 done and T33 blocked on contrast in the binding palette; the user decided AD-011, AD-012, AD-013. Batch 5b finishes T33 alone, dispatched at HEAD `5473aa9`, returned uncommitted: AD-011/012 applied, 24 baselines regenerated, blocked on input-outline contrast (user then decided AD-014) and a repeatable TEMA-03 hang (one DB query stalls 37-59s in the second context). Batch 5c resumes T33 in the same worker, at HEAD `5473aa9`, returned at `5862c35` with T33 done and the pool fix `74ae9ed` (TEMA-03 root cause: postgres.js pipelining onto a busy pooler connection). Walk worker (step 9: running pictures and Walked line) dispatched at HEAD `5862c35`, returned at `1b4bc7c`. `check_proofs.py` at `1b4bc7c`: 72 pass, 16 waiting only on the screens judgement. Verifier (validate.md) and screens sub-agent (verify-screens.md) dispatched in parallel at HEAD `1b4bc7c`; both returned (Verifier FAIL: 3 major, 9 minor; screens round 1: 7 match, 8 differ). The user decided AD-015..AD-018 (new LAN-12/C86, D9). Fix worker (one pass over every finding) dispatched at HEAD `1b4bc7c`, returned at `1eb87be` with all 12 findings closed. Round 2: `check_proofs.py` at `1eb87be`, then the screens sub-agent on the `differs` rows only (parcelas, categorias, enviar-fatura, pecas), run in sequence because both use the test DB and port 3100.
**Pieces (C1/C2, C13):** since AD-018, `captures/pecas-*.running.png` is reached at `/dev/pecas` (signed in, not-found in production and on Vercel), which draws the sheet with the real components of `components/meio-a-meio/`. Before AD-018 it was proved by two running pages at 1080px on the seed (`npx tsx e2e/seed/seed.ts`, signed in as the Tsuyoshi test account, theme by the moon/sun toggle): Lançamentos shows the four person markers (T on Pão de Açúcar, M on Drogasil, half-and-half on Restaurante Sabor, dashed ? on Posto Shell) and the category tags with icons plus "Sem categoria" (Netflix); Cartões shows the pill buttons "É do Tsuyoshi" (blue), "É da Milena" (pink) and "Não é do casal" (outline), and Categorias > Editar shows "Salvar" (ink) and "Cancelar" (outline). The brand pill is in the top bar of every page.
**Walked:** 2026-11-28 at HEAD `5862c35`, app on the TEST project only (`node scripts/dev-test.mts`, port 3100, `.env.test.local` ref `pbhytylezamexxluuhut`), data from `npx tsx e2e/seed/seed-walk.ts` (wipes the test DB and builds the current competência like the captures: 142 lançamentos, cards 1102 and 7730 of Tsuyoshi, 5519 of Milena, pending 4821 with 4 ownerless lançamentos summing R$ 318,90, 0042 marked "não é do casal", 8 categories Mercado/Casa/Transporte/Restaurantes/Saúde/Lazer/Roupas/Esporte with their own icons, 5 ongoing installment purchases Fast Shop 5/12, Clínica Sorriso 6/8 divided, Magazine Luiza 3/10, Zara 1/4, Decathlon 2/3; account theme unset; run `npx tsx e2e/seed/seed.ts` again before the e2e suite), signed in through `/login` as `tsuyoshi.teste@fatura-a-dois.test` with `E2E_SENHA_TESTE`, Playwright Chromium clicks at device scale 1. Stories: **themes** - the moon toggle switched the open page to dark with no reload, a fresh browser context signing in again opened dark (saved on the account), the sun toggle brought light back; **person colours** - Lançamentos showed T on Pão de Açúcar, the half blue/pink marker on Netflix, M on Uber and the dashed ? on the hatched PAG*JOSEFA LTDA row with "cartão final 4821 ainda sem dono" and "Mapear cartão"; **Início** - with 4821 pending it showed the month total, the "1 cartão(ões) pendente(s) de mapeamento" notice in place of the bar (D7), the ownerless notice "4 lançamentos sem dono, somando R$ 318,90…" with "Revisar →", each person's top 3 and "Dezembro já começa com parcelas comprometidas R$ 1.240,00"; after assigning 4821 it showed the split bar (vertical at phone width, with the bottom tab bar); **Cartões** - "É do Tsuyoshi" on 4821 gave the toast "Cartão atribuído.", moved it into Cartões do Tsuyoshi and showed "Nenhum cartão pendente de mapeamento."; "Trocar dono" on 4821 asked "Todos os lançamentos do cartão final 4821, inclusive de meses anteriores, passarão para Milena.", confirming moved it to Cartões da Milena and the Milena filter on Lançamentos then listed PAG*JOSEFA LTDA; **Lançamentos** - "Dividir" on Pão de Açúcar, "60/40" set the bar to Tsuyoshi R$ 187,47 / Milena R$ 124,98 and the field to 124,98, "Salvar divisão" closed the editor (about 1.8 s) and the row moved to the divided marker; on Uber 999 kept the editor open with "O valor da divisão deve ser maior que zero e no máximo R$ 38,90.", 10,00 set the bar to R$ 10,00 / R$ 28,90 and saved; "Divididos" then listed Pão de Açúcar, Netflix, Uber and Clínica Sorriso; **Categorias** - typing "Padaria" selected café with "Sugerido pelo nome: café", "Criar" gave "Categoria Padaria criada com o ícone de café.", then typing "Padoca" showed "O ícone de café já é da categoria Padaria. Escolha outro abaixo." and café was disabled as "Usado por Padaria"; **Parcelas** - clicking the Fast Shop row (the purchase opens "Dividir compra", AD-016; no link per row), "50/50" set R$ 194,50 each, "Salvar divisão" turned its marker and paid-installment dots half blue/half pink and re-split the chart (totals 1.240,00 / 1.130,00 / 770,00 / 638,90 unchanged); the import of a next bill (PAR-06) was not walked, there is no real Itaú .xlsx on the test project; **Enviar fatura** - picking a .csv showed "Envie a planilha .xlsx exportada do Itaú.", picking `fatura-itau-nov-2026.xlsx` showed the file name with "Arraste outra planilha para trocar" (not submitted). Pictures (each taken in a browser viewport at the capture's pixel size, scale 1, never resized; light = account theme unset after the seed, or the sun toggle; dark = the moon toggle in the top bar, saved on the account), all on a fresh `seed-walk.ts` with no other click unless stated: `inicio-claro/escuro.running.png` - `/`, 1080x655, 4821 still pending so the D7 state; `lancamentos-claro/escuro.running.png` - `/lancamentos`, 1080x856, click the name "Netflix" on Sábado 28 to open its split editor (its saved 50/50 shows R$ 27,95 each); `cartoes-claro/escuro.running.png` - `/cartoes`, 1080x629; `parcelas-claro/escuro.running.png` - `/parcelas`, 1080x578, all five purchases in view with no per-row link (AD-016); `categorias-claro/escuro.running.png` - `/categorias`, 528x686 (below 768px, so the phone header and tab bar show), click "Ex.: Pet, Farmácia, Viagem", type "Padaria", scroll so the whole new-category form, labelled "Nova categoria · experimente digitar", sits above the tab bar (Roupas, Saúde, Transporte rows above it; with the 8 seed categories the heading and the list top do not fit in the same 686px window); `enviar-fatura-claro/escuro.running.png` - `/upload`, 528x394 (phone layout), pick `fatura-itau-nov-2026.xlsx` in the drop zone, then scroll to the bottom (the page is 438px tall): Mês Novembro and Ano 2026 with their labels, the file chip and the "Enviar fatura" submit button all show above the tab bar (AD-017), the title scrolled off; `pecas-claro/escuro.running.png` - `/dev/pecas` (AD-018), 1080x122, no click: one card with the T, M, divided and dashed ? markers and "Tsuyoshi · Milena · dividido · sem dono", the pills "Salvar" (ink), "É do Tsuyoshi" (blue), "É da Milena" (pink) and "Cancelar" (outline), and the tags Mercado, Restaurantes, Casa, Transporte, Lazer, Saúde, Roupas and dashed "?" Sem categoria; `inicio-celular.running.png` - first on Cartões click "É do Tsuyoshi" on 4821 (the split bar only shows with no pending card, so this picture has no ownerless notice), then `/` in a 324x512 viewport once dark and once light (toggle in the phone header), the two shots placed unscaled side by side in 8px phone frames on a 1080x532 canvas like the capture. The test DB is left on a fresh `seed-walk.ts` run: every state above opens from it, theme unset. Retaken 2026-11-29 by the fix worker on the same setup: `parcelas-*`, `categorias-*`, `enviar-fatura-*` and `pecas-*` with the paths and clicks above. Before the e2e suite, `npx tsx e2e/seed/seed.ts`; INI-07, ENV-05 and PAR-08 are e2e tests since the fix pass, not walks.

---

## Phase Execution Map

```
Phase 1 → Phase 2 → Phase 3 → Phase 4 → Phase 5

Phase 1:  T1 → T2 → T3 → T4 → T5
Phase 2:  T6 → T7 → T8 → T9 → T10 → T11 → T12 → T13
Phase 3:  T14 → T15 → T16 → T17 → T18 → T19 → T20
Phase 4:  T21 → T22 → T23 → T24 → T25 → T26
Phase 5:  T27 → T28 → T29 → T30 → T31 → T32 → T33
```

Execution is strictly sequential.
