---
title: 'Story 6.2: Divisão parcial de lançamento (generaliza o repasse total da Story 6.1)'
type: 'feature'
created: '2026-08-20'
status: 'done'
review_loop_iteration: 0
followup_review_recommended: true
context: []
warnings: ['oversized']
baseline_revision: '617ec395c77b36188473ed9a9592a83b1a1602b0'
final_revision: '77d1af5e393a02aab49b400619a8d8a5b094e733'
---

<intent-contract>

## Intent

**Problem:** Hoje um lançamento pode ser 100% do titular do cartão ou 100% repassado ao parceiro (`lancamento.responsavelId`, Story 6.1, binário) -- não existe forma de atribuir só uma parte do valor (ex.: R$40 de um lançamento de R$100), com quem recebe vendo tanto o total original quanto o valor especificamente atribuído a ela.

**Approach:** Generalizar o modelo: novas colunas `divisaoParaId`/`divisaoValorCentavos`/`divididoPor`/`divididoEm` em `lancamento` substituem `responsavelId`/`repassadoPor`/`repassadoEm` (migradas, sem perda de dado -- repasse existente vira divisão de 100%). Novo módulo `server/visualizacao/dividir-lancamento.ts` (não estende `repasse-lancamento.ts`, que é removido). Toda leitura que hoje faz `responsavelId ?? cartaoUsuarioId` (override 1:1) passa a fracionar entre comprador e destinatário. UI: o ícone de repasse vira um painel expansível com `<input type="number">`, mesmo padrão do painel de Corrigir categoria.

## Boundaries & Constraints

**Always:** Valor atribuído nunca é zero/negativo nem excede o valor total do lançamento (validado no server, não só na UI). Ação de dividir/editar/remover é simétrica -- qualquer um dos dois pode fazer, sem restrição a quem criou. Repasse total é o caso em que o valor atribuído é igual ao total -- nunca um caminho de código separado. Propagação a parcelas futuras usa o mesmo valor fixo em reais (nunca proporção/percentual). Migração dos dados de `responsavelId` já em produção (Story 6.1) preserva 100% dos repasses existentes, sem ação manual do casal.

**Block If:** Nenhuma decisão de produto está em aberto -- já resolvida via avaliação PM+tech-lead+UX + confirmação explícita do usuário (2026-08-20, ver `.memlog.md` do goal-engine): unificar repasse+divisão, propagação por valor fixo.

**Never:** Não criar tabela 1:N para divisões -- domínio é sempre exatamente 2 contas (Não-Objetivos do PRD), colunas nullable em `lancamento` bastam. Não permitir dividir um lançamento com titular ainda pendente de mapeamento (`titular_pendente`). Não perder o registro de quem efetivamente comprou (`cartao.usuarioId`/`titular-badge`) -- a divisão nunca sobrepõe identidade, só agregação. Não introduzir modal -- produto é explicitamente sem modal, reaproveitar o padrão de painel expansível inline já usado por Corrigir categoria.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Divisão parcial simples | Lançamento R$100, titular mapeado, sem divisão | Atribuir R$40 ao parceiro | Comprador fica com R$60 no total, parceiro com R$40; ambos veem total R$100 + valor atribuído no badge |
| Repasse total (caso degenerado) | Lançamento R$100, valor atribuído = R$100 | Idêntico ao repasse da Story 6.1 | Badge sem sufixo "(de R$X)", item some do filtro do comprador |
| Valor excede o total | Input de valor > valorCentavos do lançamento | Rejeitado antes de qualquer escrita | Mensagem de erro inline, nenhuma mutação |
| Valor zero ou negativo | Input <= 0 | Rejeitado antes de qualquer escrita | Mensagem de erro inline, nenhuma mutação |
| Titular pendente | Lançamento com motivo `titular_pendente` | Ação de dividir indisponível/oculta | N/A |
| Concorrência | Duas edições simultâneas do mesmo lançamento | Segunda ação (após a primeira aplicar) é rejeitada | Mensagem clara "estado já mudou", nunca aplica silenciosamente por cima |
| Parcela dividida | Parcela 3/12 de compra parcelada recebe divisão de R$40 | Parcelas 4-12 já existentes herdam R$40 fixo; próxima parcela real (upload futuro) também herda | Nunca retroage a parcelas 1-2 |
| Reenvio reduz valor total abaixo do dividido | Lançamento com R$40 dividido, reenvio ajusta total para R$30 | Valor dividido é clampado para R$30 (nunca excede o novo total) | Reenvio nunca falha por causa disso |
| Migração de repasse existente | Lançamento com `responsavelId` setado (Story 6.1, pré-migração) | Aparece como dividido a 100% (`divisaoValorCentavos = valorCentavos`) | Sem ação manual do casal |

