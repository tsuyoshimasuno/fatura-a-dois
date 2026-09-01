# Epic 9 Context: Redesign "Fintech Vibrante & Escuro" — Tema Único, Tipografia e Composição por Categoria

<!-- Generated from planning artifacts. Regenerate with compile-epic-context if planning docs change. -->

## Goal

Move the product from "light by default + dark conditional on `prefers-color-scheme`" to a single, always-dark theme for both people, regardless of each one's OS preference. The palette shifts to near-black tones with a more vivid purple accent; headings and highlighted monetary values gain a second, geometric typeface (an explicit reversal of a long-standing single-typeface rule); and the dashboard gains a static category-spend composition bar — the first deliberate exception to the historical "organized receipt, not a fintech app with charts" principle. This is presentation infrastructure plus one new visual element — no product capability, data, or flow changes.

## Stories

- Story 9.1: Tokens, shared chrome and dashboard — single theme and first visible slice
- Story 9.2: Simple screens — palette and typography propagation
- Story 9.3: `/lancamentos` — highest visual density (last, highest risk)

## Requirements & Constraints

- Single always-dark theme for everyone, independent of OS `prefers-color-scheme`; no toggle exists or is being added.
- Every color token touched by this epic (`border`, `danger`, `pending`, `muted-foreground`, `highlight`, the 6 `category-icon` colors, and especially `accent-foreground`) must be formally reverified for WCAG 2.1 AA contrast against the new background/surface values before shipping — none of the sketch's hex values may be ported as-is. `accent-foreground` is the highest-risk token: the new accent purple is darker/more saturated than the old one and may require flipping foreground text from black to white, with cascading effects on `badge-pending`, `category-icon` text, and sidebar active-item foreground. Treat it as a blocking check, not a detail.
- The automated contrast suite (`e2e/contrast/contrast.spec.ts`) must be updated in the same implementation slice that changes the tokens, not afterward.
- Verify real computed contrast via `getComputedStyle`, not just reading source — this class of regression (`@layer utilities` beating `@layer base`, opacity breaking contrast against its own background, `dark:` class batching order) has already bitten this project three times.
- `{typography.font-family-heading}` (geometric font, e.g. Space Grotesk) is scoped to page/section titles and highlighted monetary values only — body/labels/hints stay on the base font (Geist Sans) with no exception, and no third typeface may be introduced without a new explicit decision.
- Highlighted monetary values (`{typography.valor-destaque}`) apply only to summary/total cards (dashboard, "Total combinado", `/gastos` and `/parcelas` totals) — never to individual rows in dense lists like `/lancamentos`, where vertical-scan legibility matters more.
- `font-variant-numeric: tabular-nums` is a mandatory requirement (not optional) on every value using `{typography.valor-destaque}` — without it the geometric font's proportional digits misalign columns of numbers.
- The new `composicao-categoria` bar is a contained, static exception: no hover, click, or drill-down, and it is not a precedent for future dashboard charts/widgets without its own explicit decision.
- No new query: the category composition bar's data comes from the `categorias` field already returned by `obterResumoGastos` (aggregated across both people).
- Nothing about interaction patterns changes: still no modals, same inline expandable panels, native `select`, same routes (no IA changes). `/lancamentos` remains the product's only 2-column content exception.
- Sequencing is by blast radius (same pattern as Epics 7/8): Story 9.1 (tokens + shared chrome + dashboard) closes with a deliberate pause for the user's visual approval before 9.2/9.3 proceed — do not auto-advance. Each phase must close with clean `npx tsc --noEmit` / `npm run lint` / `npm run build`, a green `test:e2e` (including updated `contrast.spec.ts`), and a manually reviewed visual diff (now dark-only, screenshots).
- Story 9.3 is explicitly the highest-risk slice (composite contrast errors most likely to surface here); a real person must exercise `/lancamentos` with real data before the epic is considered done.

## Technical Decisions

- Stack: Next.js 16.2 (App Router), Tailwind CSS + shadcn/ui (tokens-only adoption, no Radix `Select`/`Dialog`), `lucide-react` for icons. No toggle infrastructure existed before this epic — theme is being made permanently and exclusively dark, not made togglable.
- `app/globals.css` gains `@custom-variant dark (&:where(.dark, .dark *));` at the top; `app/layout.tsx` applies a fixed (always-on) `dark` class to `<html>`. Values previously inside the `@media (prefers-color-scheme: dark)` block move into `:root` (recalibrated for the new palette), and that `@media` block is removed entirely.
- New/changed color tokens (all `[ASSUMPTION]`/`[PROPOSTO]`, inherited from a low-fidelity canvas sketch, pending formal WCAG reverification before any is locked in): `background-dark #14141C`, `surface-dark #1E1E2A` (card surface), `surface-sidebar-dark #191924` (new token, distinct from card surface, sits between background and card on the elevation scale), `accent-dark #8B7CFA`, `accent-hover-dark #A190FC`. `foreground-dark` (`#edf0f5`) is unchanged and already passes against the new (darker) background.
- New typography token `font-family-heading` (e.g. Space Grotesk via `next/font/google` — never a CDN) applied to `page-title`, `section-title`, and the new `valor-destaque` style (font-size ~2.25rem, weight 700, `tabular-nums` mandatory). Exact font choice may be adjusted in implementation if real product digits (not just the mockup alphabet) demand it.
- Card elevation mechanism (surface + border, no shadow, in dark mode) is unchanged — it simply becomes the only mode in effect now that light mode is gone. Single `{rounded.DEFAULT}` radius rule still applies; do not reopen it.
- Category segment/icon colors reuse the existing deterministic hash in `lib/categoria-cor.ts` — no new color curation, but the 6 resulting colors must be reverified against the new surface/accent-foreground values.
- Do not reopen the previously-fixed `font-weight` (`@layer base` vs `@layer utilities`) bug class on any raw heading gaining new styling.

## UX & Interaction Patterns

- Sidebar (`sidebar-nav`, desktop fixed / mobile off-canvas, existing `nav-icon` set) moves to the new dedicated `surface-sidebar-dark` background, distinct from card surfaces; all existing behavior (active item, pending badge, `aria-current`, off-canvas) is preserved unchanged.
- Dashboard (`/`) summary cards get highlighted monetary values in the new geometric font/size/`tabular-nums`, plus the new `composicao-categoria` component: a static horizontal segmented bar (height 8px, full radius), one segment per category with spend in the period, segment width proportional to share of total, segment colors from the existing category color hash, with a legend below (colored dot + category name per segment). No interaction.
- Simple screens (auth flow: `/login`, `/esqueci-senha`, `/redefinir-senha`; plus `/categorias`, `/cartoes`, `/parcelas`) inherit the new palette purely through shared components (`Card`, `Button`, `Input`, `Alert`) — no per-screen reimplementation. Page/section titles on these screens adopt the new heading font.
- `/lancamentos` keeps its existing structure (category-icon, titular-badge, badge-repasse, installment indicator, inline split form, 2-column scrolling grid) — this epic only recalibrates its colors/typography, no layout or interaction change.

## Cross-Story Dependencies

- Story 9.2 and 9.3 both depend on the tokens, `@custom-variant dark` setup, and contrast-verified color values established in Story 9.1 — they only propagate/recalibrate, they don't redefine tokens.
- Story 9.1 has a hard user-approval gate before 9.2/9.3 begin.
- Story 9.3's `category-icon` color reverification depends on whatever `accent-foreground` value (black vs. white) Story 9.1 lands on, since that's a cascading dependency, not an independent check.
