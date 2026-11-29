# Parcelas Duplicadas Specification

**Approved**: 2026-11-29 - user: "aprovado"

## Problem Statement

Since the October 2026 bill, Itaú's .xlsx export appends the city and country to each description, and the November export changed the cut and spacing again ("Hotel Monreale Res" → "Hotel Monreale Respocos De Cald Bra" → "Hotel Monreale Resor   Pocos De Cald Bra"). The app identifies an installment purchase by card + description + installment value + installment count, so every format change creates a new purchase. In production, 12 real purchases became 31: Parcelas lists the same purchase two or three times, the future-installment projection counts it twice or three times, and a purchase's division stops carrying over to the next installment. The same city suffix also feeds category suggestion: rules learned from new-format names share city text ("sao paulobra", "santo andrebra"), so unrelated merchants of the same city match each other (for example "Apple.com/billsao Paulobra" suggested as Restaurante, previously Assinatura).

## Goals

- [ ] Each real installment purchase exists once, whatever the description format of each month's bill.
- [ ] Parcelas, the projection and the division carry-over are correct again for the purchases already imported.
- [ ] Category suggestion matches a merchant by its name, not by the city text the bill appends.

## Out of Scope

| Feature | Reason |
| ------- | ------ |
| Recategorising lançamentos already imported in Oct/Nov 2026 | Their categories may be the user's own corrections; the app cannot tell them apart from bad suggestions. The fix applies to new imports. |
| Rewriting the stored description of past lançamentos | The description stays as the bill printed it. |
| Removing or rewriting existing categorisation rules | Matching changes; the 305 stored rules stay as they are. |
| Other banks or export formats | The product imports only the Itaú .xlsx. |

---

## Assumptions & Open Questions

| Assumption / decision | Chosen default | Rationale | Confirmed? |
| --------------------- | -------------- | --------- | ---------- |
| Purchase date in the bill | The bill's date column on an installment row is the original purchase date, repeated on every installment. | True for all 31 production purchases (e.g. 08/08/2026 on all four hotel installments). | y - production data, 2026-11-29 |
| Base name | The base name of a description is its normalised form (trimmed, spaces collapsed, lowercase) cut to its first 18 characters, with the spaces removed. Two descriptions are compatible when one base name is a prefix of the other. | 18 is the shortest old-format cut seen ("hotel monreale res"); every old name is a prefix of its new-format names. Spaces are dropped because the October format glues the city to the name and the November format spaces it (Verifier finding 1). | y - agent default, backed by production data |
| Which purchase survives a merge | The oldest purchase (lowest id) keeps its id; the others' installments move to it and the emptied purchases are deleted. | Keeps the purchase that the first imports and any earlier division point to. | y - agent default |
| Name shown on Parcelas | The description of the purchase's first imported installment (lowest installment number, then lowest id). | user: "Nome sem a cidade (Recomendado)". | y |
| Category suggestion in scope | Included in this feature. | user: "Incluir agora". | y |
| Old unique key on purchases | Migration 0015 replaces the unique index (card, description, value, count) with a non-unique lookup index, so an identical description on a different purchase date creates a second purchase (PARC-02; Verifier finding 3). | The old key forced such a row into the existing purchase. | y - agent default |
| Applying the merge to production | Runs only after the user's explicit go-ahead, after a run on the test project. | Production data change (blast radius). | y |

**Open questions:** none - all resolved or logged above.

---

## User Stories

### P1: One purchase per real installment purchase ⭐ MVP

**User Story**: As one of the couple, I want each installment purchase to appear once in Parcelas, so that the list and the projection show what we really owe.

**Why P1**: Duplicates make Parcelas and the projection wrong today.

**Acceptance Criteria**:

1. WHEN an imported installment row has the same card, purchase date, installment value and installment count as an existing purchase whose base name is compatible with the row's THEN the system SHALL link the row to that existing purchase instead of creating a new one.  <!-- PARC-01 -->
2. WHEN an imported installment row matches no existing purchase by card, purchase date, installment value, installment count and compatible base name THEN the system SHALL create a new purchase for it.  <!-- PARC-02 -->
3. WHEN two existing purchases match the same row THEN the system SHALL link the row to the oldest of them (lowest id).  <!-- PARC-03 -->
4. WHEN two installment rows of one bill share card, purchase date, installment value and count but have incompatible base names THEN the system SHALL keep them as two purchases.  <!-- PARC-04 -->
5. WHEN a new installment links to an existing purchase THEN the system SHALL give it the division of that purchase's latest installment, capped at the installment's value, as today (PAR-06).  <!-- PARC-05 -->
6. The system SHALL show on Parcelas, for each purchase, the description of its first imported installment.  <!-- PARC-06 -->

**Independent Test**: import the September bill (old format) and then the October and November bills (new formats) of the same card on the test project, and see one purchase per real purchase in Parcelas, with the old-format name.

---

### P1: Repair the purchases already duplicated ⭐ MVP

**User Story**: As one of the couple, I want the duplicates already in the app merged, so that Parcelas and the projection are right without re-importing every bill.

**Why P1**: Production already holds 31 purchases for 12 real ones.

**Acceptance Criteria**:

1. WHEN the repair script runs THEN the system SHALL merge every group of purchases with the same card, purchase date, installment value and installment count whose base names are compatible into the oldest purchase of the group, moving the other purchases' installments to it and deleting the emptied purchases.  <!-- REP-01 -->
2. WHEN the repair script runs a second time THEN the system SHALL change nothing.  <!-- REP-02 -->
3. IF any step of the repair fails THEN the system SHALL roll back the whole repair, leaving the data as it was.  <!-- REP-03 -->
4. WHEN the repair script finishes THEN the system SHALL print, per merged group, the surviving purchase, the merged purchases and the number of installments moved.  <!-- REP-04 -->
5. The system SHALL refuse to run the repair script without an explicit `--env` file argument.  <!-- REP-05 -->

**Independent Test**: on the test project, load duplicated purchases shaped like production's, run the script, see one purchase per group in Parcelas and an unchanged second run.

---

### P2: Category suggestion by merchant name

**User Story**: As one of the couple, I want new lançamentos suggested by their merchant's name, so that a merchant is not categorised like another one from the same city.

**Why P2**: Suggestions still work for most rows (1% uncategorised in Oct/Nov) but cross-merchant matches mislabel some.

**Acceptance Criteria**:

1. WHEN a stored rule's base name is compatible with a new lançamento's base name THEN the system SHALL suggest that rule's category, preferring the most recently updated compatible rule.  <!-- CATS-01 -->
2. WHEN no stored rule's base name is compatible THEN the system SHALL compare base names (not full descriptions) by similarity above the existing threshold, preferring the most recently updated rule.  <!-- CATS-02 -->
3. WHEN two merchants differ in their base names but share the city text the bill appends THEN the system SHALL not suggest one's category for the other through that shared text.  <!-- CATS-03 -->
4. WHEN no rule matches THEN the system SHALL leave the lançamento without a category, as today.  <!-- CATS-04 -->

**Independent Test**: with a rule learned from "Restaurante Xsao Paulobra" (Restaurante) and one from "Apple.com/bill" (Assinatura), import "Apple.com/billsao Paulobra" and see Assinatura.

---

## Edge Cases

- WHEN an installment row has a total of 1 ("1/1") THEN the system SHALL not create or link a purchase, as today. <!-- BORDA-01 -->
- WHEN a base name is shorter than 18 characters THEN the system SHALL compare it in full as a prefix (e.g. "livelo" is compatible with "livelo santana de pa bra"). <!-- BORDA-02 -->
- WHEN re-uploading a bill already imported THEN the system SHALL update its rows without creating purchases, as today. <!-- BORDA-03 -->
- WHEN a short merchant name appears with the city glued (October format) and with the city spaced (November format) THEN the system SHALL treat both as the same merchant, on import and in the repair. <!-- BORDA-04 -->

## Implicit-requirement dimensions

| Dimension | Resolution |
| --------- | ---------- |
| Input validation & bounds | Base name rules (BORDA-02); "1/1" rows excluded (BORDA-01). |
| Failure / partial-failure states | The repair is one transaction (REP-03); the upload already runs in one transaction. |
| Idempotency / retry / duplicate handling | REP-02, BORDA-03. |
| Auth boundaries & rate limits | N/A: server-side import and an operator script; two provisioned users. |
| Concurrency / ordering | Two rows of one upload resolving to the same purchase run in the upload's single transaction, as today; ties resolve to the lowest id (PARC-03). |
| Data lifecycle / expiry | Emptied purchases are deleted by the repair (REP-01). |
| Observability | The repair prints what it merged (REP-04). |
| External-dependency failure | N/A: no external service. |
| State-transition integrity | N/A: purchases have no states. |

---

## Requirement Traceability

| Requirement ID | Story | Phase | Status |
| -------------- | ----- | ----- | ------ |
| PARC-01 | P1: One purchase | Specify | Pending |
| PARC-02 | P1: One purchase | Specify | Pending |
| PARC-03 | P1: One purchase | Specify | Pending |
| PARC-04 | P1: One purchase | Specify | Pending |
| PARC-05 | P1: One purchase | Specify | Pending |
| PARC-06 | P1: One purchase | Specify | Pending |
| REP-01 | P1: Repair | Specify | Pending |
| REP-02 | P1: Repair | Specify | Pending |
| REP-03 | P1: Repair | Specify | Pending |
| REP-04 | P1: Repair | Specify | Pending |
| REP-05 | P1: Repair | Specify | Pending |
| CATS-01 | P2: Category suggestion | Specify | Pending |
| CATS-02 | P2: Category suggestion | Specify | Pending |
| CATS-03 | P2: Category suggestion | Specify | Pending |
| CATS-04 | P2: Category suggestion | Specify | Pending |
| BORDA-01 | Edge | Specify | Pending |
| BORDA-02 | Edge | Specify | Pending |
| BORDA-03 | Edge | Specify | Pending |
| BORDA-04 | Edge | Verify fix | Pending |

## Success Criteria

- [ ] On the test project, the three bill formats of one card produce one purchase per real purchase.
- [ ] After the repair runs in production, 31 purchases become 12 and Parcelas shows each once.
- [ ] "Apple.com/billsao Paulobra" is suggested as Assinatura given the rules above.