</intent-contract>

## Code Map

- `db/schema/index.ts` (L102-135, tabela `lancamento`) -- adicionar `divisaoParaId`/`divisaoValorCentavos`/`divididoPor`/`divididoEm` (nullable); remover `responsavelId`/`repassadoPor`/`repassadoEm` após migração de dado.
- `db/migrations/` -- gerar migration aditiva (novas colunas) + migration/script de backfill (copiar `responsavelId`→`divisaoParaId`, `valorCentavos`→`divisaoValorCentavos` onde `responsavelId` não é nulo, `repassadoPor`→`divididoPor`, `repassadoEm`→`divididoEm`) + migration de remoção das colunas antigas (nesta ordem, aplicadas em produção real).
- `server/visualizacao/repasse-lancamento.ts` -- REMOVER (superseded).
- `server/visualizacao/dividir-lancamento.ts` (NOVO) -- `dividirLancamento(lancamentoId, paraUsuarioId, valorCentavos)` e `removerDivisao(lancamentoId)`, mesmo padrão de `mapear-cartao.ts`/`repasse-lancamento.ts` (guard condicional no WHERE, validação de conta via `listarContasCasal()`, `obterQuemFezAAcao`, `safeRevalidate('/lancamentos')`, propagação transacional a parcelas irmãs com `parcelaNumero >= atual`, valor fixo).
- `server/visualizacao/resumo-gastos.ts` (L82, 112, 144-161) -- fracionar contribuição: quando `divisaoValorCentavos` não nulo, somar `valorCentavos - divisaoValorCentavos` para o comprador (`cartaoUsuarioId`) e `divisaoValorCentavos` para `divisaoParaId`, em `totalPorPessoa` e `categoriasPorPessoa`.
- `server/parcelas/identificar-compra-parcelada.ts` (L95-111, `obterResponsavelHerdadoDaCompra`) -- renomear/expandir para `obterDivisaoHerdadaDaCompra`, retornando `{ divisaoParaId, divisaoValorCentavos } | null` (mesmo `orderBy(desc(parcelaNumero), desc(id))`).
- `server/parcelas/projetar-parcelas-futuras.ts` (L5-18 `ItemParcelaProjetada`, L36-46 `UltimaParcelaReal`, L69, L108, L145) -- trocar `responsavelId` por `divisaoParaId`/`divisaoValorCentavos`, copiados como valor fixo (sem reescalonar) em todos os pontos que hoje herdam `responsavelId`.
- `server/parcelas/comprometimento-limite.ts` (L68, L71-77) -- mesmo fracionamento de `resumo-gastos.ts`, usando os campos de `ItemParcelaProjetada`.
- `server/ingestao/upload.ts` (L192-197 `delta.atualizar`, L223, L237) -- (a) herdar divisão completa da compra via `obterDivisaoHerdadaDaCompra` ao inserir nova parcela real; (b) NOVO: no branch `delta.atualizar`, se o lançamento existente tem `divisaoValorCentavos` não nulo e o novo `valorCentavos` é menor que ele, incluir `divisaoValorCentavos: novoValorCentavos` no mesmo `.set()` do UPDATE (clamp), nunca falhar o reenvio.
- `server/categorizacao/corrigir-categoria.ts` (L27-46 `LancamentoParaCorrecao`, L59-73 select, L83-98 map) -- trocar `responsavelId` por `divisaoParaId`/`divisaoValorCentavos` no tipo/select/map.
- `app/(app)/lancamentos/_components/lancamento-item.tsx` (L21-47 tipo `Lancamento`, L60-68 estados, L85-130 `handleRepasseToggle`, L137-143 label, L304-315 badge, L325-363 botão+painel de categoria como referência, L344-363 botão de repasse atual) -- botão de repasse vira ícone com painel expansível (mesmo padrão `editando`/`aria-expanded`/`aria-controls` do painel de categoria), form com `<input type="number">` pré-preenchido com o total, botão "Confirmar" + "Remover divisão" quando já dividido; badge mostra valor ("R$ 40 repassado a Milena (de R$ 100)", ou "Repassado a Milena" quando total).
- `app/(app)/lancamentos/_components/lancamentos-view.tsx` (L106-107 filtro de Pessoa, L446-486 montagem do item) -- filtro de Pessoa muda de comparação exata para inclusão (`pessoaSelecionada === titularUsuarioId && sobrouValorParaTitular` OU `pessoaSelecionada === divisaoParaId`); montagem do item calcula e passa `divisaoParaId`/`divisaoValorCentavos`/nome do destinatário.
- `app/globals.css` (L522-531, `.badge-repasse`) -- sem mudança de estilo, reaproveitado como está.

