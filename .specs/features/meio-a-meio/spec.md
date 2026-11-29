# Meio a Meio Specification

**Approved**: 2026-11-28 - user: "aprovado"

## Problem Statement

The couple finds the current interface lifeless ("zuada, feia, sem vida"). Earlier redesign requests kept returning the same proposal. The product exists for two people splitting one credit card bill, yet nothing on screen shows at a glance whose spending is whose. The "Meio a Meio" direction gives each person a colour that marks everything that belongs to them, across every screen.

## Goals

- [ ] Every screen of the app matches the binding capture's composition and look, in a light and a dark theme.
- [ ] Each person sees whose each lançamento, card and installment is through colour, before reading any name.
- [ ] Every active category has its own icon, never shared, suggested automatically from its name.
- [ ] A divided installment purchase is visible and controllable from Parcelas, and its projection splits by person.

## Out of Scope

| Feature | Reason |
| ------- | ------ |
| Reusable sub-categories | The user raised it, but it is a new capability. It is deferred to a separate feature (context.md, Deferred Ideas). |
| More than 24 icons, or more than 24 active categories | Decided in AD-003. |
| Changing a card's owner only from a given month onward | Decided in AD-004. Ownership stays on the card. |
| Bill due date ("vence 10/dez") | The product stores no due date, and the user chose to drop it (AD-007). |
| New import sources besides the Itaú .xlsx | Not part of the redesign. |
| Changes to categorisation rules (`regra_categorizacao`) | Not part of the redesign. |

---

## Assumptions & Open Questions

| Assumption / decision | Chosen default | Rationale | Confirmed? |
| --------------------- | -------------- | --------- | ---------- |
| Person colour mapping | Tsuyoshi's account is blue and Milena's account is pink, keyed on the account, not on the name. | The user named the colours by person (AD-010). | y |
| Display names | Each account holds a display name, set to "Tsuyoshi" and "Milena". `primeiroNome(email)` is the fallback when none is set. | user: "4 - deve aparecer Milena" (AD-010). | y |
| Theme toggle reach | Every signed-in screen shows the moon/sun toggle in the top bar. The login screens follow the device setting. | The capture draws the toggle in the app's top bar only. | y - agent default, low stakes |
| Category icon on edit | The edit form shows the same 24-icon picker without auto-suggestion. The current icon is selected, and the icons used by other categories are disabled. | Auto-suggestion serves creation. On edit, the user already has an icon. | y - agent default |
| Removing a category | Removing a category frees its icon for other categories. | Stated in the capture and in AD-003. | y |
| Card total on Cartões | Each card shows the gross sum of its lançamentos in the current competência. The person header shows the number of cards and the sum of those cards. | The capture draws one value per card and per person. Divisions belong to lançamentos, not cards. | y - agent default |
| Top categories on Início | "Onde [pessoa] gastou" lists the person's top 3 categories by resolved total in the current competência. | The capture draws 3 rows per person. `obterResumoGastos` already returns categories per person. | y - agent default |
| Início states besides the main one | "Fatura ainda não enviada" and "cartões pendentes" keep today's rules and follow the capture's visual language (dashed notice like "sem dono"). | The capture draws only the main state. Today's rules live in `app/(app)/page.tsx`. | y - agent default |
| Fonts | Bricolage Grotesque for headings and highlighted values, Figtree for everything else, both through `next/font/google`. | The capture's type system. | y |

**Open questions:** none - all resolved or logged above. Q1 to Q4 were answered on 2026-11-28 (AD-007 to AD-010).

---

## User Stories

### P1: Visual system and themes ⭐ MVP

**User Story**: As one of the couple, I want the app in the Meio a Meio look, light or dark as I choose, so that it feels alive and fits my preference.

**Why P1**: Every other story renders inside this system.

**Acceptance Criteria**:

