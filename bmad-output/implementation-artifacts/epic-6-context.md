# Epic 6 Context: Repasse e Divisão de Responsabilidade Financeira entre o Casal

<!-- Generated from planning artifacts. Regenerate with compile-epic-context if planning docs change. -->

## Goal

Today, a card's mapped owner (`cartao.usuarioId`) decides both who bought something and whose total it counts toward — those two facts always collapse into one. This epic lets either person redirect all or part of a lançamento's financial responsibility to their partner, so the assigned value counts toward the partner's total/list while who actually made the purchase (the titular) stays permanently visible. Story 6.1 shipped a binary repasse (all-or-nothing). Story 6.2 generalizes it: any amount from R$0.01 up to the full value can be assigned, full repasse becomes the degenerate case where the assigned value equals the total, and existing production repasses are migrated into the new model losslessly. It matters because this is the first capability that mutates financial responsibility per-transaction (not per-card) at a fractional level, and it must not corrupt totals, installment projections, or the delta-merge resend flow, nor lose the repasses already in production.

## Stories

- Story 6.1: Repasse e desfazer repasse de lançamento — *superseded by Story 6.2; kept as historical record only, do not implement in isolation.*
- Story 6.2: Divisão parcial de lançamento (generaliza o repasse total da Story 6.1) — the story to implement.

## Requirements & Constraints