## Tasks & Acceptance

**Execution:**
- [x] `db/schema/index.ts` -- adicionar `divisaoParaId`/`divisaoValorCentavos`/`divididoPor`/`divididoEm` em `lancamento` -- base de dado para todo o resto da story
- [x] gerar e aplicar migration aditiva (`npm run db:generate` + `npm run db:migrate`) -- schema real em produção precisa das colunas novas antes de qualquer leitura/escrita
- [x] script de backfill (descartável, executado uma vez contra produção real, mesmo padrão de `scripts/backfill-compra-parcelada.ts`) -- copiar `responsavelId`/`repassadoPor`/`repassadoEm` existentes para `divisaoParaId`/`divisaoValorCentavos` (= `valorCentavos` do lançamento) /`divididoPor`/`divididoEm`, verificar 100% migrado antes do próximo passo
- [x] `db/schema/index.ts` + migration -- remover `responsavelId`/`repassadoPor`/`repassadoEm` após backfill confirmado -- evita dois modelos de dado coexistindo
- [x] `server/visualizacao/dividir-lancamento.ts` (novo) -- `dividirLancamento`/`removerDivisao` com validação de valor (0 < valor <= total), validação de conta, guard de concorrência, propagação transacional a parcelas irmãs -- ação central da story; remover `server/visualizacao/repasse-lancamento.ts`
- [x] `server/visualizacao/resumo-gastos.ts` -- fracionar contribuição por pessoa/categoria -- sem isso o total nunca reflete a divisão parcial
- [x] `server/parcelas/identificar-compra-parcelada.ts` + `projetar-parcelas-futuras.ts` + `comprometimento-limite.ts` -- propagar divisão completa (valor fixo) às projeções -- sem isso a divisão "desaparece" na tela de parcelas
- [x] `server/ingestao/upload.ts` -- herdar divisão ao inserir nova parcela real + clamp de `divisaoValorCentavos` no reenvio (`delta.atualizar`) quando o novo total for menor -- sem isso a divisão "reseta" todo mês ou fica inconsistente após reenvio
- [x] `server/categorizacao/corrigir-categoria.ts` -- expor `divisaoParaId`/`divisaoValorCentavos` em `listarLancamentosParaCorrecao` -- UI precisa do dado para renderizar o painel/badge e decidir o filtro
- [x] `app/(app)/lancamentos/_components/{lancamentos-view,lancamento-item}.tsx` -- painel expansível com input de valor, badge com valor no texto, filtro de pessoa por inclusão -- superfície visível da story
- [x] testar ponta a ponta contra o Supabase de produção real via script descartável (removido após uso), cobrindo a I/O Matrix acima (divisão parcial, repasse total como caso degenerado, valor excede/zero/negativo rejeitados, titular pendente bloqueado, concorrência, propagação a parcela futura/mês seguinte, clamp em reenvio, migração de repasses existentes)

