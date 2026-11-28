# Meio a Meio Design

**Spec**: `.specs/features/meio-a-meio/spec.md`
**Status**: Approved. Approach confirmed by the user on 2026-11-28: "a. - faça o recomendado / b. - faça o recomendado". Components detail the confirmed approach.

---

## Architecture Overview

**Approach (confirmed):** reskin in place. Swap the CSS tokens for the Meio a Meio palette in light and dark. Restyle the vendored components. Replace the sidebar with a top bar on desktop and a bottom tab bar on mobile. Rebuild each page's layout to its capture. Every existing server function stays and only gains what is new.

**Test isolation (confirmed):** a second Supabase project for development and tests. Tests that write data never touch production.

Every rule that changes what a user sees runs in a pure module under `lib/meio-a-meio/` (Vitest) or a server function (Playwright against the test project). Pages only render.

```mermaid
flowchart TD
    subgraph Browser
      P[Pages app/(app)/**] --> UI[UI kit: PersonMarker, SplitBar, CategoryTile, SplitEditor, IconPicker, ThemeToggle, TopNav, TabBar]
      UI -->|server actions| SA
      TT[ThemeToggle] -->|salvarTema| SA
    end
    subgraph Server
      SA[Server actions] --> SV[server/**: perfil, cartoes, categorias, parcelas, divisao]
      SV --> PURE[lib/meio-a-meio/* pure rules]
      P -->|RSC data| SV
    end
    SV --> DB[(Postgres: perfil, cartao, categoria, lancamento, compra_parcelada)]
    L[app/layout.tsx] -->|cookie tema| HTML[html class light/dark]
```

Theme first paint:

```mermaid
sequenceDiagram
    participant B as Browser
    participant L as app/layout.tsx (RSC)
    participant DB as perfil
    B->>L: GET page (cookie tema?)
    alt cookie present
      L-->>B: <html class="dark|light">
    else no cookie
      L->>DB: tema of the signed-in user
      alt saved
        L-->>B: <html class> + Set-Cookie tema
      else none
        L-->>B: <html> + inline script sets class from prefers-color-scheme before paint
      end
    end
```

---

## Code Reuse Analysis

### Existing Components to Leverage

| Component | Location | How to use |
| --------- | -------- | ---------- |
| `dividirLancamento` / `removerDivisao` | `server/visualizacao/dividir-lancamento.ts` | The split editor in Lançamentos keeps calling these. `dividirCompraParcelada` calls them on the purchase's latest installment. |
| `obterDivisaoHerdadaDaCompra` + upload inheritance | `server/parcelas/identificar-compra-parcelada.ts`, `server/ingestao/upload.ts:254` | Already gives a new installment the latest division (PAR-06). No change. |
| `projetarParcelasFuturas` | `server/parcelas/projetar-parcelas-futuras.ts` | Already carries `divisaoParaId`/`divisaoValorCentavos` per item. The per-person split is a pure function on top of it. |
| `obterResumoGastos` | `server/visualizacao/resumo-gastos.ts` | Per-person totals and categories for Início, Lançamentos and Categorias. |
| `mapearCartao`, `rejeitarCartaoTerceiro`, `desfazerRejeicaoCartao`, `listarContasCasal` | `server/ingestao/mapear-cartao.ts` | Assign and reject stay. `trocarDonoCartao` reuses `mapearCartao`'s validation. |
| `criarCategoria`, `editarCategoria`, `removerCategoria` | `server/categorizacao/gerenciar-categorias.ts` | Gain the mandatory, unique icon validation and the cap of 24. |
| `primeiroNome` | `lib/pessoa.ts` | Fallback display name (PES-07). |
| `formatarValorEmReais`, `NOME_MES`, `formatarData` | `lib/moeda.ts`, `lib/competencia.ts`, `lib/data.ts` | Unchanged. |
| shadcn `button`, `card`, `input`, `label`, `select-native`, `tooltip` | `components/ui/*` | Restyled through tokens. `sidebar.tsx` stops being used. |
| Playwright + axe + contrast suite | `e2e/**` | Pointed at the test project. The contrast suite runs in both themes. |

