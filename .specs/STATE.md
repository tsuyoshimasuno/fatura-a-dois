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

### AD-011 (active): Azul do tema escuro passa no contraste (meio-a-meio)

**Status**: active
**Date**: 2026-11-28
**Context**: White text on the capture's dark-theme blue `#4d6bfa` is 4.38:1, below TEMA-06's 4.5:1.
**Question asked**: "No tema escuro, o texto branco sobre o azul do Tsuyoshi (#4d6bfa) tem contraste 4,38 [...] Azul um tom abaixo (#4a66f7, 4,63) ou texto preto sobre azul?"
**Decision**: Dark-theme blue becomes `#4a66f7`; text on it stays white.
**Rationale**: user chose "Azul um tom abaixo (Recomendado)".

### AD-012 (active): Pílula de porcentagem com véu escuro (meio-a-meio)

**Status**: active
**Date**: 2026-11-28
**Context**: The split-bar percentage pill is a white 20% tint under white text: 3.71:1 on light pink, 3.18:1 on dark blue.
**Question asked**: "A pílula de porcentagem na barra de divisão [...] Fundo escuro translúcido ou sem pílula?"
**Decision**: The pill uses a black 18% tint in both themes.
**Rationale**: user chose "Fundo escuro translúcido (Recomendado)".

### AD-013 (active): Início com cartão pendente (meio-a-meio)

**Status**: active
**Date**: 2026-11-28
**Context**: The capture shows the split bar, the ownerless notice and a pending-card badge together. Ownerless lançamentos exist only while a card is pending, and INI-05 replaces the split bar in that state.
**Question asked**: "Manter assim ou mostrar a barra sempre?"
**Decision**: Keep INI-05: with a pending card, the pending-card notice replaces the split bar and the ownerless notice (INI-03) stays.
**Rationale**: user chose "Manter assim (Recomendado)".

### AD-014 (active): Contorno dos campos de digitar com 3:1 (meio-a-meio)

**Status**: active
**Date**: 2026-11-28
**Context**: The binding outline token `--inb` (`#cfd1d8` light, `#3a3d46` dark) gives 1.5:1 against the surfaces. Form inputs need 3:1 to be identifiable, and the login inputs looked outline-less.
**Question asked**: "As bordas dos campos de formulário [...] Escurecer só os campos, escurecer todas as bordas, ou manter como está?"
**Decision**: Text inputs, selects and textareas get a stronger outline: `#878b95` light, `#6b6f7a` dark, both 3:1 or more on card and paper. Card and divider lines keep the capture's light rule as decoration.
**Rationale**: user chose "Escurecer só os campos (Recomendado)".

### AD-015 (active): "Tudo [dono]" desfaz a divisão (meio-a-meio)

**Status**: active
**Date**: 2026-11-29
**Context**: The Verifier found that saving the split editor with "Tudo [dono do cartão]" always fails with the LAN-08 zero-amount message.
**Question asked**: "O atalho 'Tudo [dono do cartão]' hoje sempre dá erro ao salvar. O que ele deve fazer? Desfazer a divisão ou esconder o atalho?"
**Decision**: Saving with "Tudo [dono]" removes the division; on an undivided lançamento nothing changes. New criterion LAN-12.
**Rationale**: user chose "Desfazer a divisão (Recomendado)".

### AD-016 (active): Dividir compra ao clicar na compra em Parcelas (meio-a-meio)

**Status**: active
**Date**: 2026-11-29
**Context**: The screens judge found an extra "Dividir compra" link on every Parcelas row, which the capture does not draw and which pushes the list past the window. PAR-04 requires the action without placing it.
**Question asked**: "Clicar na compra ou manter o link?"
**Decision**: The purchase row is the control that opens "Dividir compra", as the lançamento name does in Lançamentos. No visible link per row.
**Rationale**: user chose "Clicar na compra (Recomendado)".

### AD-017 (active): Layout de celular nas capturas de 528px (meio-a-meio)

**Status**: active
**Date**: 2026-11-29
**Context**: The Categorias and Enviar fatura captures are 528px wide, where INI-06/ENV-06 put the app in the phone layout. On Enviar fatura the submit button sits under the tab bar.
**Question asked**: "Aceitar o celular e corrigir, ou layout de computador até 500px?"
**Decision**: The phone header and tab bar at 528px are an approved difference (D9). Page content must clear the tab bar (the submit button visible), and the form label reads "Nova categoria · experimente digitar" as in the capture.
**Rationale**: user chose "Aceitar o celular e corrigir (Recomendado)".

### AD-018 (active): Página interna da folha de peças (meio-a-meio)

**Status**: active
**Date**: 2026-11-29
**Context**: No product screen shows every piece of `captures/pecas-*.png` at once, so C1/C2 cannot be judged.
**Question asked**: "Página interna só de teste ou conferir nas telas?"
**Decision**: Add `/dev/pecas`, rendering the pieces sheet with the real components. It returns not-found in production (`NODE_ENV=production` and on Vercel).
**Rationale**: user chose "Página interna só de teste (Recomendado)".

## Handoff

Feature `meio-a-meio`, branch `tlc-spec-driven-test`, as of 2026-11-28:
- Spec approved: "aprovado".
- Design approach confirmed: reskin in place, plus a separate Supabase test project.
- `tasks.md` drafted: 33 tasks, 85 checks, `validate_tasks.py` with 0 errors (6 `Tests: none` warnings, each matching a matrix "none" layer).

Waiting for: task approval, the sub-agent batch decision, and the user's `.env.test.local` for the test Supabase project.