**Acceptance Criteria:**
- Given um lançamento com titular mapeado sem divisão, when atribuo um valor entre R$0,01 e o total ao parceiro, then o valor atribuído conta para o parceiro, o restante para o comprador, e ambos os valores (total + atribuído) ficam visíveis no card
- Given um lançamento dividido parcialmente, when filtro por qualquer uma das duas pessoas, then o item aparece para as duas (nunca só uma)
- Given um lançamento com divisão já registrada, when qualquer um dos dois edita o valor ou remove a divisão, then a mudança se aplica, reversível qualquer número de vezes, sem restrição a quem criou
- Given uma parcela de compra parcelada dividida, when as parcelas futuras já existem, then todas herdam o mesmo valor fixo em reais
- Given um lançamento dividido, when a competência é reenviada e o novo total é menor que o valor já dividido, then o valor dividido é ajustado automaticamente para nunca exceder o novo total, sem falhar o reenvio
- Given os repasses totais já em produção (Story 6.1), when a migração desta story roda, then todos aparecem como divisão de 100%, sem perda de dado

## Spec Change Log

- `dividirLancamento` ganhou um 4º parâmetro, `valorAnteriorEsperado: number | null` (não previsto no Code Map original, que listava só `lancamentoId, paraUsuarioId, valorCentavos`) -- achado real do teste ponta a ponta contra produção (cenário de Concorrência): como a função serve tanto para criar quanto para editar uma divisão, um guard que relê o estado atual de dentro da própria função sempre "acerta" contra a escrita mais recente, então uma segunda ação disparada antes de ver o resultado da primeira (mas processada depois dela já ter aplicado) era tratada como uma edição legítima em vez de rejeitada -- o oposto do que a spec exige. A correção compara contra o valor que o CLIENTE tinha em mãos antes de agir (`item.divisaoValorCentavos` vindo das props/último refresh), não um valor relido no servidor -- verificado com duas chamadas genuinamente concorrentes (`Promise.all`) contra o Supabase real: exatamente uma aplica, a outra é rejeitada com "estado já mudou". `app/(app)/lancamentos/_components/lancamento-item.tsx` atualizado para passar esse 4º argumento.

## Review Triage Log