### Integration Points

| System | Integration method |
| ------ | ------------------ |
| Postgres (Drizzle) | Migration `0013`: table `perfil`, column `categoria.icone_revisar`. Backfill script. Migration `0014`: partial unique index on the active category's icon, `icone` NOT NULL. |
| Supabase Auth | `perfil.usuario_id` references `auth.users`. Test project accounts are created by `scripts/provision-accounts.ts` against `.env.test.local`. |
| Next.js layout | Reads the `tema` cookie and stamps `<html class>`. |
| Fonts | `next/font/google`: Bricolage Grotesque and Figtree replace Geist and Space Grotesk. |

---

## Components

### Pure rules: `lib/meio-a-meio/`

- **Purpose**: every rule that changes what a user sees, testable without a database.
- **Location**: `lib/meio-a-meio/*.ts`, tests in `lib/meio-a-meio/*.test.ts` (Vitest).
- **Interfaces**:
  - `icones.ts`: `ICONES: readonly {chave, rotulo, palavras}[]` (24 entries in library order, CAT-02). `sugerirIcone(nome: string, usados: Map<Chave, string>): Sugestao` with `Sugestao = {tipo: 'sugerido', icone} | {tipo: 'alternativa', icone, ocupado, ocupadoPor} | {tipo: 'ocupado', ocupado, ocupadoPor} | {tipo: 'nenhum'}` (CAT-03 to CAT-06). `CHAVE_LEGADA: Record<legacyKey, Chave>` (CAT-18). `planejarMigracaoIcones(categorias): {id, icone, revisar}[]` (CAT-16, CAT-17).
  - `divisao.ts`: `percentuais(aCentavos, bCentavos): {a, b}` (INI-02, whole numbers summing to 100, 0/0 when both are 0). `aplicarPreset(valorCentavos, preset): number` (LAN-06). `validarValorDivisao(valor, total): string | null` (LAN-08, PAR-09).
  - `lancamentos.ts`: `filtrarLancamentos(itens, {pessoa, divididos, semDono, categoriaId})` (LAN-02 to LAN-04), lifted out of `lancamentos-view.tsx`.
  - `resumo.ts`: `topCategorias(pessoa, n=3)` (INI-01). `agruparPorDia(itens)` (LAN-01).
  - `parcelas.ts`: `projetarPorPessoa(competencias, donoPorCartao, pessoas)` returns per-competência `{aCentavos, bCentavos, total}` (PAR-02).
  - `tema.ts`: `resolverTema(cookie, salvo): 'claro' | 'escuro' | null`.
- **Dependencies**: none (pure).

### Perfil (name, colour, theme)

- **Purpose**: display names, the person colour per account, and the saved theme.
- **Location**: `db/schema/index.ts` (table `perfil`), `server/perfil/perfil.ts`, `scripts/provision-perfis.ts`.
- **Interfaces**:
  - `obterPessoas(): Promise<Pessoa[]>` with `Pessoa = {usuarioId, nome, cor: 'azul' | 'rosa', inicial}`, blue first (PES-01, PES-06, PES-07).
  - `salvarTema(tema: 'claro' | 'escuro'): Promise<{ok, message?}>`. It sets the cookie and writes `perfil.tema` (TEMA-03, TEMA-05).
  - `scripts/provision-perfis.ts --email <e> --nome <n> --cor <azul|rosa>`: upserts a profile.
- **Reuses**: `listarContasCasal`, `primeiroNome`.

### Theme