1. The system SHALL render every signed-in screen with the palette, typography (Bricolage Grotesque for headings and highlighted values, Figtree for the rest), pill controls and 16px card corners of `captures/pecas-claro.png` and `captures/pecas-escuro.png`.  <!-- TEMA-01 -->
2. WHEN a signed-in user uses the moon/sun toggle in the top bar THEN the system SHALL switch every screen between the light theme (`captures/inicio-claro.png`) and the dark theme (`captures/inicio-escuro.png`) without a page reload.  <!-- TEMA-02 -->
3. WHEN a signed-in user switches the theme THEN the system SHALL save the choice on that user's account, so the same account opens in that theme on any device.  <!-- TEMA-03 -->
4. WHILE an account has no saved theme the system SHALL follow the device's `prefers-color-scheme` setting.  <!-- TEMA-04 -->
5. IF saving the theme choice fails THEN the system SHALL keep the chosen theme on screen for the session and show the toast "Não foi possível salvar o tema. Ele vale só neste aparelho por enquanto."  <!-- TEMA-05 -->
6. The system SHALL render every text and background pair with a contrast ratio of at least 4.5:1 for normal text and 3:1 for large text and graphical marks, in both themes.  <!-- TEMA-06 -->
7. WHEN a page first loads for an account with a saved theme THEN the system SHALL render that theme in the first paint, with no flash of the other theme.  <!-- TEMA-07 -->

**Independent Test**: sign in, toggle to dark, reload on another browser context with the same account, and see dark. Run the contrast suite in both themes.

---

### P1: Person colours everywhere ⭐ MVP

**User Story**: As one of the couple, I want each person's colour to mark what belongs to them, so that I know whose spending is whose without reading.

**Why P1**: This is the direction's core idea.

**Acceptance Criteria**:

1. The system SHALL render Tsuyoshi's account in blue (`#2443d6` light, `#4a66f7` dark, per AD-011) and the other account in pink (`#d42a6b` light, `#ff6fa5` dark).  <!-- PES-01 -->
2. The system SHALL mark each lançamento, card and installment purchase with its owner's person marker: a filled circle with the initial in that person's colour.  <!-- PES-02 -->
3. WHERE a lançamento or installment purchase is divided the system SHALL show a marker split in half, blue and pink.  <!-- PES-03 -->
4. WHERE a lançamento belongs to a card with no owner the system SHALL show a dashed marker with "?" and hatch the row.  <!-- PES-04 -->
5. The system SHALL show the brand mark as a pill split into blue and pink halves, next to "Fatura a Dois".  <!-- PES-05 -->
6. The system SHALL show each person by the display name saved on their account: "Tsuyoshi" for the blue account and "Milena" for the pink one.  <!-- PES-06 -->
7. IF an account has no saved display name THEN the system SHALL show the name derived from its e-mail by `primeiroNome`.  <!-- PES-07 -->

**Independent Test**: open Lançamentos with one owned, one divided and one ownerless lançamento, and see the three marker kinds.

---

### P1: Início ⭐ MVP

**User Story**: As one of the couple, I want the home screen to show how this month splits between us, so that I see the balance at once.

**Acceptance Criteria**:

1. WHEN a signed-in user opens Início with the current bill uploaded and no pending card THEN the system SHALL show the screen in `captures/inicio-claro.png` (dark: `captures/inicio-escuro.png`), without the due date (AD-007): the month total, a bar split by each person's share of the resolved total with value and percentage, the ownerless notice, each person's top 3 categories, and the installments already committed next month.  <!-- INI-01 -->
2. The system SHALL size each half of the split bar by that person's share of the resolved total, rounded to whole percentages in the labels.  <!-- INI-02 -->
3. WHILE the current bill has ownerless lançamentos the system SHALL show "N lançamentos sem dono, somando R$ X. Eles ainda não entram na divisão." with a "Revisar →" link to Lançamentos filtered by "Sem dono".  <!-- INI-03 -->
4. WHILE the current bill has not been uploaded the system SHALL show the notice "Fatura de [mês] ainda não enviada" with a link to Enviar fatura, in place of the split bar.  <!-- INI-04 -->
5. WHILE a card is pending assignment the system SHALL show "[N] cartão(ões) pendente(s) de mapeamento" with a link to Cartões, in place of the split bar.  <!-- INI-05 -->
6. WHEN a signed-in user opens Início on a window narrower than 768px THEN the system SHALL show the split bar vertically and the navigation as a bottom bar, as in `captures/inicio-celular.png`.  <!-- INI-06 -->
7. IF the home data fails to load THEN the system SHALL show "Não foi possível carregar o resumo agora. Tente novamente em instantes."  <!-- INI-07 -->