### 2026-08-20 — Review pass 1
- intent_gap: 0
- bad_spec: 0
- patch: 10 (high 4, medium 4, low 2)
- defer: 2 (low 2)
- reject: 4
- addressed_findings:
  - `[high]` `[patch]` `propagarParaParcelasIrmas` propagava o valor fixo dividido para parcelas irmãs sem clampar ao `valorCentavos` de cada irmã (parcelas de uma mesma compra podem ter valor diferente por arredondamento) -- podia gravar `divisaoValorCentavos > valorCentavos` numa parcela irmã, inflando o total do destinatário. Corrigido com `LEAST(valor, valorCentavos)` calculado dentro do próprio UPDATE (Blind Hunter + Edge Case Hunter, achado convergente).
  - `[high]` `[patch]` Herança de divisão ao inserir nova parcela real (`server/ingestao/upload.ts`) tinha o mesmo gap -- corrigido com `Math.min(herdado, item.valorCentavos)`.
  - `[high]` `[patch]` Projeção de parcelas futuras (`projetar-parcelas-futuras.ts`) tinha o mesmo gap contra `valorParcelaCentavos` -- mesmo clamp aplicado.
  - `[high]` `[patch]` `resumo-gastos.ts`/`comprometimento-limite.ts`/`lancamentos-view.tsx` (`totalFiltrado`) não tinham defesa em profundidade contra um eventual `divisaoValorCentavos` inválido -- `Math.min`/`Math.max` adicionados nos 3 pontos de agregação/exibição, mesmo se os 3 patches acima já fecharem a causa raiz na escrita.
  - `[medium]` `[patch]` `removerDivisao` não tinha o mesmo guard de concorrência (`valorAnteriorEsperado`) que `dividirLancamento` já ganhou durante a implementação -- uma remoção com painel desatualizado podia apagar silenciosamente uma edição concorrente mais recente. Adicionado parâmetro `valorAnteriorEsperado`, mesmo padrão.
  - `[medium]` `[patch]` Clamp de reenvio (`delta.atualizar` em `upload.ts`) calculava o valor a partir de uma leitura de `divisaoValorCentavos` feita antes do loop -- uma divisão/remoção concorrente entre essa leitura e o UPDATE seria sobrescrita por uma decisão de clamp desatualizada. Recalculado dentro do próprio UPDATE via `CASE WHEN ... LEAST(...)`, removendo a janela de corrida inteiramente (e simplificando o código -- o mapa `divisaoValorCentavosPorId` foi removido, não é mais necessário).
  - `[medium]` `[patch]` Nenhuma constraint no banco impunha `0 < divisaoValorCentavos <= valorCentavos` -- qualquer bug futuro em qualquer código que escreva nesta tabela poderia persistir um valor inválido sem nenhum dos patches acima pegar. Adicionada `CHECK` constraint (`lancamento_divisao_valor_valido`, migration 0011) -- verificado 0 violações em produção antes de aplicar.
  - `[low]` `[patch]` Input numérico do painel de divisão não tinha `max` -- adicionado `max={(item.valorCentavos / 100).toFixed(2)}` para feedback nativo imediato do navegador, além da validação server-side já existente.
  - defer: reabrir o painel dentro da janela de 2.5s pós-confirmação mostra o valor pré-edição -- trade-off já aceito desde a Story 6.1 (mesmo propósito do atraso), registrado em `deferred-work.md`.
  - defer: mensagens de erro genéricas conflam "lançamento não existe" com o estado de negócio real em `dividirLancamento`/`removerDivisao` -- padrão herdado sem mudança da Story 6.1, nunca sinalizado como problema em 2 rodadas de review daquela story, registrado em `deferred-work.md`.
  - `[reject]` Badge reaproveitando a palavra "repassado" mesmo em divisão parcial ("R$ 40 repassado a Milena (de R$ 100)") -- é exatamente o texto especificado no EXPERIENCE.md/AC da story, não um desvio.
  - `[reject]` Propagação a parcelas irmãs sobrescreve silenciosamente uma divisão diferente que uma parcela irmã já tivesse -- é o comportamento especificado (valor fixo propagado automaticamente, decisão explícita do usuário sobre "valor fixo" vs "não propagar automaticamente" antes do dispatch desta story), não um bug.
  - `[reject]` Reenvio que muda o valor poderia em teoria ser tratado como remove+insert pelo merge por delta, perdendo a divisão -- a chave de correspondência do merge por delta (FR5) exclui `valorCentavos` explicitamente; uma mudança de valor isolada é sempre tratada como update-in-place, nunca remove+insert. Cenário não alcançável dado o desenho já existente da Story 2.4.
  - `[reject]` Base do cálculo de pendência em `resumo-gastos.ts` mudou de `responsavelId ?? cartaoUsuarioId` para só `cartaoUsuarioId` -- inalcançável na prática: dividir exige titular já mapeado, então nos estados alcançáveis os dois sempre coincidem.

