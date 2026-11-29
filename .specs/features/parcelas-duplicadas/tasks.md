# Parcelas Duplicadas Tasks

## Execution Protocol (MANDATORY -- do not skip)

Implement these tasks with the `tlc-spec-driven` skill: **activate it by name and follow its Execute flow and Critical Rules.** Do not search for skill files by filesystem path.

**If the skill cannot be activated, STOP and tell the user - do not proceed without it.**

---

**Spec**: `.specs/features/parcelas-duplicadas/spec.md`
**Status**: Approved
**Approved**: 2026-11-29 - user: "aprovado"
**Build**: `npm run build; npx tsc --noEmit; npx eslint app components lib server db scripts e2e`
**Run unit**: `npx vitest run lib/parcelas --reporter=verbose`
**Run integ**: `npx vitest run --config vitest.integration.config.ts --reporter=verbose`

---

## Test Coverage Matrix

> Generated from codebase. Samples: `lib/meio-a-meio/*.test.ts` (Vitest unit), `server/**/*.integ.test.ts` (Vitest against the TEST Supabase project, serial).

| Code Layer | Required Test Type | Coverage Expectation | Location Pattern | Run Command |
| ---------- | ------------------ | -------------------- | ---------------- | ----------- |
| Pure rules (`lib/parcelas/*`) | unit | All branches; base-name and compatibility edge cases | `lib/parcelas/*.test.ts` | `npx vitest run lib/parcelas --reporter=verbose` |
| Server functions and scripts touching Postgres (`server/**`, `scripts/*.ts`) | integration | Every criterion's path and error path, against the test project | `server/**/*.integ.test.ts`, `scripts/*.integ.test.ts` | `npx vitest run --config vitest.integration.config.ts --reporter=verbose` |

## Gate Check Commands

| Gate Level | When to Use | Command |
| ---------- | ----------- | ------- |
| Quick | After tasks with unit tests only | `npx vitest run lib/parcelas` |
| Full | After tasks with integration tests | `npx vitest run lib/parcelas; npx vitest run --config vitest.integration.config.ts` |
| Build | Before the last commit | `npm run build; npx tsc --noEmit; npx eslint app components lib server db scripts e2e` |

---

## Execution Plan

### Phase 1: Rules and import

```
T1 → T2 → T3
```

### Phase 2: Repair and category suggestion

```
T4 → T5
```

---

## Task Breakdown

### T1: Base name and compatibility rule ✅

**What**: `nomeBase(descricao)` (normalise, cut to 18 chars) and `nomesCompativeis(a, b)` (one base name is a prefix of the other) as pure functions.
**Where**: `lib/parcelas/nome-base.ts` (new)
**Depends on**: None
**Reuses**: `normalizarEstabelecimento` rule (trim, collapse spaces, lowercase)
**Requirement**: BORDA-02

**Done when**:

- [ ] Unit tests: production pairs (hotel, livelo, mercadolivre, vindi) compatible; different merchants incompatible; short names
- [ ] Gate check passes: quick gate

**Tests**: unit
**Gate**: quick

**Commit**: `feat(parcelas): nome-base e compatibilidade de descrições`

---

### T2: Identify a purchase by card, purchase date, value and count ✅

**What**: `identificarOuCriarCompraParcelada` receives the row's purchase date and first looks for existing purchases with the same card, value and count that have an installment on that date and a compatible base name; links to the oldest, else creates one as today.
**Where**: `server/parcelas/identificar-compra-parcelada.ts` (modify; the one-line `data` argument at its call site in `upload.ts` belongs to this change)
**Depends on**: T1
**Reuses**: existing insert-on-conflict path; `obterDivisaoHerdadaDaCompra`
**Requirement**: PARC-01, PARC-02, PARC-03, PARC-04, PARC-05, BORDA-01, BORDA-03

**Done when**:

- [ ] Integration tests through `processarUpload` with old- and new-format bills of one card
- [ ] Gate check passes: full gate

**Tests**: integration
**Gate**: full

**Commit**: `fix(parcelas): mesma compra mesmo quando o Itaú muda a descrição`

---

### T3: Parcelas shows the first installment's name ✅

**What**: `listarComprasEmAndamento` returns the description of the purchase's first imported installment (lowest installment number, then lowest id).
**Where**: `server/parcelas/compras-em-andamento.ts` (modify)
**Depends on**: T2
**Reuses**: existing query
**Requirement**: PARC-06

**Done when**:

- [ ] Integration test with a purchase whose installments carry old and new descriptions
- [ ] Gate check passes: full gate

**Tests**: integration
**Gate**: full