**Independent Test**: seed one competência with lançamentos for both people and two ownerless ones, then open Início at 1180px and 360px widths.

---

### P1: Lançamentos ⭐ MVP

**User Story**: As one of the couple, I want the list of lançamentos coloured by person and quick to divide, so that I can review the bill fast.

**Acceptance Criteria**:

1. WHEN a signed-in user opens Lançamentos THEN the system SHALL show the screen in `captures/lancamentos-claro.png` (dark: `captures/lancamentos-escuro.png`): month switcher, person filter, category filter, a list grouped by day, and a fixed side summary with the total, the split bar and each person's value.  <!-- LAN-01 -->
2. WHEN the user picks "Tsuyoshi" or the other person in the person filter THEN the system SHALL list only the lançamentos where that person has a share, as today, and show the total of that person's share.  <!-- LAN-02 -->
3. WHEN the user picks "Divididos" THEN the system SHALL list only divided lançamentos.  <!-- LAN-03 -->
4. WHEN the user picks "Sem dono" THEN the system SHALL list only the lançamentos of cards with no owner, and the filter label SHALL show their count.  <!-- LAN-04 -->
5. WHEN the user opens the split editor on a lançamento THEN the system SHALL show the split bar, the presets "50/50", "60/40", "Tudo [pessoa 1]", "Tudo [pessoa 2]", an exact-amount field, "Remover divisão" and "Salvar divisão", as in `captures/lancamentos-claro.png` plus the field of AD-001.  <!-- LAN-05 -->
6. WHEN the user picks a preset THEN the system SHALL update the split bar and the exact-amount field to that split before saving.  <!-- LAN-06 -->
7. WHEN the user uses "Salvar divisão" THEN the system SHALL save the split, close the editor and show the lançamento with the divided marker.  <!-- LAN-07 -->
8. IF the exact amount is zero or below, or above the lançamento's value THEN the system SHALL keep the editor open and show "O valor da divisão deve ser maior que zero e no máximo R$ [valor]."  <!-- LAN-08 -->
9. WHERE a lançamento belongs to a card with no owner the system SHALL show "cartão final [últimos 4] ainda sem dono" and a "Mapear cartão" link to Cartões.  <!-- LAN-09 -->
10. WHERE a lançamento is an installment the system SHALL show its "n/N" label.  <!-- LAN-10 -->
11. The system SHALL show each lançamento's category as its icon in a neutral tile plus the category name, and "Sem categoria" with a dashed "?" tile when it has none.  <!-- LAN-11 -->
12. WHEN the user saves the split editor with "Tudo [dono do cartão]" selected THEN the system SHALL remove the lançamento's division, so it counts 100% to the card owner; WHEN the lançamento was not divided THEN nothing changes and no error shows.  <!-- LAN-12 -->

**Independent Test**: divide a lançamento with "60/40", check the split bar and the saved amount, then filter by "Divididos".

---

### P1: Cartões with assigned cards ⭐ MVP

**User Story**: As one of the couple, I want to assign new cards in one click and see each person's cards, so that every lançamento has an owner.

**Acceptance Criteria**:

1. WHEN a signed-in user opens Cartões THEN the system SHALL show the screen in `captures/cartoes-claro.png` (dark: `captures/cartoes-escuro.png`): pending cards first, then each person's assigned cards, then rejected cards.  <!-- CAR-01 -->
2. The system SHALL show each pending card with its last 4 digits, the competência where it appeared, its number of lançamentos, their sum, and the date of its first lançamento.  <!-- CAR-02 -->
3. WHEN the user uses "É do [pessoa]" on a pending card THEN the system SHALL assign the card to that person, move it to that person's group painted in their colour, and show the toast "Cartão atribuído."  <!-- CAR-03 -->
4. WHEN the user uses "Não é do casal" on a pending card THEN the system SHALL mark it as not the couple's and list it with "Desfazer", as today.  <!-- CAR-04 -->
5. The system SHALL show, per person, the number of assigned cards and the sum of those cards' lançamentos in the current competência, and per card the sum of its lançamentos in the current competência.  <!-- CAR-05 -->
6. WHEN the user uses "Trocar dono" on an assigned card THEN the system SHALL ask for confirmation with "Todos os lançamentos do cartão final [últimos 4], inclusive de meses anteriores, passarão para [outra pessoa]."  <!-- CAR-06 -->
7. WHEN the user confirms "Trocar dono" THEN the system SHALL assign the card to the other person, move it to that person's group, and recompute every screen's totals.  <!-- CAR-07 -->
8. WHILE no card is pending the system SHALL show "Nenhum cartão pendente de mapeamento." in place of the pending list.  <!-- CAR-08 -->
9. IF assigning, rejecting or changing the owner fails THEN the system SHALL keep the card where it was and show the matching toast ("Falha ao atribuir cartão.", "Falha ao rejeitar cartão.", "Falha ao trocar o dono do cartão.").  <!-- CAR-09 -->

**Independent Test**: assign a pending card, then use "Trocar dono" on it and confirm, and see its lançamentos move person on Lançamentos.

---

### P1: Categorias with unique, suggested icons ⭐ MVP

**User Story**: As one of the couple, I want every category to have its own icon, suggested from its name, so that I recognise categories at a glance.

**Acceptance Criteria**:

1. WHEN a signed-in user opens Categorias THEN the system SHALL show the screen in `captures/categorias-claro.png` (dark: `captures/categorias-escuro.png`): each active category with its icon, name, number of lançamentos in the current competência, a bar of each person's share of that category, and "Editar".  <!-- CAT-01 -->
2. The system SHALL offer a fixed library of 24 icons: carrinho, talheres, café, casa, carro, combustível, coração, remédio, play, música, camiseta, sacola, presente, avião, livro, celular, wi-fi, raio, haltere, pata, tesoura, chave, guarda-chuva, etiqueta.  <!-- CAT-02 -->
3. WHEN the user types a category name THEN the system SHALL select, on every keystroke, the first free icon whose keywords match the name, ignoring case and accents, and show "Sugerido pelo nome: [ícone]".  <!-- CAT-03 -->
4. IF the matching icon belongs to another category and another free icon also matches THEN the system SHALL select the free one and show "O ícone de [ícone] já é de [categoria]. Sugestão alternativa: [ícone livre]".  <!-- CAT-04 -->
5. IF the only matching icon belongs to another category THEN the system SHALL select no icon and show "O ícone de [ícone] já é da categoria [categoria]. Escolha outro abaixo."  <!-- CAT-05 -->
6. IF no keyword matches the name THEN the system SHALL select no icon and show "Nenhuma sugestão para esse nome. Escolha um ícone abaixo."  <!-- CAT-06 -->
7. WHEN the user picks an icon in the grid THEN the system SHALL select it, stop auto-suggesting until the name is cleared, and show "Ícone escolhido: [ícone]".  <!-- CAT-07 -->
8. The system SHALL disable in the grid every icon that belongs to another active category, with "Usado por [categoria]" as its accessible label.  <!-- CAT-08 -->
9. WHEN the user uses "Criar" with a name and an icon THEN the system SHALL create the category, add it to the list and show "Categoria [nome] criada com o ícone de [ícone]."  <!-- CAT-09 -->
10. IF the user uses "Criar" with no icon selected THEN the system SHALL not create the category and show "Escolha um ícone para criar a categoria."  <!-- CAT-10 -->
11. IF the user uses "Criar" with an empty name THEN the system SHALL not create the category and show "Digite o nome da categoria."  <!-- CAT-11 -->
12. IF the user uses "Criar" with the name of an active category THEN the system SHALL not create it and show "Já existe uma categoria chamada [nome]."  <!-- CAT-12 -->
13. IF 24 categories are active THEN the system SHALL disable "Criar" and show "Limite de 24 categorias atingido. Remova uma categoria para liberar um ícone."  <!-- CAT-13 -->
14. IF two users save the same icon at the same time THEN the system SHALL save only the first and show the second "Esse ícone acabou de ser usado por outra categoria. Escolha outro."  <!-- CAT-14 -->
15. The system SHALL reject on the server any create or edit with no icon, an icon outside the library, or an icon used by another active category.  <!-- CAT-15 -->
16. WHEN the migration runs THEN the system SHALL give every active category with no icon, or with an icon shared with an earlier-created category, the icon its name suggests, or else the first free icon in library order.  <!-- CAT-16 -->
17. WHEN the migration assigns a category a free icon because nothing matched or the match was taken THEN the system SHALL flag the category and show "Revise o ícone" next to it on Categorias until someone saves an icon for it.  <!-- CAT-17 -->
18. WHEN the migration runs THEN the system SHALL map the 7 existing icon keys to the new library: mercado→carrinho, transporte→carro, saude→coração, lazer→play, moradia→casa, contas→raio, outro→etiqueta.  <!-- CAT-18 -->