- Only a lançamento with an already-mapped titular (not `titular_pendente`) can be dividido/repassado; the pending-review group never offers this action.
- The assigned amount must be strictly between R$0.01 and the lançamento's total value, inclusive of the full total (full repasse is a valid value, not a separate mechanism). Zero, negative, or over-total amounts are rejected with a clear message before any write.
- Dividing, editing the assigned value, and removing the division entirely are symmetric and reversible, any number of times, by either person — not restricted to whoever created it. Removing returns the lançamento fully to whoever originally made the purchase.
- A lançamento with a partial division must count simultaneously toward both people's totals/category breakdowns: the assigned part toward the recipient, the remainder toward the original buyer. The card titular (who actually spent) is always visible regardless, distinct from the division/repasse indicator.
- Filtering by person must show a partially-divided item to BOTH people (the unassigned remainder still counts for the buyer) — never disappearing from one side's filtered view the way a full repasse does.
- An installment lançamento that receives a division propagates the same fixed reais amount (not a proportion) automatically to that purchase's already-projected future installments and to monthly limit commitment; the next month's real installment (ingested via upload) inherits the division of the most recent known installment of the same purchase.
- A manually-set division must survive a resend of the same competência (delta merge) when the lançamento matches by the delta key — same guarantee already given to manually-corrected categories and to Story 6.1 repasse. If the resend reduces the lançamento's total below the already-assigned value, the assigned value is clamped down automatically so it never exceeds the new total (the resend itself never fails).
- Two concurrent divide/edit/remove actions on the same lançamento: the second, arriving after the first already applied, must be rejected with a clear message (state already changed), never silently applied on top — same guard pattern as `mapearCartao`/`rejeitarCartaoTerceiro` and Story 6.1's repasse/undo.
- A minimal audit trail of who performed the last action and when must exist, even without a dedicated history screen.
- Repasses already in production before this story (via Story 6.1's `responsavelId`) must be migrated into the new model without data loss, appearing as fully divided (assigned = total) with no manual action required from the couple.

## Technical Decisions

- Data model: new additive, nullable columns on `lancamento` — `divisaoParaId` (recipient), `divisaoValorCentavos` (assigned amount), `divididoPor`/`divididoEm` (minimal audit trail) — rather than a separate 1:N table, because the domain is always exactly two accounts (the PRD's Não-Objetivos already forbid more than two accounts; a table would solve a problem this product doesn't have).
- Existing Story 6.1 columns already in `db/schema/index.ts`: `responsavelId` (override of `cartao.usuarioId` for aggregation only, never identity), `repassadoPor`/`repassadoEm` (audit trail), implemented in `server/visualizacao/repasse-lancamento.ts`. Migration must convert existing `responsavelId` data into the new division shape (assigned = 100% of total) losslessly.
- Recommended as a new sibling module, `server/visualizacao/dividir-lancamento.ts`, not an extension of `repasse-lancamento.ts` — the existing repasse code is a binary state machine, and rewriting it in place to support a third (partial) state is riskier than adding a parallel module that supersedes it.
- `server/visualizacao/resumo-gastos.ts` must fraction a divided lançamento's contribution between two people/categories — this deliberately breaks the prior invariant of "one lançamento counts for exactly one person." The person filter in the lançamentos list view must change from exact-match comparison to inclusion (any person with a stake in the value, either as buyer of the remainder or recipient of the assigned part).
- Propagation to future installments reuses the same purchase-identity mechanism as installment projection (`compra_parcelada`, AD-4/AD-7): when `server/ingestao` inserts a new real installment for a purchase whose prior installment already has a division, it must copy the same fixed-amount division onto the new one.
- Concurrency guard follows the same conditional-update pattern already used by `mapearCartao`/`rejeitarCartaoTerceiro` and Story 6.1's repasse: mutate with a condition on current state and treat zero rows affected as a rejected/stale action, not a silent no-op success.
- `categoria`/`regra_categorizacao` sharing rules (AD-8) and the delta-merge key (AD-2, `server/lancamento-matching`) are unaffected — division is an orthogonal, per-lançamento field, not part of any matching key.
- Both `server/visualizacao` (Epic 4 summary/list) and `server/parcelas` (Epic 5 projection/commitment) must aggregate using the effective split (remainder to titular, assigned amount to recipient) rather than a single effective-owner value.

## UX & Interaction Patterns

- Trigger is the same second `icon-button` in the lançamento `item-card` header (next to the edit-category pencil) used by Story 6.1's repasse, but the interaction changes from a single click to an inline expandable panel (`aria-expanded`/`aria-controls`, same pattern as category correction) — no modal.
- Clicking the icon ("Dividir com {primeiro nome do outro}") expands a panel with one `<input type="number">`, pre-filled with the lançamento's full total. Confirming without editing equals a full repasse (one click, same convenience as before); reducing the value before confirming registers a partial division. Inline validation: value can't exceed the total or be zero/negative — same inline error pattern used elsewhere, never a page-wide alert.
- Once divided (total or partial), the same icon-button switches to an edit state: reopens the panel pre-filled with the current value (editable to any new value, including the total = "revert to full repasse"), plus an explicit "Remover divisão" action that zeroes it out and returns the lançamento fully to the original buyer.
- Per-item loading state: button/form `disabled` + progress label ("Dividindo...", "Atualizando divisão...", "Removendo divisão..."); failure shows inline `alert-error` on the card without changing local state until a retry succeeds.
- The `titular-badge` never changes (always shows who actually spent, `cartao.usuarioId`). A `badge-repasse` next to it now always shows the assigned value in its text, not just the recipient's name: "R$ 40 repassado a Milena (de R$ 100)" when partial; the "(de R$X)" suffix disappears when the assigned value equals the total ("Repassado a Milena") — full repasse is the degenerate case of the same badge, not a different one. Styling unchanged: `{colors.accent}` text/border on transparent background, `rounded.full`, 1px border — never `{colors.pending}` or `{colors.danger}`.
- Same card is shown to both people (no private per-person views). With Filtro de Pessoa set to the original buyer, a fully-divided (100%) item disappears from their filtered view — same confirming-delay pattern already used for `CartaoRejeitadoItem`/`CartaoPendenteItem` (`ATRASO_REFRESH_MS`, 2500ms) to avoid a confusing instant disappearance. A partially-divided item continues to appear for BOTH people when filtered — the card content is identical for both, showing total and assigned value together.
- Filtro de Pessoa now filters by "has any stake in the value" (buyer for the remainder, recipient for the assigned part), not a strict 1-lançamento-to-1-person relationship. Filtro de Categoria is unaffected/orthogonal (still filters by `categoriaId`).
- `summary-card` totals must sum the correct fraction per person — a divided lançamento contributes to two people's totals simultaneously.
- Division action is hidden entirely for `titular_pendente` items; it applies normally to `sem_categoria`/`categoria_removida` pending items.
- Category is unaffected by division — independent decisions (category = what was bought, division = who owes how much of the value).
- Exact button/icon label wording and exact badge text phrasing are implementation choices within the stated principles (unambiguous action, total + assigned value both visible), not UX decisions locked word-for-word.

## Cross-Story Dependencies

- Requires Story 2.3 (cartão/titular mapping) — division is unavailable until a lançamento's titular is mapped.
- Supersedes and must migrate Story 6.1's `responsavelId`/`repassadoPor`/`repassadoEm` data losslessly into the new `divisaoParaId`/`divisaoValorCentavos`/`divididoPor`/`divididoEm` model; existing production repasses must read as fully divided after migration, no manual action required.
- Extends the `item-card`/list UI built by Stories 3.3/4.1 (`/lancamentos`) with the expandable division panel and the value-aware `badge-repasse`, and changes the person filter and summary aggregation (Story 4.1, `resumo-gastos.ts`) from exact single-owner matching to fractional/inclusive matching.
- Depends on Story 5.1's purchase-identity key and Story 5.2's projection mechanism for propagating a fixed-amount division to future installments, and feeds into Story 5.3's monthly commitment totals (both must aggregate by the fractional split, not a single effective owner).
- Must not be undone by Story 2.4's delta-merge resend logic — reuses the same "don't overwrite manually-set field on match" guarantee already applied there to manually-corrected categories and Story 6.1's repasse, plus the new clamp-to-new-total behavior when a resend reduces the lançamento's value below what was already assigned.