- **Purpose**: light and dark tokens, toggle and first paint.
- **Location**: `app/globals.css`, `app/layout.tsx`, `components/meio-a-meio/theme-toggle.tsx`.
- **Interfaces**: CSS tokens on `:root` (light) and `.dark` (dark). With no class, a `prefers-color-scheme` block applies dark (TEMA-04). `@custom-variant dark` stays `.dark`-based.
- **Reuses**: the existing `@custom-variant` mechanism.

### UI kit: `components/meio-a-meio/`

- **Purpose**: the capture's building blocks, shared by every page.
- **Components**: `PersonMarker` (owner / divided / ownerless, PES-02 to PES-04), `BrandMark` (PES-05), `SplitBar` (horizontal and vertical, INI-01, INI-06), `CategoryTile` (icon or dashed "?", LAN-11), `SplitEditor` (presets, exact amount, remove, save; used by Lançamentos and Parcelas, LAN-05 to LAN-08, PAR-04, PAR-09), `IconPicker` (24 icons, disabled used ones, live suggestion, CAT-03 to CAT-08), `TopNav` + `TabBar` + `MobileHeader` (badges, "Enviar fatura", ThemeToggle, ENV-01, ENV-06), `ConfirmDialog` (CAR-06).
- **Reuses**: `components/ui/*` primitives, `nav.tsx` badge logic.

### Cartões

- **Location**: `server/ingestao/mapear-cartao.ts` (extended), `app/(app)/cartoes/**`.
- **Interfaces**: `listarCartoesPendentes()` gains `{competencia, qtdLancamentos, somaCentavos, primeiroUso}` (CAR-02). `listarCartoesAtribuidos(ano, mes): {pessoa, cartoes: {id, final4, somaCentavos}[]}[]` (CAR-05). `trocarDonoCartao(cartaoId): Promise<{ok, message?}>` (CAR-07, AD-004).

### Categorias

- **Location**: `server/categorizacao/gerenciar-categorias.ts` (extended), `app/(app)/categorias/**`.
- **Interfaces**: `listarCategoriasComUso(ano, mes): {id, nome, icone, revisar, qtd, aCentavos, bCentavos}[]` (CAT-01, CAT-17). `criarCategoria(nome, icone)` / `editarCategoria(id, nome, icone)` reject a missing, unknown or used icon (CAT-15) and a 25th active category (CAT-13). They map the unique-index violation `23505` to CAT-14's message.
- **Migration**: `scripts/migrar-icones-categorias.ts` runs `planejarMigracaoIcones` in one transaction and is idempotent.

### Parcelas

- **Location**: `server/parcelas/dividir-compra.ts`, `app/(app)/parcelas/**`.
- **Interfaces**: `dividirCompraParcelada(compraId, paraUsuarioId, valorCentavos)` finds the latest imported installment and calls `dividirLancamento` (PAR-05). `removerDivisaoCompra(compraId)` calls `removerDivisao` on it (PAR-07).

### Test harness

- **Location**: `vitest.config.ts`, `scripts/dev-test.mts`, `e2e/fixtures/auth.ts`, `playwright.config.ts`.
- **Behaviour**: `scripts/dev-test.mts` loads `.env.test.local` and starts `next dev` on port 3100. Playwright's webServer runs it, and `baseURL` becomes `http://localhost:3100`. The fixture signs in with the test accounts' password programmatically. That is safe because it is the test project. `e2e/seed/seed.ts` resets and seeds a known competência (two people, a divided lançamento, ownerless lançamentos, a pending card, a 10-installment purchase).

---

## Data Models

```typescript
// table perfil (new)
interface Perfil {
  usuarioId: string        // uuid, PK, references auth.users
  nomeExibicao: string | null
  cor: 'azul' | 'rosa'     // unique: one person per colour
  tema: 'claro' | 'escuro' | null
}

// table categoria (changed)
interface Categoria {
  id: number
  nome: string
  icone: Chave             // NOT NULL after backfill; one of the 24 keys
  iconeRevisar: boolean    // new, default false (CAT-17)
  removidoEm: Date | null
}
// unique index categoria_icone_ativa_idx on (icone) where removido_em is null  (CAT-14, CAT-15)
```