**Independent Test**: type "Pet" and see the paw selected; type "Uber" with Transporte holding the car and see the warning; create "Pet" and see the paw disabled for the next one.

---

### P1: Enviar fatura ⭐ MVP

**User Story**: As one of the couple, I want to upload the monthly bill from anywhere in the app.

**Acceptance Criteria**:

1. The system SHALL show "Enviar fatura" as an outlined pill at the end of the desktop navigation, linking to the upload screen.  <!-- ENV-01 -->
2. WHEN a signed-in user opens Enviar fatura THEN the system SHALL show the screen in `captures/enviar-fatura-claro.png` (dark: `captures/enviar-fatura-escuro.png`): month and year selects, a drop zone for the .xlsx, and "Enviar fatura".  <!-- ENV-02 -->
3. WHEN the user drops or picks an .xlsx file THEN the system SHALL show its file name in the drop zone.  <!-- ENV-03 -->
4. IF the user drops a file that is not .xlsx THEN the system SHALL reject it and show "Envie a planilha .xlsx exportada do Itaú."  <!-- ENV-04 -->
5. WHEN the user uses "Enviar fatura" with a valid file THEN the system SHALL import it with today's import rules and show today's result messages.  <!-- ENV-05 -->
6. WHILE the window is narrower than 768px the system SHALL show an "Enviar fatura" button in the top header, next to the theme toggle, linking to the upload screen (AD-009).  <!-- ENV-06 -->

---

### P2: Parcelas and divided installment purchases

**User Story**: As one of the couple, I want to see what each of us has committed in the coming months, and divide a whole installment purchase at once.

**Why P2**: The visual part matters for the redesign. Dividing a purchase from Parcelas is new behaviour that already half-exists through inheritance.

**Acceptance Criteria**:

1. WHEN a signed-in user opens Parcelas THEN the system SHALL show the screen in `captures/parcelas-claro.png` (dark: `captures/parcelas-escuro.png`): a chart of the next 4 competências stacked by person, and the list of ongoing purchases with owner marker, category, installment value, "n de N" and a row of paid installments in the owner's colour. The chart legend reads "Compras divididas entram na proporção da divisão" (AD-008).  <!-- PAR-01 -->
2. The system SHALL split each future installment between the people by the purchase's current division (the division of its latest imported installment), and give the undivided rest to the card owner.  <!-- PAR-02 -->
3. The system SHALL draw the chart's bars to scale, labelled with each competência's total.  <!-- PAR-03 -->
4. WHEN the user uses "Dividir compra" on a purchase THEN the system SHALL show the split editor with the presets, an exact amount per installment, "Remover divisão" and "Salvar divisão".  <!-- PAR-04 -->
5. WHEN the user saves a purchase's division THEN the system SHALL apply it to the purchase's latest imported installment and leave earlier installments unchanged.  <!-- PAR-05 -->
6. WHEN a new installment of a divided purchase is imported THEN the system SHALL give it the division of the purchase's latest installment, capped at the installment's value, as today.  <!-- PAR-06 -->
7. WHEN the user uses "Remover divisão" on a purchase THEN the system SHALL remove the division from the latest imported installment, so later installments arrive undivided.  <!-- PAR-07 -->
8. WHILE no installment purchase is ongoing the system SHALL show "Nenhuma compra parcelada em andamento no momento."  <!-- PAR-08 -->
9. IF the amount per installment is zero or below, or above the installment's value THEN the system SHALL keep the editor open and show "O valor da divisão deve ser maior que zero e no máximo R$ [valor]."  <!-- PAR-09 -->

**Independent Test**: divide a 10-installment purchase 50/50 from Parcelas, see the chart split it, import the next bill and see the new installment arrive divided.

---

## Edge Cases

- IF a person has no spending in the current competência THEN the system SHALL draw their half of the split bar at 0% and show R$ 0,00. <!-- EDGE-01 -->
- IF a category has no lançamento in the current competência THEN the system SHALL show "nenhum lançamento ainda" and an empty share bar. <!-- EDGE-02 -->
- WHEN a person has no assigned card THEN the system SHALL show "Nenhum cartão" in that person's group. <!-- EDGE-03 -->
- WHEN a lançamento's value is negative (a refund) THEN the system SHALL not offer the split editor for it, as today. <!-- EDGE-04 -->

## Implicit-requirement dimensions

| Dimension | Resolution |
| --------- | ---------- |
| Input validation & bounds | CAT-10 to CAT-13, CAT-15, LAN-08, PAR-09, ENV-04. |
| Failure / partial-failure states | TEMA-05, CAR-09, INI-07. The category migration runs in one transaction (CAT-16). |
| Idempotency / retry / duplicate handling | CAT-12, CAT-14. The migration is idempotent and changes nothing on a second run. |
| Auth boundaries & rate limits | Both accounts can do everything, as today. Rate limits are N/A because the product has two provisioned users. |
| Concurrency / ordering | CAT-14. A database uniqueness rule on the active category's icon backs it. |
| Data lifecycle / expiry | Removing a category frees its icon (AD-003). Removed categories keep their icon in history. |
| Observability | N/A because this is a visual redesign, and failures surface as toasts, as today. |
| External-dependency failure | N/A because fonts are self-hosted by `next/font` at build time. |
| State-transition integrity | Card: pending → assigned ⇄ owner changed, pending → rejected → pending (CAR-03, CAR-04, CAR-06, CAR-07). |

---

## Requirement Traceability