**Commit**: `fix(parcelas): nome da compra sem a cidade`

---

### T4: Repair script for duplicated purchases ✅

**What**: `scripts/reparar-compras-parceladas.ts --env <file>` merges compatible duplicate groups into the oldest purchase in one transaction, prints each group, and is idempotent.
**Where**: `scripts/reparar-compras-parceladas.ts` (new)
**Depends on**: None (Phase 1 complete)
**Reuses**: `nomesCompativeis` from T1; `--env` pattern of `scripts/migrar-icones-categorias.ts`
**Requirement**: REP-01, REP-02, REP-03, REP-04, REP-05

**Done when**:

- [ ] Integration tests on production-shaped duplicates: merge, second run unchanged, rollback on failure, output, `--env` required
- [ ] Gate check passes: full gate

**Tests**: integration
**Gate**: full

**Commit**: `feat(parcelas): script que junta compras parceladas duplicadas`

---

### T5: Category suggestion by base name ✅

**What**: `resolverCategoriaSugerida` first takes the most recent rule whose base name is compatible, then falls back to similarity between base names above the existing threshold.
**Where**: `server/categorizacao/resolver-categoria-sugerida.ts` (modify)
**Depends on**: T4
**Reuses**: `nomeBase`, `nomesCompativeis` from T1
**Requirement**: CATS-01, CATS-02, CATS-03, CATS-04

**Done when**:

- [ ] Integration tests: compatible rule wins, base-name similarity fallback, shared city text does not match, no rule leaves null
- [ ] Build gate passes before the commit

**Tests**: integration
**Gate**: build

**Commit**: `fix(categorias): sugestão pelo nome da loja, não pela cidade`

---

## Checks

**C1** - Old- and new-format names of one merchant are compatible, and short names compare in full as a prefix (BORDA-02)
Proof: run unit | ✓ BORDA-02

**C2** - A new-format installment links to the existing old-format purchase with the same card, date, value and count (PARC-01)
Proof: run integ | ✓ PARC-01

**C3** - A row with no matching purchase creates a new one (PARC-02)
Proof: run integ | ✓ PARC-02

**C4** - With two matching purchases the row links to the oldest (PARC-03)
Proof: run integ | ✓ PARC-03

**C5** - Same card, date, value and count but incompatible names stay two purchases (PARC-04)
Proof: run integ | ✓ PARC-04

**C6** - A linked installment inherits the latest division, capped at its value (PARC-05)
Proof: run integ | ✓ PARC-05

**C7** - Parcelas shows the first installment's description (PARC-06)
Proof: run integ | ✓ PARC-06

**C8** - A "1/1" row creates or links no purchase (BORDA-01)
Proof: run integ | ✓ BORDA-01

**C9** - Re-uploading an imported bill creates no purchase (BORDA-03)
Proof: run integ | ✓ BORDA-03

**C10** - The repair merges each compatible group into its oldest purchase and deletes the emptied ones (REP-01)
Proof: run integ | ✓ REP-01

**C11** - A second repair run changes nothing (REP-02)
Proof: run integ | ✓ REP-02

**C12** - A failing repair leaves the data unchanged (REP-03)
Proof: run integ | ✓ REP-03

**C13** - The repair prints each group's survivor, merged purchases and installments moved (REP-04)
Proof: run integ | ✓ REP-04

**C14** - The repair refuses to run without `--env` (REP-05)
Proof: run integ | ✓ REP-05

**C15** - A compatible rule's category is suggested, the most recent first (CATS-01)
Proof: run integ | ✓ CATS-01

**C16** - Without a compatible rule, base names are compared by similarity (CATS-02)
Proof: run integ | ✓ CATS-02

**C17** - "Apple.com/billsao Paulobra" is not suggested a "...sao Paulobra" restaurant's category (CATS-03)
Proof: run integ | ✓ CATS-03

**C18** - No matching rule leaves the lançamento uncategorised (CATS-04)
Proof: run integ | ✓ CATS-04

**C19** - A short merchant with the city glued (Oct) and spaced (Nov) is one merchant, one purchase on import, and one group in the repair (BORDA-04)
Proof: run integ | ✓ BORDA-04

---

## Handoff

**Settled mid-build:** none
**Dispatched:** Executed inline (5 tasks, no batch workers). `check_proofs.py` at `d7a1027`: 21 pass. Verifier (validate.md) dispatched at HEAD `d7a1027`; no screens sub-agent (no criterion cites a capture).
**Walked:** none

---

## Phase Execution Map

```
Phase 1 → Phase 2

Phase 1:  T1 ------→ T2 ------→ T3
Phase 2:  T4 ------→ T5
```