### 2026-08-20 — Review pass 2 (sobre os patches da pass 1)
- intent_gap: 0
- bad_spec: 0
- patch: 5 (high 2, medium 2, low 1)
- defer: 1 (low 1)
- reject: 4
- addressed_findings:
  - `[high]` `[patch]` A escrita primária de `dividirLancamento` (não a propagação a irmãs, já corrigida na pass 1) ainda gravava o `valorCentavos` pedido pelo cliente sem reclampar contra o estado real da linha no momento do UPDATE -- um reenvio concorrente reduzindo o total entre a validação pré-transação e o commit podia deixar a linha inconsistente. Corrigido com `LEAST` calculado dentro do próprio UPDATE, mesmo padrão já usado nos outros pontos (Blind Hunter + Edge Case Hunter, achado convergente, o mais consequente da rodada).
  - `[high]` `[patch]` Nenhum dos clamps da pass 1 tinha piso de positividade -- confirmado por leitura real do parser do Itaú (`parse-planilha-itau.ts`, regex permite valor negativo) que uma parcela irmã/nova pode legitimamente ter `valorCentavos <= 0` (estorno/reembolso), caso em que nenhum valor dividido é válido (a constraint exige `> 0`). Sem o guard, o `LEAST`/`Math.min` calculava um valor não-positivo, violando a constraint e abortando a transação inteira -- contrariando "reenvio nunca falha" da spec. Corrigido com `CASE WHEN valor_centavos > 0` (ou `Math.min` condicional em JS) nos 4 pontos afetados (`propagarParaParcelasIrmas`, herança em `upload.ts`, clamp de reenvio em `upload.ts`, `projetar-parcelas-futuras.ts`) -- nesse caso, `divisaoParaId`/`divisaoValorCentavos` ficam nulos juntos (Edge Case Hunter).
  - `[medium]` `[patch]` Nenhuma constraint garantia que `divisaoParaId`/`divisaoValorCentavos` andam sempre juntos (os dois nulos ou os dois preenchidos) -- vários pontos de leitura já se defendiam disso "por via das dúvidas". Adicionada `CHECK` de pareamento (`lancamento_divisao_par_valido`, migration 0012) -- verificado 0 violações em produção antes de aplicar (Blind Hunter).
  - `[medium]` `[patch]` Filtro de pessoa em `lancamentos-view.tsx` (`lancamentosFiltrados`) não tinha o mesmo `Math.min` de defesa em profundidade que `totalFiltrado`, logo abaixo no mesmo arquivo, já ganhou na pass 1 -- inconsistência entre duas leituras do mesmo dado. Alinhado (Blind Hunter).
  - `[low]` `[patch]` Bug real de tipo encontrado pelo próprio script de verificação (não pelos revisores): o `CASE WHEN` de `divisaoParaId` em `propagarParaParcelasIrmas` interpolava a string do id sem cast, e o Postgres inferia `text` em vez de `uuid` pro ramo `THEN`, rejeitando o UPDATE com "column is of type uuid but expression is of type text". Corrigido com `::uuid` explícito.
  - defer: badge de divisão continua visível mesmo num estado degradado hipotético (contas do casal != 2, ou titular perde o mapeamento após já dividido) sem controle de editar/remover correspondente -- mesma forma de gap já existente desde o toggle de repasse da Story 6.1, nunca sinalizada como bloqueante em 2 rodadas de review daquela story. Registrado em `deferred-work.md`.
  - `[reject]` Guard de concorrência de `dividirLancamento` (edição) compara só o valor (`valorAnteriorEsperado`), não o par valor+destinatário -- confirmado pelo próprio Blind Hunter como inalcançável hoje: com exatamente 2 contas, só existe um destinatário possível, então "o par" e "o valor" colapsam na mesma coisa.
  - `[reject]` `removerDivisao` não valida `contexto` antes de escrever (herdado sem mudança do `desfazerRepasse` original) -- inalcançável: `cartaoId` é FK NOT NULL em `lancamento` e nenhum código do app deleta `cartao`, então o innerJoin de `obterContextoLancamento` nunca falha para um lançamento que already passou pelo guard condicional do UPDATE.
  - `[reject]` Migration 0011 (constraint de valor) não usa o padrão `NOT VALID` + `VALIDATE CONSTRAINT` pra evitar lock de tabela -- não-issue na escala real deste app (produto pessoal do casal, tabela com dezenas/centenas de linhas, não milhões); a migration já rodou em produção sem problema perceptível.
  - `[reject]` Cast `as number` em `valorPadraoDivisao`/`badgeDivisaoTexto` sem defender um descompasso hipotético entre a flag `dividido` e o valor real -- especulativo, não alcançável no estado atual do código (a constraint de pareamento agora recém-adicionada torna esse descompasso ainda menos possível).

