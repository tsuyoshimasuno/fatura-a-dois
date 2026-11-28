# Project State

## Decisions

### AD-001 (active): Divisão com atalhos e campo de valor exato (meio-a-meio)

**Status**: active
**Date**: 2026-11-28
**Context**: The binding capture draws the split editor with presets only (50/50, 60/40, "Tudo Tsuyoshi", "Tudo Milena"). The current product lets the user type the exact split amount.
**Question asked**: "3. Divisão de um lançamento. a) (recomendado) Os atalhos mais um campo para digitar o valor exato. b) Só os atalhos, como no mock."
**Decision**: Option a. The split editor keeps the capture's presets and adds a field for the exact amount.
**Rationale**: user: "3 - ok ... segue o q recomendou". Presets cover the common cases, and the field keeps uneven amounts possible, which the product already supports.

### AD-002 (active): Tema escolhido fica salvo na conta (meio-a-meio)

**Status**: active
**Date**: 2026-11-28
**Context**: The product offers light and dark themes, and the user picks one.
**Question asked**: "5. Onde o tema escolhido fica salvo. a) (recomendado) Na conta [...] No primeiro acesso, segue o aparelho. b) Em cada aparelho, separadamente."
**Decision**: Option a.
**Rationale**: user: "5 - ok".

### AD-003 (active): Limite de 24 categorias ativas, ícone único (meio-a-meio)

**Status**: active
**Date**: 2026-11-28
**Context**: The icon is mandatory and never repeats, and the library has 24 icons.
**Question asked**: "2. Limite de categorias. a) (recomendado) Máximo de 24 categorias ativas [...] b) Ampliar a biblioteca para uns 40 ícones."
**Decision**: Option a. Reusable sub-categories are deferred to a separate feature.
**Rationale**: user: "2 - manter as 24 categorias, mas pensei em criar sub-categorias e essas subcategorias poderiam ser reutilizadas em outras categorias".

### AD-004 (active): Trocar dono do cartão move todo o histórico (meio-a-meio)

**Status**: active
**Date**: 2026-11-28
**Context**: Ownership lives on `cartao.usuario_id`, so a new owner applies to every lançamento of the card.
**Question asked**: "4. 'Trocar dono' de um cartão. a) (recomendado) Troca tudo, depois de uma confirmação que avisa isso. b) Só vale do mês atual em diante."
**Decision**: Option a.
**Rationale**: user: "4 - ok".

### AD-005 (active): Compra parcelada dividida (meio-a-meio)

**Status**: active
**Date**: 2026-11-28
**Context**: The capture draws a divided installment purchase. `upload.ts` already gives a new installment the division of the latest installment of the same purchase.
**Question asked**: "6. a) projetar pelo dono do cartão [...] b) Criar o conceito de 'compra parcelada dividida'". Follow-ups 6.1 (where to divide), 6.2 (which installments) and 6.3 (editing one installment), each with a recommended option a.
**Decision**: Option b, with 6.1a, 6.2a and 6.3a. Parcelas gets "Dividir compra". The division applies to the latest imported installment and every later one. The latest division carries over. The projection splits by the division.
**Rationale**: user: "6 - criar o conceito de compra parcelada dividida." and "ok para tudo".

### AD-006 (active): Migração dos ícones das categorias existentes (meio-a-meio)

**Status**: active
**Date**: 2026-11-28
**Context**: Existing categories may have no icon or share one. The new rule makes the icon mandatory and unique.
**Question asked**: "1. a) (recomendado) Na migração, o app atribui o ícone sugerido pelo nome; quando estiver ocupado ou nada combinar, entra um ícone livre e a categoria fica marcada 'revise o ícone'. b) bloqueia até alguém escolher."
**Decision**: Option a.
**Rationale**: user: "1 - OK para recomendação".

### AD-007 (active): Sem data de vencimento no Início (meio-a-meio)

**Status**: active
**Date**: 2026-11-28
**Context**: The capture shows "vence 10/dez" on Início, desktop and mobile. The product stores no due date.
**Question asked**: "1. 'vence 10/dez' no Início. a) Remover essa informação. b) Criar uma configuração de vencimento por cartão."
**Decision**: Option a. Início shows no due date.
**Rationale**: user: "1 - remover essa informação".

### AD-008 (active): Legenda de Parcelas na proporção da divisão (meio-a-meio)

**Status**: active
**Date**: 2026-11-28
**Context**: The capture's legend reads "Compras divididas entram metade para cada um". AD-005 allows any split.
**Question asked**: "2. a) Trocar para 'Compras divididas entram na proporção da divisão'. b) Manter o texto como está."
**Decision**: Option a.
**Rationale**: user: "2 - opcao a".

### AD-009 (active): Botão Enviar fatura no cabeçalho do celular (meio-a-meio)

**Status**: active
**Date**: 2026-11-28
**Context**: The capture's mobile header shows only the brand and the theme toggle, and the bottom bar has five tabs.
**Question asked**: "3. a) Incluir um botão 'Enviar fatura' no cabeçalho [...] b) Deixar o envio só no aviso de 'fatura ainda não enviada'."
**Decision**: Option a.
**Rationale**: user: "3 - opcao a".

### AD-010 (active): Nome de exibição guardado na conta (meio-a-meio)

**Status**: active
**Date**: 2026-11-28
**Context**: The product derives display names from e-mails (`primeiroNome`). The user requires the pink account to show "Milena" whatever its e-mail says.
**Question asked**: "4. O nome 'Milena'. [...] O e-mail dela começa com 'milena'? Se não, me diga que nome deve aparecer."
**Decision**: Each account holds a display name. The two accounts are set to "Tsuyoshi" and "Milena". When an account has no display name, the name derived from the e-mail is the fallback. Person colours key on the account, not on the derived name.
**Rationale**: user: "4 - deve aparecer Milena".

## Handoff

Feature `meio-a-meio`, branch `tlc-spec-driven-test`, as of 2026-11-28:
- Spec approved: "aprovado".
- Design approach confirmed: reskin in place, plus a separate Supabase test project.
- `tasks.md` drafted: 33 tasks, 85 checks, `validate_tasks.py` with 0 errors (6 `Tests: none` warnings, each matching a matrix "none" layer).

Waiting for: task approval, the sub-agent batch decision, and the user's `.env.test.local` for the test Supabase project.
