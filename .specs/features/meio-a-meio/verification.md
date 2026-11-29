# Meio a Meio verification

**Verdict**: FAIL
**Proofs**: `proofs.md` at 1b4bc7c
**Verifier**: independent sub-agent (author != verifier)

## Checks

| Check | Test | Holds |
| --- | --- | --- |
| C1 | `browser captures/pecas-claro.running.png` | not judged here - picture, screens.md |
| C2 | `browser captures/pecas-escuro.running.png` | not judged here - picture, screens.md |
| C3 | `e2e/meio-a-meio/navegacao.spec.ts` `TEMA-02: o botão troca entre claro e escuro sem recarregar a página` | yes - class, body colour both ways, and a window marker that would vanish on reload |
| C4 | `e2e/meio-a-meio/navegacao.spec.ts` `TEMA-03: o tema trocado abre igual em outra sessão da mesma conta` | no - the second context has no `tema` cookie, and the fixture strips that cookie (`e2e/fixtures/auth.ts`). A device that has opened the app before keeps its old theme, because the cookie wins over the account's theme (see findings) |
| C5 | `e2e/meio-a-meio/tema.spec.ts` `TEMA-04: sem tema salvo, um aparelho no modo escuro abre o app escuro` | yes - SSR has no class, the device in dark mode renders dark, and the light twin test covers the other side |
| C6 | `e2e/meio-a-meio/navegacao.spec.ts` `TEMA-05: se salvar o tema falhar, o tema fica na tela e aparece o aviso` | yes - exact toast, theme kept, and kept after a reload |
| C7 | `e2e/meio-a-meio/contraste.spec.ts` `TEMA-06: ... no tema claro/escuro` | yes - every visible text and person mark, both themes, 1180px and 375px. Gap: `fundo()` reads only `background-color`, so text on the hatched ownerless row is measured without the hatch (minor finding) |
| C8 | `e2e/meio-a-meio/tema.spec.ts` `TEMA-07: o HTML do servidor já traz o tema salvo na conta, sem cookie no aparelho` | yes - raw SSR `<html class>` checked for dark and for light |
| C9 | `e2e/meio-a-meio/inicio.spec.ts` `PES-01: no tema claro, o Tsuyoshi aparece em #2443d6 e a Milena em #d42a6b` | no - only the light values. PES-01 also fixes `#4a66f7` and `#ff6fa5` in dark, and no test asserts them |
| C10 | `e2e/meio-a-meio/lancamentos.spec.ts` `PES-02: cada lançamento mostra o marcador do dono, com a inicial na cor da pessoa` | yes - the initial and the exact colour for both people |
| C11 | `e2e/meio-a-meio/lancamentos.spec.ts` `PES-03: um lançamento dividido mostra o marcador metade azul, metade rosa` | yes - a gradient containing both exact colours |
| C12 | `e2e/meio-a-meio/lancamentos.spec.ts` `PES-04: ... marcador tracejado com "?" numa linha hachurada` | yes - "?", a dashed border and a repeating-gradient row |
| C13 | `browser captures/pecas-claro.running.png` | not judged here - picture, screens.md |
| C14 | `e2e/meio-a-meio/inicio.spec.ts` `PES-06: os nomes vêm do perfil de cada conta: "Tsuyoshi" e "Milena"` | yes - changing `nome_exibicao` changes the heading, so the name is not hard-coded |
| C15 | `lib/meio-a-meio/pessoas.test.ts` `PES-07: sem nome salvo, mostra o nome derivado do e-mail por primeiroNome` | yes - null, undefined, empty and blank names |
| C16 | `browser captures/inicio-claro.running.png` | not judged here - picture, screens.md |
| C17 | `browser captures/inicio-escuro.running.png` | not judged here - picture, screens.md |
| C18 | `lib/meio-a-meio/divisao.test.ts` `INI-02: cada metade segue a parte da pessoa, em inteiros que somam 100` | yes - exact values, a rounding sweep that always sums to 100, and the page uses `percentuais` with flex-grow by cents |
| C19 | `e2e/meio-a-meio/inicio.spec.ts` `INI-03: o aviso mostra quantos lançamentos estão sem dono, a soma e "Revisar →"...` | yes - the exact sentence with count and sum, and the link URL with the filter |
| C20 | `lib/meio-a-meio/resumo.test.ts` `INI-04: sem lançamento na competência, o estado é "fatura não enviada"` | yes for the rule, including precedence over a pending card. The page text "Fatura de [mês] ainda não enviada" and its link are not asserted (minor finding) |
| C21 | `lib/meio-a-meio/resumo.test.ts` `INI-05: com cartão pendente, o estado é "cartões pendentes"` | yes for the rule. The page text and its link to Cartões are not asserted (same minor finding) |
| C22 | `browser captures/inicio-celular.running.png` | not judged here - picture, screens.md |
| C23 | `walk - make the test project's database unreachable, open Início and read the message` | no - the `**Walked:**` line in tasks.md records no walk with the database unreachable and never quotes the INI-07 message. `proofs.md` passes it only because a Walked line exists |
| C24 | `browser captures/lancamentos-claro.running.png` | not judged here - picture, screens.md |
| C25 | `browser captures/lancamentos-escuro.running.png` | not judged here - picture, screens.md |
| C26 | `lib/meio-a-meio/lancamentos.test.ts` `LAN-02: a pessoa vê os lançamentos em que tem parte...` | yes - holder with a remainder, recipient, and a full transfer dropping the holder. `LAN-02: o total com pessoa soma só a parte dela` asserts the total. The view calls `filtrarLancamentos`/`somarParte` |
| C27 | `lib/meio-a-meio/lancamentos.test.ts` `LAN-03: "Divididos" lista só os lançamentos divididos` | yes |
| C28 | `lib/meio-a-meio/lancamentos.test.ts` `LAN-04: "Sem dono" lista só os lançamentos de cartão sem dono, e o rótulo conta quantos são` | yes - plus e2e `LAN-04` asserts the label "Sem dono · 3" |
| C29 | `e2e/meio-a-meio/lancamentos.spec.ts` `LAN-05: o editor de divisão mostra a barra, os atalhos, o campo de valor exato...` | yes |
| C30 | `lib/meio-a-meio/divisao.test.ts` `LAN-06: 60/40 de R$ 55,90 dá R$ 33,54 para a pessoa 1 e R$ 22,36 para a pessoa 2` | yes - and e2e `LAN-06` asserts the field and bar after the click |
| C31 | `e2e/meio-a-meio/lancamentos.spec.ts` `LAN-07: "Salvar divisão" salva, fecha o editor e mostra o marcador de dividido` | yes - the editor closes, the marker persists after a reload, and the saved amount is read back |
| C32 | `lib/meio-a-meio/divisao.test.ts` `LAN-08: zero, negativo ou acima do valor é recusado com a mensagem exata` | yes - 0, negative, value+1 and the exact string. The e2e confirms the editor stays open |
| C33 | `e2e/meio-a-meio/lancamentos.spec.ts` `LAN-09: o lançamento sem dono mostra "cartão final 4821 ainda sem dono"...` | yes |
| C34 | `e2e/meio-a-meio/lancamentos.spec.ts` `LAN-10: a parcela mostra "3/10"` | yes |
| C35 | `e2e/meio-a-meio/lancamentos.spec.ts` `LAN-11: a categoria aparece com o ícone num quadrado neutro...` | yes |
| C36 | `browser captures/cartoes-claro.running.png` | not judged here - picture, screens.md |
| C37 | `browser captures/cartoes-escuro.running.png` | not judged here - picture, screens.md |
| C38 | `server/ingestao/mapear-cartao.integ.test.ts` `CAR-02 o cartão pendente traz a competência em que apareceu, a quantidade, a soma e o primeiro uso` | yes - exact values, plus a two-competência case and a card with no lançamento |
| C39 | `e2e/meio-a-meio/cartoes.spec.ts` `CAR-03: "É do Tsuyoshi" atribui o cartão...` | yes - toast, group, blue colour and new group totals |
| C40 | `e2e/meio-a-meio/cartoes.spec.ts` `CAR-04: "Não é do casal" lista o cartão como marcado, com "Desfazer"` | yes |
| C41 | `server/ingestao/mapear-cartao.integ.test.ts` `CAR-05 por pessoa, azul primeiro, cada cartão com os 4 dígitos e a soma dos lançamentos da competência` | yes - per-card gross sum in the competência only. The per-person count and sum render in the page and are held by e2e `CAR-01`/`CAR-03` ("1 cartão · R$ 309,90", "2 cartões · R$ 621,70") |
| C42 | `e2e/meio-a-meio/cartoes.spec.ts` `CAR-06: "Trocar dono" pede confirmação com o texto exato...` | yes |
| C43 | `server/ingestao/trocar-dono-cartao.integ.test.ts` `CAR-07 o cartão passa para a outra pessoa com todos os lançamentos, inclusive de meses passados` | yes - last month's summary moves too |
| C44 | `e2e/meio-a-meio/cartoes.spec.ts` `CAR-08: sem cartão pendente, aparece "Nenhum cartão pendente de mapeamento."` | yes |
| C45 | `server/ingestao/trocar-dono-cartao.integ.test.ts` `CAR-09 um cartão inválido devolve "Falha ao trocar o dono do cartão." e nenhum cartão muda` | yes for the server message and the unchanged rows. Of CAR-09's three toasts, only "Falha ao atribuir cartão." is asserted on the page (minor finding) |
| C46 | `browser captures/categorias-claro.running.png` | not judged here - picture, screens.md |
| C47 | `browser captures/categorias-escuro.running.png` | not judged here - picture, screens.md |
| C48 | `lib/meio-a-meio/icones.test.ts` `CAT-02: tem exatamente os 24 ícones nomeados, na ordem da biblioteca` | yes |
| C49 | `lib/meio-a-meio/icones.test.ts` `CAT-03: ignora caixa e acentos ("FARMÁCIA" sugere remédio)` | yes - with the "Pet", prefix and first-in-order cases; the keystroke wiring is shown in e2e `CAT-07` |
| C50 | `lib/meio-a-meio/icones.test.ts` `CAT-04: com o ícone casado ocupado e outro livre casando, sugere o livre com a mensagem alternativa` | yes - exact message |
| C51 | `lib/meio-a-meio/icones.test.ts` `CAT-05: "Uber" com o carro ocupado não seleciona nada e nomeia a dona` | yes - exact message |
| C52 | `lib/meio-a-meio/icones.test.ts` `CAT-06: um nome sem palavra-chave não seleciona nada e mostra a mensagem` | yes |
| C53 | `e2e/meio-a-meio/categorias.spec.ts` `CAT-07: escolher um ícone na grade para a sugestão automática até o nome ser apagado` | yes |
| C54 | `e2e/meio-a-meio/categorias.spec.ts` `CAT-08: os ícones de outras categorias ficam desabilitados, com "Usado por [categoria]"` | yes - disabled plus the exact accessible name |
| C55 | `e2e/meio-a-meio/categorias.spec.ts` `CAT-09: "Criar" cria a categoria...` | yes |
| C56 | `e2e/meio-a-meio/categorias.spec.ts` `CAT-10: "Criar" sem ícone escolhido não cria...` | yes |
| C57 | `e2e/meio-a-meio/categorias.spec.ts` `CAT-11: "Criar" com o nome vazio não cria...` | yes |
| C58 | `e2e/meio-a-meio/categorias.spec.ts` `CAT-12: "Criar" com o nome de uma categoria ativa não cria...` | no - the test picks "livro" before "Criar". Without a manual pick, typing an existing name such as "Transporte" selects no icon (CAT-05), and the form shows "Escolha um ícone para criar a categoria." instead of the CAT-12 message |
| C59 | `server/categorizacao/gerenciar-categorias.integ.test.ts` `CAT-13 com 24 categorias ativas, a 25ª é recusada com a mensagem do limite` | no - this proves the server refusal. CAT-13 fixes that "Criar" is disabled and the message shows on the page (`categorias-view.tsx:108-170`), and no test reaches that |
| C60 | `server/categorizacao/gerenciar-categorias.integ.test.ts` `CAT-14 dois usuários salvando o mesmo ícone ao mesmo tempo...` | yes - a real held transaction, the exact message, and only the first row kept |
| C61 | `server/categorizacao/gerenciar-categorias.integ.test.ts` `CAT-15 o servidor recusa criar sem ícone, com ícone fora da biblioteca ou com ícone de outra categoria ativa` | yes - plus the edit twin |
| C62 | `lib/meio-a-meio/icones.test.ts` `CAT-16: um ícone repetido fica com a categoria criada antes...` | yes - with the null, unknown-key, fallback and idempotence cases |
| C63 | `e2e/meio-a-meio/categorias.spec.ts` `CAT-17: a categoria que ganhou ícone na migração mostra "Revise o ícone"...` | yes |
| C64 | `lib/meio-a-meio/icones.test.ts` `CAT-18: as 7 chaves antigas viram seus ícones novos` | yes |
| C65 | `e2e/meio-a-meio/navegacao.spec.ts` `ENV-01: a navegação do computador termina com a pílula de contorno "Enviar fatura"...` | yes |
| C66 | `browser captures/enviar-fatura-claro.running.png` | not judged here - picture, screens.md |
| C67 | `browser captures/enviar-fatura-escuro.running.png` | not judged here - picture, screens.md |
| C68 | `e2e/meio-a-meio/enviar-fatura.spec.ts` `ENV-03: escolher uma planilha .xlsx mostra o nome dela na área de envio` | yes - pick and drop |
| C69 | `e2e/meio-a-meio/enviar-fatura.spec.ts` `ENV-04: soltar um arquivo que não é .xlsx é recusado...` | yes - drop and pick |
| C70 | `walk - upload an Itaú .xlsx on the test project and read the result message and the new lançamentos` | no - the Walked line says the .xlsx was picked "(not submitted)", and that no real Itaú .xlsx exists on the test project. No import was walked |
| C71 | `e2e/meio-a-meio/navegacao.spec.ts` `ENV-06: abaixo de 768px o cabeçalho mostra "Enviar fatura" ao lado do botão de tema` | yes |
| C72 | `browser captures/parcelas-claro.running.png` | not judged here - picture, screens.md |
| C73 | `browser captures/parcelas-escuro.running.png` | not judged here - picture, screens.md |
| C74 | `lib/meio-a-meio/parcelas.test.ts` `PAR-02: parcela dividida dá o valor herdado ao destinatário e o resto ao dono do cartão` | yes - plus the cap, ownerless and order cases, and e2e `PAR-02` checks the chart halves |
| C75 | `lib/meio-a-meio/parcelas.test.ts` `PAR-03: as barras são proporcionais ao total de cada competência...` | no - heights only. PAR-03 also fixes that each bar is labelled with its competência's total, and nothing asserts the label |
| C76 | `e2e/meio-a-meio/parcelas.spec.ts` `PAR-04: "Dividir compra" abre o editor com os atalhos, o valor por parcela...` | yes |
| C77 | `server/parcelas/dividir-compra.integ.test.ts` `PAR-05 dividir a compra muda só a última parcela importada; as anteriores ficam como estavam` | yes |
| C78 | `server/parcelas/dividir-compra.integ.test.ts` `PAR-06 a próxima parcela importada herda a divisão da compra` | no - it reads `obterDivisaoHerdadaDaCompra` only. Nothing is imported, and the cap at the installment's value (`upload.ts:265-268`) is never exercised |
| C79 | `server/parcelas/dividir-compra.integ.test.ts` `PAR-07 remover a divisão da compra limpa a última parcela...` | yes |
| C80 | `walk - on the test project with no installment purchase, open Parcelas and read the message` | no - the Walked line records no Parcelas visit with zero purchases (the walk seed has 5) and never quotes the PAR-08 message |
| C81 | `lib/meio-a-meio/divisao.test.ts` `PAR-09: valor por parcela fora da faixa é recusado com a mensagem exata, com o valor da parcela` | yes - the editor gets `totalCentavos={compra.valorCentavos}` |
| C82 | `lib/meio-a-meio/divisao.test.ts` `EDGE-01: uma pessoa sem gasto fica com 0%` | yes - plus e2e `EDGE-01` asserts 0% and R$ 0,00 on the bar |
| C83 | `server/categorizacao/listar-categorias-com-uso.integ.test.ts` `EDGE-02 uma categoria sem lançamento na competência tem uso zero` | no - it proves zero use in data. EDGE-02 fixes the page text "nenhum lançamento ainda" and an empty share bar, and no test reaches the page |
| C84 | `server/ingestao/mapear-cartao.integ.test.ts` `EDGE-03 uma pessoa sem cartão atribuído vem com a lista vazia` | yes - empty list. The "Nenhum cartão" label is asserted by e2e `CAR-06` (`cartoes.spec.ts:106`) |
| C85 | `e2e/meio-a-meio/lancamentos.spec.ts` `EDGE-04: um estorno (valor negativo) não oferece o editor de divisão` | yes - with a positive control |