| Requirement ID | Story | Phase | Status |
| -------------- | ----- | ----- | ------ |
| TEMA-01 | P1: Visual system and themes | Design | Pending |
| TEMA-02 | P1: Visual system and themes | Design | Pending |
| TEMA-03 | P1: Visual system and themes | Design | Pending |
| TEMA-04 | P1: Visual system and themes | Design | Pending |
| TEMA-05 | P1: Visual system and themes | Design | Pending |
| TEMA-06 | P1: Visual system and themes | Design | Pending |
| TEMA-07 | P1: Visual system and themes | Design | Pending |
| PES-01 | P1: Person colours | Design | Pending |
| PES-02 | P1: Person colours | Design | Pending |
| PES-03 | P1: Person colours | Design | Pending |
| PES-04 | P1: Person colours | Design | Pending |
| PES-05 | P1: Person colours | Design | Pending |
| PES-06 | P1: Person colours | Design | Pending |
| PES-07 | P1: Person colours | Design | Pending |
| INI-01 | P1: Início | Design | Pending |
| INI-02 | P1: Início | Design | Pending |
| INI-03 | P1: Início | Design | Pending |
| INI-04 | P1: Início | Design | Pending |
| INI-05 | P1: Início | Design | Pending |
| INI-06 | P1: Início | Design | Pending |
| INI-07 | P1: Início | Design | Pending |
| LAN-01 | P1: Lançamentos | Design | Pending |
| LAN-02 | P1: Lançamentos | Design | Pending |
| LAN-03 | P1: Lançamentos | Design | Pending |
| LAN-04 | P1: Lançamentos | Design | Pending |
| LAN-05 | P1: Lançamentos | Design | Pending |
| LAN-06 | P1: Lançamentos | Design | Pending |
| LAN-07 | P1: Lançamentos | Design | Pending |
| LAN-08 | P1: Lançamentos | Design | Pending |
| LAN-09 | P1: Lançamentos | Design | Pending |
| LAN-10 | P1: Lançamentos | Design | Pending |
| LAN-11 | P1: Lançamentos | Design | Pending |
| LAN-12 | P1: Lançamentos | Verify fix | Pending |
| CAR-01 | P1: Cartões | Design | Pending |
| CAR-02 | P1: Cartões | Design | Pending |
| CAR-03 | P1: Cartões | Design | Pending |
| CAR-04 | P1: Cartões | Design | Pending |
| CAR-05 | P1: Cartões | Design | Pending |
| CAR-06 | P1: Cartões | Design | Pending |
| CAR-07 | P1: Cartões | Design | Pending |
| CAR-08 | P1: Cartões | Design | Pending |
| CAR-09 | P1: Cartões | Design | Pending |
| CAT-01 | P1: Categorias | Design | Pending |
| CAT-02 | P1: Categorias | Design | Pending |
| CAT-03 | P1: Categorias | Design | Pending |
| CAT-04 | P1: Categorias | Design | Pending |
| CAT-05 | P1: Categorias | Design | Pending |
| CAT-06 | P1: Categorias | Design | Pending |
| CAT-07 | P1: Categorias | Design | Pending |
| CAT-08 | P1: Categorias | Design | Pending |
| CAT-09 | P1: Categorias | Design | Pending |
| CAT-10 | P1: Categorias | Design | Pending |
| CAT-11 | P1: Categorias | Design | Pending |
| CAT-12 | P1: Categorias | Design | Pending |
| CAT-13 | P1: Categorias | Design | Pending |
| CAT-14 | P1: Categorias | Design | Pending |
| CAT-15 | P1: Categorias | Design | Pending |
| CAT-16 | P1: Categorias | Design | Pending |
| CAT-17 | P1: Categorias | Design | Pending |
| CAT-18 | P1: Categorias | Design | Pending |
| ENV-01 | P1: Enviar fatura | Design | Pending |
| ENV-02 | P1: Enviar fatura | Design | Pending |
| ENV-03 | P1: Enviar fatura | Design | Pending |
| ENV-04 | P1: Enviar fatura | Design | Pending |
| ENV-05 | P1: Enviar fatura | Design | Pending |
| ENV-06 | P1: Enviar fatura | Design | Pending |
| PAR-01 | P2: Parcelas | Design | Pending |
| PAR-02 | P2: Parcelas | Design | Pending |
| PAR-03 | P2: Parcelas | Design | Pending |
| PAR-04 | P2: Parcelas | Design | Pending |
| PAR-05 | P2: Parcelas | Design | Pending |
| PAR-06 | P2: Parcelas | Design | Pending |
| PAR-07 | P2: Parcelas | Design | Pending |
| PAR-08 | P2: Parcelas | Design | Pending |
| PAR-09 | P2: Parcelas | Design | Pending |
| EDGE-01 | Edge cases | Design | Pending |
| EDGE-02 | Edge cases | Design | Pending |
| EDGE-03 | Edge cases | Design | Pending |
| EDGE-04 | Edge cases | Design | Pending |

