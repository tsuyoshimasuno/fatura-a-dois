# LESSONS - auto-maintained by scripts/lessons.py

> Machine-owned. Do NOT hand-edit. Changes are overwritten on the next `lessons.py` write.
> Canonical state lives in `.specs/lessons.json`. Edit lessons only via the script.
> promote_threshold=2 distinct features · window_days=45 · quarantine_threshold=2

## Confirmed (load these at Plan/Checks)

Corroborated across multiple features. Safe to apply as guidance.

_none_

## Candidates (under observation - do NOT load as guidance yet)

Seen once or not yet corroborated. Tracked, not trusted.

### L-001 - Test a persisted preference from a context that already holds its cache cookie, not only from a fresh context.
- signal: `weak_test` · recurrence: 1 feature(s) · scope: `e2e` · harmful: 0
- features: meio-a-meio
- evidence: C4 (e2e)
- last seen: 2026-11-29T14:48:27Z

### L-002 - When a form has several validations, test the one whose input also trips an earlier check, so the order is proved.
- signal: `weak_test` · recurrence: 1 feature(s) · scope: `e2e` · harmful: 0
- features: meio-a-meio
- evidence: C58 (e2e)
- last seen: 2026-11-29T14:48:27Z

### L-003 - Never prove a criterion with a walk the Walked line does not actually describe; prefer an e2e for error and empty states.
- signal: `gate_fail` · recurrence: 1 feature(s) · scope: `tasks` · harmful: 0
- features: meio-a-meio
- evidence: C23 (tasks)
- last seen: 2026-11-29T14:48:28Z

### L-004 - When behaviour branches on the person (blue or pink), test both branches.
- signal: `weak_test` · recurrence: 1 feature(s) · scope: `e2e` · harmful: 0
- features: meio-a-meio
- evidence: C86 (e2e)
- last seen: 2026-11-29T14:48:28Z

### L-005 - Check a binding palette against the contrast criterion during Specify, before the captures bind.
- signal: `spec_precision_gap` · recurrence: 1 feature(s) · scope: `spec` · harmful: 0
- features: meio-a-meio
- evidence: TEMA-06 (spec)
- last seen: 2026-11-29T14:48:28Z

### L-006 - A capture that draws a component sheet needs a running page for it, planned in tasks, or it can never be judged.
- signal: `ac_gap` · recurrence: 1 feature(s) · scope: `tasks` · harmful: 0
- features: meio-a-meio
- evidence: C1 (tasks)
- last seen: 2026-11-29T14:48:28Z

### L-007 - Specify what saving each preset does, including the one that zeroes the other side.
- signal: `spec_precision_gap` · recurrence: 1 feature(s) · scope: `spec` · harmful: 0
- features: meio-a-meio
- evidence: LAN-05 (spec)
- last seen: 2026-11-29T14:48:28Z

### L-008 - Test text-identity rules against every format the source has shipped, glued and spaced, short and long names.
- signal: `weak_test` · recurrence: 1 feature(s) · scope: `parcelas` · harmful: 0
- features: parcelas-duplicadas
- evidence: C1 (parcelas)
- last seen: 2026-11-29T19:52:40Z

### L-009 - When a criterion says 'no match creates new', vary only the key field under test, keeping everything else identical.
- signal: `weak_test` · recurrence: 1 feature(s) · scope: `tests` · harmful: 0
- features: parcelas-duplicadas
- evidence: C3 (tests)
- last seen: 2026-11-29T19:52:40Z

### L-010 - For a 'must not match' rule, test inputs that share a common prefix (payment processors) as well as different starts.
- signal: `weak_test` · recurrence: 1 feature(s) · scope: `categorizacao` · harmful: 0
- features: parcelas-duplicadas
- evidence: C17 (categorizacao)
- last seen: 2026-11-29T19:52:40Z

### L-011 - Check test fixtures against production data shape before keying identity on a field; unrealistic fixtures hide or fake regressions.
- signal: `gate_fail` · recurrence: 1 feature(s) · scope: `tests` · harmful: 0
- features: parcelas-duplicadas
- evidence: PAR-06 (tests)
- last seen: 2026-11-29T19:52:41Z

## Quarantined (failed when applied - ignore)

A confirmed lesson that recurred alongside failure. Kept for the maintainer to review.

_none_