## Design Notes

Generalização de `responsavelId ?? cartaoUsuarioId` (override 1:1, Story 6.1) para um modelo de fracionamento: em todo agregador (`resumo-gastos.ts`, `comprometimento-limite.ts`), quando `divisaoValorCentavos` é não-nulo, o lançamento passa a contribuir para DOIS totais simultaneamente -- quebra deliberada da invariante anterior "um lançamento conta para uma pessoa só", documentada explicitamente nos comentários desses arquivos (atualizar o comentário ao implementar, não deixar a invariante antiga documentada como verdadeira).

`server/visualizacao/dividir-lancamento.ts` é módulo IRMÃO de onde `repasse-lancamento.ts` estava, não uma extensão -- `repassarLancamento`/`desfazerRepasse` eram uma máquina de estados binária (`WHERE responsavelId IS NULL`/`IS NOT NULL`); o novo guard de concorrência compara o estado atual de forma equivalente (ex.: `WHERE divisaoParaId IS NULL` para criar, `WHERE id = X AND divisaoValorCentavos IS NOT NULL` para editar/remover, sempre com `.returning()` e zero linhas = ação rejeitada).

Migração de dado é sequencial e verificável: (1) adicionar colunas novas (aditivo, não quebra nada em produção); (2) backfill script confirma 100% dos `responsavelId` não-nulos migrados antes de prosseguir; (3) só então remover as colunas antigas -- nunca as três migrations num commit só, para permitir verificar o backfill contra produção real antes do ponto sem volta.

## Verification

**Commands:**
- `npx tsc --noEmit` -- expected: sem erros novos
- `npm run lint` -- expected: sem erros novos
- `npm run build` -- expected: build limpo
- `npx playwright test` -- expected: suíte completa passa; snapshots visuais de `/lancamentos` DEVEM ser regenerados (novo painel/badge é mudança visual pretendida, ao contrário do refactor anterior) -- rodar `--update-snapshots` só após confirmação visual manual

**Manual checks (if no CLI):**
- Backfill de produção: confirmar contagem de lançamentos com `responsavelId` não-nulo antes == contagem com `divisaoValorCentavos` não-nulo depois.
- Inspecionar visualmente `/lancamentos` (claro e escuro): painel de divisão, badge com valor, item aparecendo para as duas pessoas quando parcial.

## Auto Run Result

**Resumo:** Generalizado o repasse total de lançamento (Story 6.1) para suportar divisão PARCIAL de valor entre as duas pessoas do casal. Modelo de dado migrado (`responsavelId`/`repassadoPor`/`repassadoEm` -> `divisaoParaId`/`divisaoValorCentavos`/`divididoPor`/`divididoEm`), módulo novo (`dividir-lancamento.ts`), agregação fracionada em 3 módulos, propagação a parcelas futuras por valor fixo, clamp automático em reenvio, UI com painel expansível e badge com valor explícito. 16 repasses já em produção migrados sem perda (verificado 16→16 antes de remover as colunas antigas).