**Relationships**: `perfil.usuario_id` = `cartao.usuario_id` = `lancamento.divisao_para_id` (auth user). No change to `lancamento` or `compra_parcelada`: the purchase's division stays derived from its latest installment (AD-005).

---

## Error Handling Strategy

| Error scenario | Handling | User impact |
| -------------- | -------- | ----------- |
| Saving the theme fails | Cookie already set client-side. Action returns `ok:false`. | Theme stays for the session, plus the TEMA-05 toast. |
| Two users take the same icon | DB unique index raises `23505`, mapped in the action. | CAT-14 message. The picker refreshes the used icons. |
| 25th category | Server count check before insert. | CAT-13 message, "Criar" disabled. |
| Owner change fails | Transaction rollback. | CAR-09 toast. The card stays in place. |
| Split amount out of range | `validarValorDivisao`, client and server. | LAN-08 / PAR-09 message. The editor stays open. |
| Home data fails | Existing try/catch. | INI-07 message. |

---

## Risks & Concerns

| Concern | Location (file:line) | Impact | Mitigation |
| ------- | -------------------- | ------ | ---------- |
| Dev server and e2e share production's database | `.env.local`, `playwright.config.ts:23`, `e2e/fixtures/auth.ts` | Tests that write would change the couple's real data. | Separate Supabase test project (user-confirmed). The harness refuses to start without `.env.test.local`. |
| Person filtering, divided and ownerless filters run only in the browser with no test | `app/(app)/lancamentos/_components/lancamentos-view.tsx:102-135` | Filter regressions ship unseen. | Lift into `lib/meio-a-meio/lancamentos.ts` with Vitest. |
| The theme is hardwired to dark | `app/layout.tsx:36-39`, `app/globals.css:7-19` | Light mode cannot render. | Theme component rewrites both. Every `dark:` utility is reviewed in the restyle tasks. |
| Icon uniqueness enforced only in UI | `server/categorizacao/gerenciar-categorias.ts:129-221` | Races and direct calls create duplicates. | Partial unique index plus server validation (CAT-14, CAT-15). |
| Backfill must run before NOT NULL / unique | `db/migrations` | Migration `0014` fails on existing duplicates. | Order: `0013` → backfill script → `0014`. Documented in the tasks and in the deploy note. |
| All visual snapshots will break | `e2e/__snapshots__/visual/**` | The visual suite fails until regenerated. | Regenerate on the test project after each screen. Old snapshots are deleted with the screen they cover. |
| Person colour today follows e-mail order | `lib/pessoa.ts`, `nav.tsx` | Colours could swap. | Colour keyed on `perfil.cor` (AD-010). |
| Production rollout needs migrations and the backfill | Vercel deploy on `master` | Deploying the code without the migration breaks Categorias. | Out of this feature's execution (branch only). The handoff lists the exact production steps, and the user approves the rollout separately. |

---

## Tech Decisions

| Decision | Choice | Rationale |
| -------- | ------ | --------- |
| Profile storage | Table `perfil`, not `auth.users.user_metadata` | Each user must read both profiles. Metadata of the other user needs the admin API. A table is migratable and testable. |
| Theme first paint | Cookie `tema` mirrors `perfil.tema`. With neither, an inline script sets the class from `prefers-color-scheme`. | No flash (TEMA-07) without a DB read on every request. |
| Unit test runner | Vitest (new dev dependency) | The repo has none. Pure rules need fast tests. It resolves the `@/` alias through `vite-tsconfig-paths`. |
| Icon keys | Portuguese slugs (`carrinho`, `talheres`, ...) | Matches the codebase's language. The old 7 keys map through `CHAVE_LEGADA`. |
| Purchase division storage | Stays derived from the latest installment | Matches AD-005 and the existing inheritance. No new column. |
