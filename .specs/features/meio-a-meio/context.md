# Meio a Meio Context

**Gathered:** 2026-11-28
**Spec:** `.specs/features/meio-a-meio/spec.md`
**Status:** Gathering. Open questions are pending with the user.

---

## Feature Boundary

Full visual redesign of Fatura a Dois in the "Meio a Meio" direction. Every screen (Início, Lançamentos, Cartões, Categorias, Parcelas, Enviar fatura, plus the shared chrome) follows the binding capture `captures/meio-a-meio.html`. The redesign also brings in three behaviour changes that the capture draws and the user approved:
- light and dark themes, chosen by the user
- a list of assigned cards grouped by person
- a mandatory, unique icon per category, suggested automatically from the category name

The BMad design docs (`bmad-output/planning-artifacts/ux-designs/**`) are not a source of truth for this feature.

---

## Implementation Decisions

### Direction
- User chose direction 1, "Meio a meio", out of three proposals: "da opção 1 meio a meio."
- Each person has their own colour, and that colour marks everything that belongs to them. Divided items show both colours side by side. Items with no owner are always dashed or hatched.

### Person colours
- Tsuyoshi is blue and Milena is pink: "eu quero para a opção 1 que a minha cor seja azul. E para a minha esposa seja rosa."
- The wife's name is Milena: "Mude o nome da esposa para Milena."

### Theme
- The product offers both a light and a dark theme, and the user picks one: "eu quero que tenha tanto a opção clara como escura, o usuário vai escolher."

### Assigned cards
- The list of cards already assigned to each person ships in this feature: "eu quero que essa funcionalidade entre agora."

### Categories
- Categories first kept their own colours ("as categorias elas devem ter cada uma sua cor própria"). The user then reversed this: "Na verdade, eu não quero que tenha cor, eu quero que cada categoria tenha o seu próprio ícone."
- Icons are mandatory and never repeat: "O ícone da categoria ele deve ser obrigatório e não deve se repetir."
- The icon is suggested automatically from the name: "conforme eu colocasse o nome de uma categoria, esse ícone fosse sugerido para essa categoria. Automaticamente."
- The capture includes a working prototype with a library of 24 icons and a keyword-based suggestion.

### Existing categories (migration)
- The migration assigns each existing category the icon its name suggests. When that icon is taken, or no keyword matches, the category gets a free icon and is flagged "revise o ícone". User: "1 - OK para recomendação".

### Category limit
- Active categories are capped at 24, one per icon. Creating a 25th shows a clear message. Removing a category frees its icon. User: "2 - manter as 24 categorias". The rest of that answer (sub-categories) is under Deferred Ideas.

### Dividing a lançamento
- The split editor offers the presets 50/50, 60/40, "tudo de um", plus a field for an exact amount. User: "3 - ok ... segue o q recomendou".

### Changing a card's owner
- "Trocar dono" moves every lançamento of that card to the new owner, past months included, after a confirmation that says so. User: "4 - ok".

### Theme persistence
- The chosen theme is saved on the account, so it follows the user across devices. On the first visit the theme follows the device setting. User: "5 - ok".

### Divided installment purchases
- The user chose the new concept of a divided installment purchase, where dividing the purchase splits its future installments automatically: "6 - criar o conceito de compra parcelada dividida." 
- Code finding: `upload.ts` already gives a new installment the division of the latest installment of the same purchase (`obterDivisaoHerdadaDaCompra`). The new concept makes that visible and controllable. User: "ok para tudo" to the three follow-ups:
  - 6.1: divide a purchase from Parcelas ("Dividir compra", same presets plus an amount per installment). Dividing one installment in Lançamentos keeps working.
  - 6.2: dividing from Parcelas applies to the latest imported installment and every later one. Earlier months stay unchanged.
  - 6.3: changing one installment's division in Lançamentos keeps today's rule. The latest division carries over to the next installments.
- The Parcelas projection and list split future installments by the purchase's current division, not only by the card owner.

### Agent's Discretion

None yet.

### Declined / Undiscussed Gray Areas → Assumptions

- Person colour mapping: the account whose display name (derived from the e-mail) is Tsuyoshi is blue, and the other is pink. Stated to the user and not contested.
- "Enviar fatura" on mobile goes in the header and in the Início "fatura ainda não enviada" notice. Stated to the user and not contested.

---

## Specific References

- The binding capture is `captures/meio-a-meio.html`, published at https://claude.ai/artifact/J6tUHLbB92jq5bmKD2XPtU (version 3).
- The user's main complaint with BMad: "sempre que peço pra mudar o design, layout do meu site, continua a mesma proposta". The redesign must not inherit the current dark "Fintech" theme or the SnowUI/shadcn look.

---

## Deferred Ideas

- **Reusable sub-categories.** The user raised this while answering the category-limit question: "pensei em criar sub-categorias e essas subcategorias poderiam ser reutilizadas em outras categorias". It is a new capability that changes the data model and categorisation, so it becomes a separate feature after this one.