**Arquivos alterados:** `db/schema/index.ts` (colunas + 2 CHECK constraints), 4 migrations reais aplicadas em produção (0009 aditiva, 0010 remove colunas antigas após backfill confirmado, 0011 constraint de valor, 0012 constraint de pareamento), `server/visualizacao/dividir-lancamento.ts` (novo, substitui `repasse-lancamento.ts` removido), `server/visualizacao/resumo-gastos.ts`, `server/parcelas/{identificar-compra-parcelada,projetar-parcelas-futuras,comprometimento-limite}.ts`, `server/ingestao/upload.ts`, `server/categorizacao/corrigir-categoria.ts`, `app/(app)/lancamentos/_components/{lancamento-item,lancamentos-view}.tsx`.

**Review findings (2 rodadas, Blind Hunter + Edge Case Hunter em paralelo cada uma):** rodada 1 encontrou e corrigiu 10 achados (4 high: propagação/herança/projeção sem clamp ao valor real de cada parcela irmã, inflando totais; 4 medium: guard de concorrência ausente em `removerDivisao`, clamp de reenvio com corrida, constraint de banco ausente, formatação; 2 low), 2 deferidos, 4 rejeitados. Rodada 2 (sobre os próprios patches) encontrou e corrigiu mais 5 achados (2 high: escrita primária de `dividirLancamento` ainda sem clamp SQL contra o estado real da linha; ausência de piso de positividade -- confirmado que o parser do Itaú permite valor negativo/estorno, então uma parcela irmã podia ter `valorCentavos <= 0`, tornando qualquer divisão impossível para ela; 2 medium: constraint de pareamento ausente, inconsistência de defesa em profundidade entre filtro e total; 1 low: bug de tipo `uuid`/`text` encontrado pelo próprio script de verificação), 1 deferido, 4 rejeitados. Total: 15 patches aplicados, 3 itens deferidos (`deferred-work.md`), 8 rejeitados com justificativa.

**Verificação:** `npx tsc --noEmit`, `npm run lint`, `npm run build` limpos após cada rodada. 2 novas CHECK constraints aplicadas em produção real (valor: `0 < divisaoValorCentavos <= valorCentavos`; pareamento: os dois campos sempre juntos), verificado 0 violações antes de cada uma. Testado ponta a ponta contra produção real via scripts descartáveis (removidos após uso, sem resíduo) em 3 rodadas: 34 cenários na implementação original, mais verificações direcionadas para cada achado das 2 rodadas de review (parcela irmã com valor menor/negativo, clamp na escrita primária sob simulação de corrida, constraint de pareamento, caminho normal completo incluindo `resumo-gastos.ts` fracionando corretamente) -- todos passaram. Bug real de concorrência encontrado e corrigido durante a implementação original (guard de `dividirLancamento` comparava contra estado relido em vez do estado que o cliente via). Suíte e2e completa rodada de verdade: 78 testes (54 contraste/estrutural incluindo axe-core em `/lancamentos` com o painel novo, 24 visual) -- 78/78 verde, 12 snapshots visuais atualizados deliberadamente (painel de divisão é mudança visual pretendida), confirmados visualmente antes da atualização (screenshot real do painel aberto em claro/escuro, incluindo confirmação visual de que os repasses migrados aparecem corretamente como "Repassado a Milena", caso degenerado sem sufixo de valor).

**Riscos residuais:** 3 itens deferidos (suporte de edição em estado degradado de contas -- pré-existente desde Story 6.1; mensagens de erro genéricas conflando duas causas -- pré-existente; reabrir o painel na janela de 2.5s pós-confirmação mostra valor pré-edição -- trade-off já aceito). `followup_review_recommended: true` dado o volume de patches de severidade alta em dado financeiro real, mesmo após 2 rodadas de review already terem sido aplicadas -- recomendo uma leitura independente adicional antes de considerar este módulo definitivamente estável, especialmente se novas mudanças forem feitas nele no futuro.