**Coverage:** 78 total, 0 mapped to tasks, 78 unmapped ⚠️ (tasks not written yet)

---

## Differences from the source

| Source shows | Product shows | Confirmed |
| ------------ | ------------- | --------- |
| D1: Split editor with presets only | Presets plus an exact-amount field | y - AD-001 |
| D2: "vence 10/dez" on Início (desktop and mobile) | Nothing (no due date is stored) | y - AD-007 |
| D3: Parcelas legend "Compras divididas entram metade para cada um" | "Compras divididas entram na proporção da divisão" | y - AD-008 |
| D4: Mobile header with brand and theme toggle only | Brand, "Enviar fatura" button and theme toggle | y - AD-009 |
| D5: Dark-theme blue `#4d6bfa` under white text (4.38:1) | Dark-theme blue `#4a66f7` (4.63:1) | y - AD-011 |
| D6: Split-bar percentage pill as a white 20% tint under white text | Pill as a black 18% tint | y - AD-012 |
| D7: Início with split bar, ownerless notice and a pending-card badge together | With a pending card, the pending-card notice replaces the split bar (INI-05) and the ownerless notice stays (INI-03) | y - AD-013 |
| D8: Form input outlines in the light rule (`#cfd1d8` / `#3a3d46`, 1.5:1) | Input outlines `#878b95` light / `#6b6f7a` dark (3:1 or more); card and divider lines unchanged | y - AD-014 |
| D9: Categorias and Enviar fatura at 528px with no app header or tab bar | The phone layout (header and bottom tab bar) below 768px, with page content clear of the tab bar | y - AD-017 |

## Sources

- `captures/meio-a-meio.html` - binding - the full direction page, published at https://claude.ai/artifact/J6tUHLbB92jq5bmKD2XPtU (version 3). Its working icon-suggestion prototype is the reference for CAT-03 to CAT-09.
- ![pecas-claro](captures/pecas-claro.png) - binding - person markers, buttons and category tags, light
- ![pecas-escuro](captures/pecas-escuro.png) - binding - the same pieces, dark
- ![inicio-claro](captures/inicio-claro.png) - binding - Início, desktop, light
- ![inicio-escuro](captures/inicio-escuro.png) - binding - Início, desktop, dark
- ![inicio-celular](captures/inicio-celular.png) - binding - Início on mobile, light and dark
- ![lancamentos-claro](captures/lancamentos-claro.png) - binding - Lançamentos with the split editor open, light
- ![lancamentos-escuro](captures/lancamentos-escuro.png) - binding - Lançamentos, dark
- ![cartoes-claro](captures/cartoes-claro.png) - binding - Cartões with pending, assigned and rejected cards, light
- ![cartoes-escuro](captures/cartoes-escuro.png) - binding - Cartões, dark
- ![parcelas-claro](captures/parcelas-claro.png) - binding - Parcelas chart and purchase list, light
- ![parcelas-escuro](captures/parcelas-escuro.png) - binding - Parcelas, dark
- ![categorias-claro](captures/categorias-claro.png) - binding - Categorias with the new-category form and icon grid, light
- ![categorias-escuro](captures/categorias-escuro.png) - binding - Categorias, dark
- ![enviar-fatura-claro](captures/enviar-fatura-claro.png) - binding - Enviar fatura, light
- ![enviar-fatura-escuro](captures/enviar-fatura-escuro.png) - binding - Enviar fatura, dark
- `.specs/features/meio-a-meio/context.md` - the user's decisions, in their words
- `.specs/STATE.md` - AD-001 to AD-010

---

## Success Criteria

- [ ] The screens sub-agent judges every capture above as matched in both themes.
- [ ] The contrast suite passes in both themes.
- [ ] The couple can tell whose a lançamento is without reading the name.
