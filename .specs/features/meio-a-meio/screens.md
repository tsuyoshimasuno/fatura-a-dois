# Meio a Meio screens

**Verifier**: independent sub-agent (author != verifier)
**Round**: 2

Round 2 at HEAD `ee127af`, 2026-11-29: a fresh retake of only the pictures with a `differs` row (`parcelas-*`, `categorias-*`, `enviar-fatura-*`, `pecas-*`) on the same setup (`.next/dev` cleared, fresh `seed-walk.ts`, TEST project, port 3100, viewport at the capture's pixel size, scale 1), paths and clicks from the updated Walked line (`/dev/pecas` per AD-018; Enviar fatura scrolled to the bottom). Only the rows marked `differs` in round 1 were reopened, with D9 (AD-017), AD-016 and AD-018 applied; rows marked `same` stay as they were.

Round 1: pictures retaken by this sub-agent at HEAD `1b4bc7c` on 2026-11-29, TEST project only (`seed-walk.ts`, `scripts/dev-test.mts` on port 3100), Playwright Chromium, viewport at each capture's pixel size, scale 1, never resized. Each picture was saved over the walker's `captures/<capture>.running.png`. Theme came from the browser's `prefers-color-scheme` with the account theme unset (TEMA-04). `inicio-celular` was taken after "É do Tsuyoshi" on 4821, as the Walked line says, with two 324x512 shots placed unscaled into the walker's 1080x532 phone-frame canvas. The test DB was then reset with `seed-walk.ts`.

| Screen | Compared with | Verdict | Finding |
| --- | --- | --- | --- |
| `captures/inicio-claro.running.png` | `captures/inicio-claro.png` | matches | D2 and D7 applied |
| `captures/inicio-escuro.running.png` | `captures/inicio-escuro.png` | matches | D2 and D7 applied |
| `captures/inicio-celular.running.png` | `captures/inicio-celular.png` | matches | D2, D4 and D7 applied |
| `captures/lancamentos-claro.running.png` | `captures/lancamentos-claro.png` | matches | D1 applied |
| `captures/lancamentos-escuro.running.png` | `captures/lancamentos-escuro.png` | matches | D1 applied |
| `captures/cartoes-claro.running.png` | `captures/cartoes-claro.png` | matches | |
| `captures/cartoes-escuro.running.png` | `captures/cartoes-escuro.png` | matches | |
| `captures/parcelas-claro.running.png` | `captures/parcelas-claro.png` | matches | round 2: 2 rows now same (AD-016) |
| `captures/parcelas-escuro.running.png` | `captures/parcelas-escuro.png` | matches | round 2: 2 rows now same (AD-016) |
| `captures/categorias-claro.running.png` | `captures/categorias-claro.png` | matches | round 2: 4 rows now same (D9 applied) |
| `captures/categorias-escuro.running.png` | `captures/categorias-escuro.png` | matches | round 2: 4 rows now same (D9 applied) |
| `captures/enviar-fatura-claro.running.png` | `captures/enviar-fatura-claro.png` | matches | round 2: 3 rows now same (D9 applied) |
| `captures/enviar-fatura-escuro.running.png` | `captures/enviar-fatura-escuro.png` | matches | round 2: 3 rows now same (D9 applied) |
| `captures/pecas-claro.running.png` | `captures/pecas-claro.png` | matches | round 2: 5 rows now same (AD-018) |
| `captures/pecas-escuro.running.png` | `captures/pecas-escuro.png` | matches | round 2: 5 rows now same (AD-018) |

### `captures/inicio-claro.running.png`

| Element | Result | Picture draws |
| --- | --- | --- |
| frame: rounded outer border around the whole window | same | note: no outer frame. The frame belongs to the direction page that holds the mock, not to the app |
| top bar: brand pill split blue/pink + "Fatura a Dois" on the left | same | |
| top bar nav: Início (ink pill, active), Lançamentos with badge 4, Cartões with badge 1, Categorias, Parcelas | same | |
| top bar: outlined pill "Enviar fatura", then round moon toggle | same | |
| month line: "Novembro" + "R$ 6.842,30" in the heading face | same | |
| "vence 10/dez" on the right | same | absent, per D2 |
| split bar: blue Tsuyoshi half with 57% pill and value, pink Milena half with 43% pill and value | same | replaced by the dashed "1 cartão(ões) pendente(s) de mapeamento" notice with "Mapear cartões →", per D7 (4821 pending) |
| ownerless notice: dashed "?" marker, "4 lançamentos sem dono, somando R$ 318,90. Eles ainda não entram na divisão.", "Revisar →" on the right, dashed rounded box | same | |
| two columns: "ONDE O TSUYOSHI GASTOU" (blue dot) and "ONDE A MILENA GASTOU" (pink dot) | same | |
| each column: 3 rows of icon tile, category name, bar in the person's colour on a grey track, value; ruled rows | same | Mercado/Restaurantes/Casa and Transporte/Lazer/Casa, same values |
| ink banner: "Dezembro já começa com parcelas comprometidas" + "R$ 1.240,00" | same | |
| arrangement: top bar, month line, bar, notice, two columns, banner, top to bottom | same | note: empty paper below the banner, as the bar's height is gone (D7) |

### `captures/inicio-escuro.running.png`

| Element | Result | Picture draws |
| --- | --- | --- |
| frame: rounded outer border around the whole window | same | note: no outer frame, as in the light picture |
| top bar: brand pill, "Fatura a Dois" | same | |
| top bar nav: Início (light pill, active), Lançamentos 4, Cartões 1, Categorias, Parcelas | same | |
| top bar: outlined "Enviar fatura", round sun toggle | same | |
| month line: "Novembro" + "R$ 6.842,30" | same | |
| "vence 10/dez" | same | absent, per D2 |
| split bar: blue half with 57% and white value, pink half with 43% and dark value | same | replaced by the pending-card notice, per D7 |
| ownerless notice: dashed box, "?" marker, sentence, "Revisar →" | same | |
| two columns of top-3 categories, bars in dark-theme blue and pink on a dark track | same | |
| light banner: "Dezembro já começa com parcelas comprometidas" + "R$ 1.240,00" | same | |
| arrangement: as the light picture | same | |

### `captures/inicio-celular.running.png`

| Element | Result | Picture draws |
| --- | --- | --- |
| canvas: two phone frames side by side, light on the left and dark on the right | same | note: the inner top corners of each frame are square where the shot sits |
| phone header: brand pill + "Fatura a Dois", round moon toggle (light) and sun toggle (dark) | same | plus the outlined "Enviar fatura" button between them, per D4 |
| month line: "Novembro · vence 10/dez" over "R$ 6.842,30" | same | "Novembro" only, per D2. The total is R$ 7.019,20 because 4821 is assigned in this state |
| vertical split bar: blue block on top with value and "Tsuyoshi · 57%", pink block below with value and "Milena · 43%" | same | same drawing. The values are R$ 4.089,00 / 58% and R$ 2.930,20 / 42% from this state's data |
| ownerless notice: dashed "?", "4 sem dono · R$ 318,90", "Revisar →" | same | absent: with no pending card there are no ownerless lançamentos. The capture's bar-plus-notice state is the one D7 replaces. Below the bar the page goes on with "ONDE O TSUYOSHI GASTOU" |
| bottom tab bar: Início (active, filled tile), Lançamentos, Cartões, Categorias, Parcelas | same | note: each tab tile carries its icon, where the capture draws blank tiles |
| dark phone: the same regions in the dark palette, pink half with dark text | same | |

### `captures/lancamentos-claro.running.png`

| Element | Result | Picture draws |
| --- | --- | --- |
| top bar: brand, nav with Lançamentos active (ink pill, badge 4), Cartões 1, "Enviar fatura", moon toggle | same | |
| heading: "Lançamentos", "142 lançamentos na fatura de novembro" | same | |
| month switcher pill: "‹ Novembro 2026 ›" on the right | same | |
| person filter segmented pill: Todos (active), ● Tsuyoshi, ● Milena, ◐ Divididos, dashed ◌ "Sem dono · 4" | same | |
| category filter pill: "Todas as categorias ▾" | same | note: smaller caret |
| list card grouped by day: "SÁBADO, 28 DE NOVEMBRO" header | same | |
| row Pão de Açúcar: T marker, Mercado tag, R$ 312,45 | same | |
| row Netflix open: split marker, Lazer tag, R$ 55,90, tinted background | same | note: "Netflix" is underlined (pointer still over the name after the click) |
| split editor bar: "Tsuyoshi · R$ 27,95" blue, "Milena · R$ 27,95" pink | same | |
| split editor controls: outline pills 50/50, 60/40, Tudo Tsuyoshi, Tudo Milena; "Remover divisão" outline, "Salvar divisão" ink | same | plus the "Valor de Milena R$ 27,95" field above the presets, per D1 |
| "SEXTA, 27 DE NOVEMBRO": hatched ownerless row PAG*JOSEFA LTDA, dashed ? marker, dashed "?" Sem categoria tile, "cartão final 4821 ainda sem dono", underlined "Mapear cartão", greyed R$ 142,00 | same | |
| row Uber: M marker, Transporte tag, R$ 38,90 | same | note: Uber sits above PAG*JOSEFA LTDA within the day |
| "TERÇA, 24 DE NOVEMBRO": Magazine Luiza (M, Casa, "3/10" chip, R$ 249,90), Drogasil (T, Saúde, R$ 89,70) | same | note: Drogasil comes first within the day. Magazine Luiza is the last row in view; the list goes on below the window |
| side summary card: "Total de novembro", "R$ 6.842,30", split bar, T Tsuyoshi R$ 3.912,10, M Milena R$ 2.930,20, dashed ? "Sem dono · 4" R$ 318,90, footnote | same | |
| arrangement: list card on the left, summary card on the right at the top | same | |

### `captures/lancamentos-escuro.running.png`

| Element | Result | Picture draws |
| --- | --- | --- |
| top bar: Lançamentos active (light pill), sun toggle | same | |
| heading, subtitle, month switcher | same | |
| person filter and category filter pills | same | |
| Sábado group: Pão de Açúcar row; Netflix open on a navy tint | same | note: "Netflix" underlined (hover) |
| split editor: blue/pink bar with white and dark labels, preset pills, "Remover divisão", light "Salvar divisão" | same | plus the "Valor de Milena" field, per D1 |
| Sexta group: hatched PAG*JOSEFA LTDA row and Uber row | same | note: Uber first |
| Terça group: Magazine Luiza with "3/10", Drogasil | same | note: Drogasil first; the list goes on below the window |
| side summary card with total, split bar, three people rows, footnote | same | |
| arrangement: list left, summary right | same | |

### `captures/cartoes-claro.running.png`

| Element | Result | Picture draws |
| --- | --- | --- |
| top bar: Cartões active with badge 1 | same | |
| heading "Cartões", "Diga de quem é cada cartão. Os gastos dele vão para a conta dessa pessoa." | same | |
| pending card panel: dark card art "•••• 4821", "Cartão novo na fatura de novembro", "4 lançamentos, R$ 318,90 · primeiro uso em 26/11" | same | note: "primeiro uso em 14/11" from the seed data |
| pending actions: "É do Tsuyoshi" blue pill, "É da Milena" pink pill, "Não é do casal" outline pill | same | |
| Tsuyoshi group: T marker, "Cartões do Tsuyoshi", "2 cartões · R$ … em nov", blue cards 1102 and 7730 with "R$ … em nov" and "Trocar dono" | same | note: values R$ 3.760,05 / 2.776,60 / 983,45 from the seed data |
| Milena group: M marker, "Cartões da Milena", "1 cartão · R$ … em nov", pink card 5519 with value and "Trocar dono" | same | note: R$ 3.082,25 from the seed data |
| rejected row: "•••• 0042 · marcado como "não é do casal"", "Desfazer" outline pill | same | |
| arrangement: pending panel full width, two person groups side by side, rejected row full width | same | |

### `captures/cartoes-escuro.running.png`

| Element | Result | Picture draws |
| --- | --- | --- |
| top bar: Cartões active (light pill), sun toggle | same | |
| heading and subtitle | same | |
| pending panel: grey card art 4821, title, detail line | same | note: 14/11 |
| pending actions: dark-theme blue pill, pink pill with dark text, outline pill | same | |
| Tsuyoshi group with two dark-theme blue cards | same | |
| Milena group with pink card, dark digits | same | |
| rejected row with "Desfazer" | same | |
| arrangement: as light | same | |

### `captures/parcelas-claro.running.png`

| Element | Result | Picture draws |
| --- | --- | --- |
| top bar: Parcelas active (ink pill) | same | |
| heading "Parcelas", "5 compras parceladas em andamento" | same | |
| chart card: "O que já está comprometido", "Soma das parcelas que ainda vão cair, por mês e por pessoa" | same | |
| chart: 4 stacked bars dez/jan/fev/mar, blue under pink, totals 1.240,00 / 1.130,00 / 770,00 / 638,90 above, dashed top guide | same | |
| legend: ● Tsuyoshi, ● Milena, legend text | same | "Compras divididas entram na proporção da divisão", per D3 |
| purchases card: "Compras em andamento" | same | |
| purchase rows: marker, name, category tile + name, row of paid-installment dots in the owner's colour, value and "n de N" on the right | same | round 2: no per-row link; the row itself opens Dividir compra (AD-016). Round 1: an extra "Dividir compra" link on every row |
| the five rows Fast Shop, Clínica Sorriso (split marker, half-and-half dots), Magazine Luiza, Zara, Decathlon, all in view, card closing at the bottom | same | round 2: all five rows in view, card closes above the bottom edge. Round 1: Decathlon scrolled off the window |
| arrangement: chart card left, purchases card right | same | |

### `captures/parcelas-escuro.running.png`

| Element | Result | Picture draws |
| --- | --- | --- |
| top bar: Parcelas active (light pill), sun toggle | same | |
| heading and subtitle | same | |
| chart card title and subtitle | same | |
| chart: 4 stacked bars in dark-theme blue and pink with totals | same | |
| legend | same | "Compras divididas entram na proporção da divisão", per D3 |
| purchases card title | same | |
| purchase rows: marker, name, category, dots, value, "n de N" | same | round 2: no per-row link (AD-016). Round 1: an extra "Dividir compra" link on every row |
| the five rows all in view, card closing at the bottom | same | round 2: all five in view, card closed. Round 1: Decathlon scrolled off the window |
| arrangement: chart left, purchases right | same | |

### `captures/categorias-claro.running.png`

| Element | Result | Picture draws |
| --- | --- | --- |
| window: the page content alone, no app header or tab bar | same | round 2: phone header and five-tab bar, approved by D9 (AD-017); the whole form clears the tab bar. Round 1: header and tab bar not yet approved |
| heading "Categorias", "Compartilhadas pelas duas contas" | same | round 2: still scrolled off the window. Note: with D9's header and tab bar the window has about 560px of content, less than the capture's heading-to-form height, so heading and form cannot share the window; a consequence of D9, not a separate gap |
| category list card: rows of icon tile, name, "N lançamentos em nov", blue/pink share bar, "Editar" outline pill; Mercado, Casa, Transporte in view, card top in view | same | round 2: same drawing of each row; Roupas, Saúde, Transporte in view (alphabetical, seed has 8 categories), card top under the header as a consequence of D9. Note: every row reads "em nov" |
| form card label: "Nova categoria · experimente digitar" | same | round 2: "Nova categoria · experimente digitar". Round 1: "Nova categoria" |
| name field with café tile + "Padaria", ink "Criar" pill to its right | same | note: field outline darker, per D8 |
| "Sugerido pelo nome: café" | same | |
| "Ícone (obrigatório, um por categoria)" and a 3x8 icon grid; café selected with a dark ring; carrinho, talheres, casa, carro, coração, play, camiseta, haltere greyed | same | |
| helper: "Você pode trocar a sugestão clicando em outro ícone. Ícones já usados por outra categoria ficam apagados." | same | |
| arrangement: heading, list card, form card, top to bottom | same | same order; the gaps are covered by the rows above |

### `captures/categorias-escuro.running.png`

| Element | Result | Picture draws |
| --- | --- | --- |
| window: page content alone | same | round 2: phone header with sun toggle and tab bar, approved by D9; form clears the tab bar |
| heading "Categorias" and subtitle | same | round 2: scrolled off the window as a consequence of D9 (see light) |
| category list card with Mercado, Casa, Transporte and the card top in view | same | round 2: Roupas, Saúde, Transporte in view, same row drawing; top cut as a consequence of D9 |
| form label "Nova categoria · experimente digitar" | same | round 2: "Nova categoria · experimente digitar" |
| name field + light "Criar" pill | same | note: outline per D8 |
| "Sugerido pelo nome: café" | same | |
| icon grid with café ringed and used icons greyed | same | |
| helper sentence | same | |
| arrangement: heading, list, form | same | |

### `captures/enviar-fatura-claro.running.png`

| Element | Result | Picture draws |
| --- | --- | --- |
| window: the page content alone, no app header or tab bar | same | round 2: phone header and tab bar, approved by D9 (AD-017). Round 1: not yet approved |
| heading "Enviar fatura", "A planilha .xlsx exportada do Itaú" | same | |
| "Mês" select "Novembro ▾" and "Ano" select "2026 ▾" side by side | same | note: caret at the right edge, outline per D8 |
| dashed drop zone with green file chip "fatura-itau-nov-2026.xlsx" and "Arraste outra planilha para trocar" | same | round 2: whole drop zone above the tab bar (page scrolled to its bottom per the Walked line). Round 1: cut by the tab bar |
| "Enviar fatura" ink submit pill, bottom right | same | round 2: visible bottom right, above the tab bar. Round 1: under the tab bar |

### `captures/enviar-fatura-escuro.running.png`

| Element | Result | Picture draws |
| --- | --- | --- |
| window: page content alone | same | round 2: phone header and tab bar, approved by D9 |
| heading and subtitle | same | |
| Mês and Ano selects | same | note: outline per D8 |
| dashed drop zone with file chip and hint | same | round 2: whole, above the tab bar |
| light "Enviar fatura" submit pill, bottom right | same | round 2: visible above the tab bar |

### `captures/pecas-claro.running.png`

| Element | Result | Picture draws |
| --- | --- | --- |
| region: one card holding a sheet of pieces in two rows | same | round 2: `/dev/pecas` (AD-018), one rounded card, markers and pills on the first row, tags on the second. Round 1: a Lançamentos strip |
| person markers T, M, split, dashed ? in a row, with "Tsuyoshi · Milena · dividido · sem dono" | same | round 2: all four markers and the caption |
| pill buttons: "Salvar" ink, "É do Tsuyoshi" blue, "É da Milena" pink, "Cancelar" outline | same | round 2: all four. Note: pills a little wider |
| category tags: Mercado, Restaurantes, Casa, Transporte, Lazer, Saúde, Roupas, dashed "?" Sem categoria | same | round 2: all eight |
| render: every piece whole inside the window | same | round 2: nothing cut |

### `captures/pecas-escuro.running.png`

| Element | Result | Picture draws |
| --- | --- | --- |
| region: one card holding a sheet of pieces | same | round 2: `/dev/pecas`, one dark card in two rows |
| person markers T, M, split, dashed ? with caption | same | round 2: all four and the caption |
| pill buttons: "Salvar" light, "É do Tsuyoshi" blue, "É da Milena" pink, "Cancelar" outline | same | round 2: all four, pink pill with dark text as in the capture |
| category tags row, 7 tags + dashed Sem categoria | same | round 2: all eight |
| render: every piece whole | same | round 2: nothing cut |