## Findings

| Finding | Evidence | Fix | Closed |
| --- | --- | --- | --- |
| **Major** - TEMA-03: a device that has opened the app once keeps its old theme after the account's theme changes elsewhere. The cookie also crosses accounts on one browser. | `app/layout.tsx:63-67` and `lib/meio-a-meio/tema.ts:10` make the per-browser, one-year `tema` cookie win over `perfil.tema`. The layout itself writes that cookie on first load. Throwaway e2e at HEAD: saved `claro`, open `/`, set saved `escuro` (as another device would), reload. Result: `html` stays `light`, test failed. C4's test uses a context with no cookie, and the fixture strips it. | The account's saved theme must decide the first paint for a signed-in user, or the cookie must be bound to the account and refreshed from it. Add an e2e: a context that already holds the cookie opens in the theme saved later on the account, and a second account on the same browser gets its own theme. | |
| **Major** - CAT-12: an existing name whose icon is taken shows the wrong message. | `categorias-view.tsx:114-116` checks "no icon" before "duplicate name". Throwaway run of `sugerirIcone` at HEAD with the seed's icons: "Transporte", "Casa" and "Restaurantes" each give `ocupado` (no icon selected). "Criar" then shows "Escolha um ícone para criar a categoria." instead of "Já existe uma categoria chamada Transporte.". C58's test picks an icon first. The binding prototype checks the name before the icon. | Check the duplicate name before the icon. Add an e2e that types "Transporte" with no manual pick, uses "Criar", and asserts the CAT-12 message. | |
| **Major** - C23 (INI-07), C70 (ENV-05) and C80 (PAR-08) pass with no walk behind them. | The `**Walked:**` line names no unreachable-database walk and no empty-Parcelas walk, and says the upload was "(not submitted)". `proofs.md` marks all three "pass (Walked)" only because a Walked line exists. | Walk each one at HEAD on the test project and quote the exact message read (INI-07 and PAR-08) and the import result (ENV-05). Or replace each with an e2e: INI-07 by forcing the home loader to fail, PAR-08 on a seed with no installment purchase. | |
| **Minor** - PAR-06 cap and import untested (C78). | `dividir-compra.integ.test.ts:76-80` asserts only the inherited value. No import runs, and no installment is smaller than the inherited amount. | Run the import path (`processarUpload`, or the `upload.ts` insert) for a next installment smaller than the division, and assert that the new row carries the recipient and `min(division, value)`. | |
| **Minor** - CAT-13's UI half untested (C59). | Disabling "Criar" and showing the limit message live in `categorias-view.tsx:108,162,169`. The proof is the server refusal only. | e2e with 24 active categories: "Criar" is disabled and the exact limit message shows. | |
| **Minor** - PES-01 dark colours unasserted (C9). | `inicio.spec.ts:37-48` checks light only. `#4a66f7` and `#ff6fa5` in `globals.css:167-169` are untested. | Repeat the PES-01 assertions in dark: `rgb(74, 102, 247)` and `rgb(255, 111, 165)`. | |
| **Minor** - PAR-03 bar labels unasserted (C75). | The unit tests heights. The `mm-chart__tk` labels (`parcelas-view.tsx:54-56`) are untested. | Assert that each bar's label equals its competência's total, e.g. "150,00" on the seed. | |
| **Minor** - EDGE-02 page text unasserted (C83). | "nenhum lançamento ainda" (`categorias-view.tsx:41`) and the empty mini bar are never checked on the page. | e2e on Categorias: the Assinaturas row shows "nenhum lançamento ainda" with an empty share bar. | |
| **Minor** - INI-04 and INI-05 page texts and links unasserted (C20, C21). | Only `estadoInicio` is tested. "Fatura de [mês] ainda não enviada" with its link to Enviar fatura, and "[N] cartão(ões) pendente(s) de mapeamento" with its link to Cartões (`page.tsx:130-140`), are never asserted. | e2e on the seed (pending card) and on an empty competência: exact text and link targets. | |
| **Minor** - two of CAR-09's three toasts are untested on the page (C45). | Only "Falha ao atribuir cartão." is driven in `cartoes.spec.ts:109`. "Falha ao rejeitar cartão." and the owner-change toast are not. | Abort the server action for "Não é do casal" and for confirmed "Trocar dono", and assert each exact toast with the card left where it was. | |
| **Minor** - the contrast suite ignores background images (C7). | `contraste.spec.ts:64-82` composes only `background-color`. The hatch on ownerless rows (`repeating-linear-gradient`) is skipped, so text over the stripes is measured against the plain row colour. | Measure text on hatched rows against the darkest stripe colour, or sample the rendered pixels. | |
| **Minor** - "Tudo [dono]" is a trap. After picking it, "Salvar divisão" always fails with "O valor da divisão deve ser maior que zero...". | `divisao.tsx:156-159` gives 0 to the other person, and `validarValorDivisao(0, …)` refuses it. LAN-05 offers both presets, but no criterion says what saving "Tudo [dono]" does. | Decide with the user: "Tudo [dono]" then "Salvar" either removes the division or the preset is disabled for the owner. Append a new criterion and check, without editing LAN-05/LAN-08. | |
