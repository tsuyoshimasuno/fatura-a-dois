---
stepsCompleted: [step-01, step-02, step-03, step-04]
inputDocuments: ['planning-artifacts/prds/prd-fatura-a-dois-2026-07-14/prd.md', 'planning-artifacts/architecture/architecture-fatura-a-dois-2026-07-16/ARCHITECTURE-SPINE.md']
---

# Fatura a Dois - Epic Breakdown

## Overview

This document provides the complete epic and story breakdown for Fatura a Dois, decomposing the requirements from the PRD and Architecture spine into implementable stories. No UX design contract exists — skipped by explicit user decision (small hobby/couple product; the PRD's UJ-1/UJ-2 carry the interaction flow inline).

## Requirements Inventory

### Functional Requirements

FR1: Qualquer pessoa só acessa dados da fatura se estiver autenticada; existem exatamente 2 contas provisionadas para o casal, sem auto-cadastro público.
FR2: Antes do upload, o usuário seleciona mês/ano de competência num menu; o sistema só aceita arquivo `.xlsx`; rejeita planilha fora do layout esperado do Itaú com mensagem específica.
FR3: O sistema extrai data, estabelecimento, valor e titular/cartão de cada lançamento presente na planilha.
FR4: Todo lançamento de uma planilha enviada é atribuído à competência (mês/ano) selecionada no upload — nunca derivada da data individual do lançamento.
FR5: Reenvio da mesma competência faz merge por delta: chave de correspondência é data + estabelecimento normalizado + titular/cartão (valor fora da chave); correspondência posicional cobre duplicatas legítimas; lançamentos que somem no reenvio são removidos, com retração em cascata das parcelas futuras já projetadas a partir deles.
FR6: Titular/cartão ainda não mapeado exige associação manual a uma das duas contas; um titular/cartão que não corresponde a nenhuma das duas contas (cartão de terceiro) rejeita o upload inteiro com aviso.
FR7: O casal cria, edita e remove categorias do conjunto compartilhado; excluir uma categoria com lançamentos associados avisa a quantidade antes e oferece substituição automática por outra categoria (nova ou existente), ou marca os lançamentos como "categoria removida" se a substituição for recusada — inclusive redirecionando/removendo regras de categorização que apontavam para ela.
FR8: Todo lançamento novo recebe sugestão automática de categoria com base na descrição do estabelecimento; uma regra memorizada para aquele padrão tem prioridade sobre a sugestão genérica.
FR9: O sistema identifica lançamentos que são parcelas (ex: "3/10") e associa cada uma à mesma compra original via a chave titular/cartão + estabelecimento normalizado + valor da parcela + total de parcelas.
FR10: Corrigir manualmente a categoria de um lançamento cria ou atualiza uma regra memorizada por padrão de estabelecimento (casamento aproximado/fuzzy, não exato); a regra vale para as duas contas; em conflito entre regras, a mais recentemente atualizada prevalece.
FR11: Visão de gastos por pessoa e por categoria, agrupada pela competência da fatura (não pelo mês calendário); lançamentos com titular pendente de mapeamento ou marcados "categoria removida" aparecem num grupo visível separado ("pendente de revisão"), nunca ausentes silenciosamente.
FR12: Projeção de parcelas futuras por mês — sempre computada em leitura, nunca materializada como lançamento —, reconciliada contra a parcela real quando ela aparece de fato numa fatura processada (por chave de compra original, FR9), realinhando se um mês for pulado.
FR13: Comprometimento do limite mensal por mês futuro, somando as parcelas projetadas daquele mês, por pessoa e combinado para o casal.
FR14: Qualquer um dos dois pode atribuir a um lançamento (titular já mapeado) um valor de responsabilidade do parceiro — do total (repasse completo) até uma fração (divisão parcial); o valor atribuído passa a contar no total/lista do parceiro, o restante continua com quem comprou, autoria (titular do cartão) continua sempre visível; reversível/editável por qualquer um dos dois; propaga automaticamente (valor fixo) a parcelas futuras da mesma compra; sobrevive a reenvio da competência (nunca excede o novo total); mantém registro mínimo de quem/quando. *(adicionado 2026-07-21, avaliação PM+tech-lead+UX; generalizado para valor parcial 2026-08-20, nova avaliação PM+tech-lead+UX + confirmação do usuário)*

### NonFunctional Requirements

NFR1: Login obrigatório; tráfego sempre em HTTPS; senha nunca armazenada em texto plano.
NFR2: Dados sensíveis de gasto (valores, descrições de estabelecimento, categorias) protegidos em repouso.
NFR3: Planilha original descartada logo após extração bem-sucedida dos lançamentos; upload rejeitado (layout inválido/corrompido) descarta o arquivo imediatamente, sem retenção para diagnóstico.
NFR4: Lançamentos estruturados são o único registro dos dados após o descarte do arquivo original — precisam de backup regular (Point-in-Time Recovery em produção).
NFR5: Existe caminho de recuperação de senha para as duas contas, não dependente de um fluxo de cadastro (já que não há auto-cadastro público).
NFR6: Interface web usável sem scroll horizontal e sem zoom manual a partir de 360px de largura; sem app nativo nesta fase.
NFR7: Hospedagem gerenciada (cobre TLS e patches por padrão) — já resolvido na arquitetura: Supabase + Vercel.
NFR8: Resiliência a mudança de layout do Itaú é um risco conhecido e aceito, sem estratégia de versionamento definida ainda — revisitar se/quando o parser quebrar pela primeira vez.

### Additional Requirements

- Stack: Next.js 16.2 (App Router), TypeScript 7.x, Node.js 24 (LTS). Sem starter de terceiros formal — a própria stack decide grande parte do scaffold inicial (Epic 1 deve incluir o setup do projeto com essa stack).
- Infra: Supabase (Postgres + Auth + Storage) gerenciado; Vercel para deploy/hospedagem; Point-in-Time Recovery habilitado em produção (satisfaz NFR4).
- ORM: Drizzle + Drizzle Kit; migrations aplicadas manualmente antes de cada deploy (sem pipeline de CI/CD formal nesta fase).
- Parsing de planilha: SheetJS instalado via `cdn.sheetjs.com` — não via npm (a tag `xlsx` do npm está abandonada com CVEs não corrigidas, relevante por processar arquivo enviado por usuário).
- Extensão Postgres `pg_trgm` para o matching aproximado de categorização (FR8/FR10) — validar habilitação com uma spike antes de depender dela; fallback definido é fuzzy-match em nível de aplicação caso a extensão não funcione de forma confiável no Supabase.
- Módulo único `server/lancamento-matching` implementa a chave de delta do FR5 — nenhum outro módulo reimplementa essa lógica.
- Módulo único `server/shared/normalizar-estabelecimento` implementa a normalização de estabelecimento usada por FR5, FR8/FR10 e FR9 — nenhum módulo normaliza por conta própria.
- `server/parcelas` é o único módulo que escreve em `compra_parcelada`; parcelas futuras (FR12) são sempre computadas em leitura, nunca materializadas como `lancamento`.
- `categoria` e `regra_categorizacao` nunca recebem coluna de escopo por usuário — são compartilhadas pelas duas contas, sempre (nenhuma story deve introduzir particionamento por usuário nessas tabelas).
- Toda rota de dado exige sessão válida do Supabase Auth, validada em middleware antes de qualquer route handler (FR1).
- Ambiente único de produção nesta fase; dev local via Supabase CLI + `next dev`; sem staging formal (revisitar se a escala crescer).
- Datas exibidas ao usuário (lançamentos) usam o formato brasileiro `DD-MM-AAAA`, nunca o `AAAA-MM-DD` cru da coluna `date` do Postgres/Drizzle — requisito retroativo (auditoria 2026-07-19, achado 3): nenhuma story original especificava formato de exibição de data, o que permitiu o formato ISO cru vazar para a UI sem violar nenhum AC. `lib/data.ts` (`formatarData`) é o único ponto de conversão.

### UX Design Requirements

Nenhum na criação original deste documento (decisão explícita do usuário; produto pequeno, hobby, 2 usuários, fluxos já cobertos pelas UJs da PRD). **Nota (2026-07-19):** posteriormente à conclusão dos 5 epics, o usuário pediu uma auditoria de UX do produto já em produção — `DESIGN.md`/`EXPERIENCE.md` em `{planning_artifacts}/ux-designs/ux-fatura-a-dois-2026-07-18/`, status `final`. Achados dessa auditoria (e das rodadas seguintes) foram reconciliados incrementalmente nas ACs deste documento (ver notas "retroativo"/"achado" abaixo) em vez de re-derivar este documento inteiro a partir do zero.

### FR Coverage Map

| FR | Feature PRD | Módulo (Arquitetura) | Governado por |
| --- | --- | --- | --- |
| FR1 | 4.1 Autenticação | `app/(auth)`, middleware | AD-6 |
| FR2 | 4.2 Upload | `app/(app)/upload`, `server/ingestao` | AD-1 |
| FR3 | 4.2 Upload | `server/ingestao` | Stack (SheetJS) |
| FR4 | 4.2 Upload | `server/ingestao` | AD-1 |
| FR5 | 4.2 Upload | `server/lancamento-matching` | AD-2, AD-7, AD-9 |
| FR6 | 4.2 Upload | `server/ingestao` | — |
| FR7 | 4.3 Categorização | `app/(app)/categorias`, `server/categorizacao` | AD-3, AD-8 |
| FR8 | 4.3 Categorização | `server/categorizacao` | AD-3, AD-9 |
| FR9 | 4.3 Categorização | `server/parcelas` | AD-4, AD-7, AD-9 |
| FR10 | 4.3 Categorização | `server/categorizacao` | AD-3, AD-8, AD-9 |
| FR11 | 4.4 Visualização | `app/(app)/lancamentos`, `server/visualizacao` | AD-7 |
| FR12 | 4.5 Parcelas | `server/parcelas` | AD-4, AD-7 |
| FR13 | 4.5 Parcelas | `server/parcelas` | AD-4, AD-7 |

## Epic List

### Epic 1: Autenticação e Contas do Casal
O casal consegue logar com suas duas contas próprias e nenhum dado da fatura fica acessível sem sessão válida.
**FRs covered:** FR1

### Epic 2: Ingestão de Fatura
O casal consegue selecionar a competência, subir a planilha do Itaú, mapear cartões novos para uma das duas contas, e reenviar a mesma fatura mês a mês sem duplicar ou perder lançamentos.
**FRs covered:** FR2, FR3, FR4, FR5, FR6

### Epic 3: Categorização de Gastos
O casal consegue definir suas próprias categorias, receber sugestão automática por lançamento, e corrigir manualmente — com a correção virando regra memorizada para os próximos meses.
**FRs covered:** FR7, FR8, FR10

### Epic 4: Visão de Gastos por Competência
O casal consegue ver, para qualquer competência de fatura, quanto cada um gastou e em que categorias, combinado e individualmente.
**FRs covered:** FR11

### Epic 5: Parcelas Futuras e Comprometimento de Limite
O casal consegue ver quanto das compras parceladas em andamento ainda vai aparecer nas próximas faturas e quanto isso já compromete do limite mensal de cada mês seguinte.
**FRs covered:** FR9, FR12, FR13

### Epic 6: Repasse e Divisão de Responsabilidade Financeira entre o Casal
O casal consegue atribuir a um lançamento — total ou parcialmente — a responsabilidade financeira da outra pessoa, mesmo tendo caído no próprio cartão — sem perder a informação de quem de fato fez a compra.
**FRs covered:** FR14

### Epic 7: Infraestrutura de Design System — Migração para shadcn/ui
O produto migra de CSS artesanal para o shadcn/ui real (Tailwind + Radix), preservando a paleta e o comportamento de UX já especificados. Infraestrutura de apresentação, nenhum comportamento de usuário muda.
**FRs covered:** nenhum — infraestrutura de apresentação.

### Epic 8: Redesign Profissional — Ícones de Navegação e Hierarquia Visual
*(adicionada retroativamente 2026-08-30, gap encontrado ao registrar o Epic 9 -- Epic 8 já estava done desde 2026-07-30, nunca tinha sido incluído neste resumo)* O chrome de navegação ganha ícones reais e hierarquia visual mais forte (padding, hover), inspirado em repertório visual (não dependência literal) do Bootstrap. Infraestrutura de apresentação, nenhum comportamento de usuário muda.
**FRs covered:** nenhum — infraestrutura de apresentação.

### Epic 9: Redesign "Fintech Vibrante & Escuro" — Tema Único, Tipografia e Composição por Categoria
O produto migra para um tema único sempre escuro (substitui a dependência de `prefers-color-scheme`), adota uma segunda família tipográfica geométrica para títulos/valores monetários de destaque, e introduz uma mini barra estática de composição de gasto por categoria no dashboard. Infraestrutura de apresentação + um elemento visual novo (estático, sem interação), nenhuma capacidade/dado/fluxo de produto novo.
**FRs covered:** nenhum — infraestrutura de apresentação.

### FR Coverage Map

FR1: Epic 1 - Login obrigatório, 2 contas provisionadas, sem auto-cadastro.
FR2: Epic 2 - Seleção de competência e upload de planilha .xlsx.
FR3: Epic 2 - Extração de data/estabelecimento/valor/titular de cada lançamento.
FR4: Epic 2 - Atribuição de competência por seleção manual, nunca por data.
FR5: Epic 2 - Merge por delta em reenvio (chave sem valor, correspondência posicional, remoção em cascata).
FR6: Epic 2 - Mapeamento cartão/titular → conta; rejeição de cartão de terceiro não mapeável.
FR7: Epic 3 - Gestão de categorias (criar/editar/remover, aviso e substituição na exclusão).
FR8: Epic 3 - Sugestão automática de categoria por descrição.
FR9: Epic 5 - Identificação de parcelas e chave de compra original (dado que só ganha valor visível no Epic 5).
FR10: Epic 3 - Correção manual de categoria com regra memorizada (fuzzy match).
FR11: Epic 4 - Visão de gastos por pessoa e categoria, por competência.
FR12: Epic 5 - Projeção de parcelas futuras, computada e reconciliada.
FR13: Epic 5 - Comprometimento do limite mensal por mês futuro.
FR14: Epic 6 - Repasse e divisão (total ou parcial) de responsabilidade financeira de lançamento entre o casal.

Nenhum FR ficou de fora (FR1–FR14, 14/14 cobertos). *(FR14 corrigida nesta rodada, 2026-08-20 -- gap pré-existente: adicionada ao Epic List em 2026-07-21, nunca tinha sido incluída neste mapa.)*

## Epic 1: Autenticação e Contas do Casal

O casal consegue logar com suas duas contas próprias e nenhum dado da fatura fica acessível sem sessão válida.
**FRs covered:** FR1

### Story 1.0: Setup inicial do projeto

As a desenvolvedor(a) do projeto,
I want o projeto Next.js configurado com Supabase (Postgres + Auth), Drizzle e deploy no Vercel,
So that as próximas stories tenham uma base funcionando para rodar.

**Acceptance Criteria:**

**Given** a stack definida na arquitetura (Next.js 16.2 App Router, TypeScript 7.x, Node 24 LTS)
**When** o projeto é inicializado
**Then** existe um projeto Supabase (Postgres + Auth) conectado ao app via Drizzle, com Drizzle Kit configurado para migrations
**And** o projeto está publicado no Vercel com deploy funcionando (ainda sem funcionalidade além de uma página inicial)
**And** o NFR4 (durabilidade) é satisfeito por um job de backup diário (Vercel Cron → `server/backup/dump.ts`, dump JSON de todas as tabelas `public` para o Supabase Storage, retenção de 30 dias) em vez de Point-in-Time Recovery — o add-on de PITR custa US$100/mês isolado do plano Pro, desproporcional à escala de 2 usuários; decisão registrada em ARCHITECTURE-SPINE.md

### Story 1.1: Provisionamento das duas contas do casal

As a casal,
I want que nossas duas contas já existam configuradas no sistema,
So that não exista fluxo de auto-cadastro público.

**Acceptance Criteria:**

**Given** o Supabase Auth configurado
**When** as duas contas do casal são criadas com e-mail/senha (via setup administrativo, não autoatendido)
**Then** ambas conseguem autenticar via Supabase Auth
**And** nenhum endpoint de auto-cadastro público está exposto na aplicação

### Story 1.2: Login obrigatório em toda rota de dado

As a pessoa do casal,
I want fazer login para acessar meus dados de fatura,
So that ninguém sem sessão válida veja informações financeiras.

**Acceptance Criteria:**

**Given** uma pessoa não autenticada
**When** ela tenta acessar qualquer rota de dado (upload, lançamentos, categorias, parcelas)
**Then** é redirecionada para a tela de login
**And** nenhuma dessas rotas retorna dado algum sem sessão válida (AD-6)

**Given** uma sessão válida
**When** a pessoa acessa uma rota de dado
**Then** o conteúdo é exibido normalmente

### Story 1.3: Recuperação de senha

As a pessoa do casal,
I want recuperar minha senha caso esqueça,
So that eu não fique bloqueado do app sem depender de recriar minha conta.

**Acceptance Criteria:**

**Given** uma conta existente
**When** a pessoa solicita redefinição de senha informando seu e-mail
**Then** recebe um link de redefinição via Supabase Auth
**And** o fluxo não depende de nenhum passo de recadastro

**Given** um link de redefinição válido
**When** a pessoa define uma nova senha
**Then** consegue logar com a nova senha imediatamente

### Story 1.4: Shell de navegação entre telas

As a pessoa do casal,
I want um menu comum ligando as telas do app (Lançamentos, Upload, Categorias, Cartões, Parcelas),
So that eu consiga navegar entre elas sem digitar URLs manualmente.

**Acceptance Criteria:**

**Given** estou autenticado em qualquer tela de dado do app
**When** a página carrega
**Then** vejo um menu comum (layout compartilhado) com links para Lançamentos, Upload, Categorias e Cartões (Parcelas entra quando a Epic 5 existir)
**And** o item da tela atual fica indicado visualmente como ativo

**Given** o menu comum existe
**When** clico em qualquer item
**Then** navego para a tela correspondente sem precisar digitar a URL

**Nota:** gap identificado após revisão do usuário — nenhuma story anterior cobria navegação entre telas; adicionada retroativamente ao Epic 1 por ser infraestrutura transversal, sem renumerar as demais stories (mesmo padrão da Story 1.0).

**Nota (2026-07-26):** reskin visual do shell de navegação (troca de fonte de tokens/átomos SnowUI → shadcn/ui, avaliação PM+tech-lead+UX) documentado em `DESIGN.md`/`EXPERIENCE.md` — mudança de apresentação, sem alteração de comportamento de navegação; nenhum AC novo. **Nota (2026-07-26, superseded):** esta nota cobria só a troca de proveniência de tokens (sem dependência nova). O usuário decidiu prosseguir com a adoção REAL do shadcn/ui (Tailwind+Radix) — ver Epic 7, Story 7.3, que migra este mesmo shell para o componente `Sidebar` de verdade.

## Epic 2: Ingestão de Fatura

O casal consegue selecionar a competência, subir a planilha do Itaú, mapear cartões novos para uma das duas contas, e reenviar a mesma fatura mês a mês sem duplicar ou perder lançamentos.
**FRs covered:** FR2, FR3, FR4, FR5, FR6

### Story 2.1: Seleção de competência e upload de planilha

As a pessoa do casal,
I want selecionar o mês/ano da fatura e enviar a planilha do Itaú,
So that o app saiba a qual competência atribuir os lançamentos.

**Acceptance Criteria:**

**Given** estou autenticado
**When** seleciono mês e ano num menu e envio um arquivo `.xlsx`
**Then** o upload é aceito e a competência fica registrada para essa importação

**Given** não selecionei mês/ano
**When** tento enviar o arquivo
**Then** o upload é bloqueado com mensagem clara

**Given** envio um arquivo que não é `.xlsx` (incluindo PDF)
**When** o upload é processado
**Then** é rejeitado com mensagem clara

### Story 2.2: Extração de lançamentos e atribuição de competência

As a pessoa do casal,
I want que o app extraia automaticamente os lançamentos da planilha enviada,
So that eu não precise digitar cada gasto manualmente.

**Acceptance Criteria:**

**Given** uma planilha válida do Itaú enviada com competência X (Story 2.1)
**When** o processamento roda
**Then** cada lançamento (data, estabelecimento, valor, titular/cartão bruto) é extraído e persistido com `competencia_ano`/`competencia_mes` = X, independentemente da data individual de cada lançamento (AD-1)
**And** lançamentos que são parcelas (ex: "3/10") são marcados como tal, mesmo que sua identificação plena fique para o Epic 5

**Given** uma planilha fora do layout esperado do Itaú
**When** o processamento roda
**Then** o upload inteiro é rejeitado com mensagem específica, sem lançamentos parciais/corrompidos salvos

### Story 2.3: Mapeamento de cartão/titular para conta do casal

As a pessoa do casal,
I want associar um cartão/titular novo a uma das duas contas,
So that todo lançamento fique atribuído à pessoa certa.

**Acceptance Criteria:**

**Given** um lançamento extraído (Story 2.2) com um titular/cartão ainda não mapeado
**When** o casal abre a tela de mapeamento
**Then** pode associar aquele cartão a uma das duas contas, e a associação vale para lançamentos futuros do mesmo cartão sem pedir confirmação de novo

**Given** um titular/cartão que não corresponde a nenhuma das duas contas do casal (ex: cartão adicional de terceiro)
**When** o sistema tenta processar o upload
**Then** o upload inteiro é rejeitado com aviso específico, exigindo resolução manual antes de prosseguir

**Given** um cartão associado a uma conta (AC acima)
**When** o mapeamento é confirmado
**Then** TODOS os lançamentos já existentes daquele cartão (não só os futuros) passam a contar para essa pessoa em toda visão agregada (Épico 4, Épico 5) na próxima leitura — a atribuição é sempre resolvida em leitura via o titular do cartão, nunca precisa de reprocessamento/backfill dos lançamentos já salvos *(AC adicionado retroativamente — auditoria 2026-07-19, achado 2: a palavra "futuros" no AC original nunca excluiu os existentes na implementação real, mas a ambiguidade do texto era real; a mensagem de confirmação do mapeamento também passou a informar quantos lançamentos existentes e em quais competências foram afetados, para tornar esse efeito visível)*

**Given** um cartão marcado como "não é do casal" por engano
**When** o casal acessa a tela de mapeamento
**Then** existe uma forma de desfazer essa marcação, devolvendo o cartão ao estado pendente de mapeamento *(AC adicionado retroativamente — auditoria 2026-07-19: o AC original não previa nenhum caminho de reversão para essa decisão)*

### Story 2.4: Merge por delta em reenvio da mesma competência

As a pessoa do casal,
I want reenviar a planilha da mesma competência sem duplicar gastos,
So that eu possa atualizar a fatura conforme novos gastos aparecem antes do fechamento.

**Acceptance Criteria:**

**Given** lançamentos já salvos para uma competência
**When** a mesma planilha (ou uma nova exportação da mesma fatura em aberto) é reenviada
**Then** lançamentos já existentes (chave: data + estabelecimento normalizado + titular/cartão, sem considerar valor) não são duplicados
**And** um lançamento cuja chave já existe mas com valor diferente tem o valor atualizado (ex: pré-autorização ajustada ao valor final)

**Given** duas compras iguais no mesmo estabelecimento e dia (mesma chave)
**When** a planilha é reenviada
**Then** ambas são preservadas por correspondência posicional — nenhuma é descartada por engano

**Given** categorias já corrigidas manualmente em lançamentos existentes
**When** um reenvio acontece
**Then** essas categorias não são sobrescritas

**Given** um lançamento previamente salvo que não aparece mais no reenvio
**When** o processamento roda
**Then** ele é removido/desconsiderado da fatura

## Epic 3: Categorização de Gastos

O casal consegue definir suas próprias categorias, receber sugestão automática por lançamento, e corrigir manualmente — com a correção virando regra memorizada para os próximos meses.
**FRs covered:** FR7, FR8, FR10

### Story 3.1: Gestão de categorias do casal

As a pessoa do casal,
I want criar, editar e remover categorias,
So that eu possa classificar meus gastos do jeito que faz sentido pra gente.

**Acceptance Criteria:**

**Given** estou autenticado
**When** crio uma nova categoria com um nome
**Then** ela fica disponível (compartilhada pelas duas contas, AD-8) para classificar lançamentos

**Given** tento excluir uma categoria com lançamentos associados
**When** confirmo a intenção de excluir
**Then** o sistema avisa antes quantos lançamentos serão afetados

**Given** o aviso de exclusão foi mostrado
**When** escolho uma categoria substituta (nova ou existente)
**Then** todos os lançamentos associados são migrados automaticamente para a substituta

**Given** o aviso de exclusão foi mostrado
**When** recuso escolher uma substituta
**Then** os lançamentos afetados ficam marcados "categoria removida" até reclassificação manual — nunca perdem a informação silenciosamente

**Given** estou criando ou editando uma categoria
**When** opcionalmente escolho um ícone de um conjunto fechado de 7 opções (ou deixo "Nenhum")
**Then** o ícone escolhido fica associado à categoria e passa a ser exibido em `/lancamentos` junto de cada lançamento dessa categoria; categorias sem ícone escolhido continuam usando o indicador padrão (círculo com a inicial do nome) *(AC adicionado retroativamente — 2026-07-23: capacidade nova e visível pedida explicitamente pelo usuário após ver o indicador padrão em produção — nenhum AC anterior cobria escolha de ícone — avaliada como extensão desta story por PM+tech-lead+UX (convergência unânime), não epic/story nova, por caber inteiramente no escopo já cartografado "classificar meus gastos do jeito que faz sentido pra gente". Desenho completo (rejeição de inferência automática por palavra-chave e de emoji real, conjunto de 7 ícones, interação de grade/sticker-picker) documentado em `EXPERIENCE.md`/`DESIGN.md` (workspace `ux-fatura-a-dois-2026-07-18`), seção "Ícone de categoria")*

### Story 3.2: Sugestão automática de categoria

As a pessoa do casal,
I want que cada lançamento novo já venha com uma categoria sugerida,
So that eu não precise categorizar tudo manualmente.

**Acceptance Criteria:**

**Given** um lançamento novo extraído (Epic 2)
**When** ele é exibido pela primeira vez
**Then** já tem uma categoria sugerida com base na descrição do estabelecimento, ou "sem categoria" explícito — nunca aparece em branco sem indicação

### Story 3.3: Correção manual de categoria com regra memorizada

As a pessoa do casal,
I want corrigir a categoria de qualquer lançamento (meu ou do meu parceiro),
So that o app aprenda e não erre a mesma coisa de novo.

**Acceptance Criteria:**

**Given** um lançamento com categoria sugerida errada
**When** eu corrijo manualmente para outra categoria
**Then** a correção se aplica imediatamente, e uma regra memorizada por padrão de estabelecimento (normalizado) é criada/atualizada, valendo para as duas contas

**Given** a regra memorizada existe
**When** um lançamento novo com estabelecimento aproximado (fuzzy match, não exato) ao da regra aparece
**Then** ele já vem sugerido com a categoria da regra, com prioridade sobre a sugestão genérica (Story 3.2)

**Given** duas regras memorizadas conflitantes poderiam casar com o mesmo lançamento
**When** a sugestão é calculada
**Then** a regra mais recentemente atualizada prevalece

**Given** uma regra memorizada aponta para uma categoria que é excluída (Story 3.1)
**When** a exclusão acontece com substituta escolhida
**Then** a regra é redirecionada para a categoria substituta
**And** se a exclusão acontecer sem substituta, a regra é removida junto — nunca fica sugerindo uma categoria que não existe mais

## Epic 4: Visão de Gastos por Competência

O casal consegue ver, para qualquer competência de fatura, quanto cada um gastou e em que categorias, combinado e individualmente.
**FRs covered:** FR11

### Story 4.1: Visão de gastos por pessoa e categoria

As a pessoa do casal,
I want ver, para uma competência escolhida, quanto cada um gastou e em quê,
So that a gente saiba rapidamente pra onde foi o dinheiro sem reler a planilha.

**Acceptance Criteria:**

**Given** lançamentos existentes para uma competência (Epic 2, categorizados via Epic 3)
**When** seleciono essa competência
**Then** vejo o total gasto por pessoa e o detalhamento por categoria dentro do gasto de cada pessoa

**Given** a tela de gastos está aberta
**When** alterno entre visão combinada e individual
**Then** os totais mudam de acordo

**Given** lançamentos com titular ainda pendente de mapeamento (Story 2.3) ou marcados "categoria removida" (Story 3.1)
**When** vejo a competência
**Then** eles aparecem num grupo separado "pendente de revisão" — nunca ausentes silenciosamente da visão

**Given** a lista de lançamentos individuais da competência (Story 3.3)
**When** um lançamento tem titular já mapeado
**Then** ele mostra de quem é (primeiro nome do titular do cartão), não só o total agregado por pessoa *(AC adicionado retroativamente — auditoria 2026-07-19, rodada 3: FR11/este AC original prometiam só o total por pessoa agregado, nunca a visibilidade de titular por lançamento individual — capacidade nova pedida explicitamente pelo usuário, avaliada como extensão desta story por PM+tech lead, não epic/story nova, por caber inteiramente no escopo já cartografado "ver quanto cada um gastou e em quê")*

**Given** a visão de gastos por competência
**When** o casal seleciona uma pessoa específica num filtro
**Then** tanto o resumo agregado quanto a lista de lançamentos individuais mostram só os dados dessa pessoa, e o alternador combinada/individual (AC acima) deixa de ser exibido enquanto o filtro estiver ativo *(AC adicionado retroativamente — auditoria 2026-07-19, rodada 3: refinamento direto do AC "alterno entre visão combinada e individual" já existente, estreitando-o a uma pessoa específica)*

**Given** a visão de gastos por competência
**When** o casal seleciona uma categoria específica num filtro
**Then** tanto o total quanto a lista de lançamentos individuais mostram só os dados dessa categoria, o total recalcula sem exigir novo carregamento de página, e o bloco "pendente de revisão" continua mostrando todos os pendentes independente desse filtro (mesmo princípio já aplicado ao filtro de pessoa) *(AC adicionado retroativamente — auditoria 2026-07-19, rodada 4: capacidade nova e visível — nenhum AC anterior cobria filtrar por categoria — mas cabe no escopo já mapeado do épico "ver quanto cada um gastou e em que categorias"; refinamento direto, não um épico/story novo)*

**Nota de implementação (2026-07-19, rodada 3):** `/gastos` (rota original desta story) e `/lancamentos` (Story 3.3) foram unificadas numa única tela em `/lancamentos` — decisão de UX documentada em `EXPERIENCE.md`, seção "Unificação de Lançamentos e Gastos numa Única Visão". `/gastos?...` continua resolvendo via redirect (preserva querystring), não é uma rota removida do produto, só da navegação.

**Nota de implementação (2026-07-19, rodada 4):** layout de `/lancamentos` reorganizado em duas colunas (`≥768px`) — lista de lançamentos com rolagem própria à esquerda, painel de filtro/resumo/total/pendentes à direita, sem rolagem própria por já caber sempre na tela — decisão de UX documentada em `EXPERIENCE.md`, seção "Lista Rolante + Total Central Estático". Puramente apresentacional (nenhum dado novo além do necessário para o filtro de categoria acima); exceção documentada em `DESIGN.md` ao padrão de coluna única do resto do produto, escopada só a esta tela.

## Epic 5: Parcelas Futuras e Comprometimento de Limite

O casal consegue ver quanto das compras parceladas em andamento ainda vai aparecer nas próximas faturas e quanto isso já compromete do limite mensal de cada mês seguinte.
**FRs covered:** FR9, FR12, FR13

### Story 5.1: Identificação de parcelas e compra original

As a pessoa do casal,
I want que o app reconheça quando um gasto é uma parcela,
So that ele possa ser rastreado ao longo dos meses.

**Acceptance Criteria:**

**Given** um lançamento com indicação de parcela na descrição (ex: "3/10", Epic 2 Story 2.2)
**When** ele é extraído
**Then** o sistema registra o número da parcela atual, o total de parcelas, e o valor de cada parcela

**Given** duas parcelas da mesma compra em faturas diferentes
**When** ambas são processadas
**Then** são reconhecidas como pertencentes à mesma compra original via a chave titular/cartão + estabelecimento normalizado + valor da parcela + total de parcelas (AD-4, AD-9)

**Given** um lançamento identificado como parcela (`parcelaNumero`/`parcelaTotal` preenchidos)
**When** ele aparece em qualquer tela que lista lançamentos individuais (não só `/parcelas`, Story 5.2 — inclui `/lancamentos`, Épico 4)
**Then** o número da parcela é visível junto ao lançamento (ex: "3/12") — dado identificado e nunca exposto é equivalente, do ponto de vista do usuário, a nunca ter sido identificado *(AC adicionado retroativamente — auditoria 2026-07-19, achado 1: o AC original só cobria a identificação/escrita do dado, nenhum AC desta story ou de `/lancamentos` (Story 3.3, que criou a tela) exigia sua exibição — gap real que permitiu o dado existir desde este Épico sem nunca aparecer em `/lancamentos`)*

### Story 5.2: Projeção de parcelas futuras

As a pessoa do casal,
I want ver quais parcelas ainda vão aparecer nas próximas faturas,
So that eu saiba o que vem pela frente antes da fatura fechar.

**Acceptance Criteria:**

**Given** uma compra parcelada em andamento (Story 5.1)
**When** acesso a tela de parcelas
**Then** vejo, para cada mês futuro, o total de parcelas que vão incidir naquele mês, computado em leitura — nunca uma linha real de lançamento (AD-7)

**Given** uma nova fatura processada
**When** uma parcela projetada corresponde a uma parcela real extraída (mesma chave de compra original)
**Then** a projeção correspondente sai da lista de "futuras"

**Given** o casal pulou um mês sem enviar fatura
**When** a próxima fatura real chega
**Then** a reconciliação realinha a projeção pela parcela real, não pela contagem calendário

**Given** um lançamento removido no merge por delta (Epic 2, Story 2.4) era a primeira parcela conhecida de uma compra
**When** a remoção acontece
**Then** a projeção correspondente é retraída — o comprometimento de limite mensal (Story 5.3) não continua contando uma compra desfeita

### Story 5.3: Comprometimento do limite mensal

As a pessoa do casal,
I want ver quanto do limite mensal de cada mês seguinte já está comprometido pelas parcelas,
So that eu possa decidir uma compra maior com o número real na frente.

**Acceptance Criteria:**

**Given** parcelas projetadas para um mês futuro específico (Story 5.2)
**When** acesso esse mês na tela de parcelas
**Then** vejo a soma de todas as parcelas projetadas para aquele mês, separadas por pessoa e agregada no total do casal

## Epic 6: Repasse e Divisão de Responsabilidade Financeira entre o Casal

*(adicionado 2026-07-21, avaliação PM+tech-lead+UX sobre novo objetivo do usuário — ver `.memlog.md` do goal-engine para o veredito completo dos 3 papéis; renomeado 2026-08-20 ao generalizar para valor parcial, ver Story 6.2)*

O casal consegue atribuir a um lançamento — total ou parcialmente — a responsabilidade financeira da outra pessoa, mesmo tendo caído no próprio cartão — sem perder a informação de quem de fato fez a compra.
**FRs covered:** FR14

### Story 6.1: Repasse e desfazer repasse de lançamento

**Superseded por Story 6.2** (2026-08-20) — o mecanismo binário desta story (repassar/desfazer o lançamento inteiro) foi generalizado pela Story 6.2 para suportar também divisão parcial de valor; repasse total passa a ser o caso particular da 6.2 em que o valor atribuído é igual ao valor total. Story mantida abaixo intacta como registro histórico do que foi implementado primeiro — não reimplementar isoladamente, a Story 6.2 já assume esta base.

As a pessoa do casal,
I want marcar um gasto que caiu no meu cartão como responsabilidade do meu parceiro (e poder desfazer isso depois),
So that o total e a lista de gastos de cada um reflitam quem realmente deve pagar por aquilo, sem perder o registro de quem fez a compra.

**Acceptance Criteria:**

**Given** um lançamento com titular já mapeado (Epic 2, Story 2.3)
**When** marco esse lançamento como "repassado" para o parceiro
**Then** o valor deixa de contar no total/detalhamento por categoria de quem fez a compra (Story 4.1) e passa a contar no do parceiro, mas o titular do cartão (quem de fato gastou) continua visível junto ao lançamento, com um indicador distinto do titular-badge normal informando que foi repassado

**Given** um lançamento com titular ainda pendente de mapeamento (motivo `titular_pendente`, Story 2.3)
**When** vejo esse lançamento na lista
**Then** a ação de repassar não está disponível — não é possível repassar algo cujo titular ainda é desconhecido

**Given** um lançamento já repassado
**When** acesso a ação de desfazer o repasse
**Then** o lançamento volta a contar no total/lista de quem originalmente fez a compra, e a ação pode ser repetida (repassar/desfazer) qualquer número de vezes

**Given** dois cliques/dispositivos tentando repassar (ou desfazer) o mesmo lançamento ao mesmo tempo
**When** a segunda ação chega depois da primeira já ter sido aplicada
**Then** a segunda é rejeitada com uma mensagem clara (estado já mudou), nunca aplicada silenciosamente por cima — mesmo padrão de guard já usado em `mapearCartao`/`rejeitarCartaoTerceiro` (Story 2.3)

**Given** um lançamento identificado como parcela de uma compra em andamento (Epic 5, Story 5.1)
**When** repasso essa parcela
**Then** o repasse propaga automaticamente às parcelas futuras já projetadas da mesma compra (Story 5.2) e ao comprometimento de limite mensal (Story 5.3) — o casal não precisa repetir o repasse mês a mês; quando a parcela real do mês seguinte chegar por um novo upload (Epic 2, Story 2.2), ela herda o mesmo repasse da parcela mais recente conhecida da mesma compra

**Given** um lançamento repassado manualmente
**When** a mesma competência é reenviada (Epic 2, Story 2.4, merge por delta) e o lançamento corresponde pela chave de delta
**Then** o repasse não é perdido nem revertido pelo reenvio — mesma garantia já dada para categoria corrigida manualmente

**Given** um repasse feito ou desfeito
**When** consulto o dado do lançamento
**Then** existe um registro mínimo de quem fez a ação e quando, mesmo sem uma tela de histórico dedicada — suficiente para investigar uma divergência encontrada meses depois

**Nota de implementação:** desenho de dado, regras de agregação e propagação a parcelas documentados na avaliação técnica (Winston/tech-lead) registrada no `.memlog.md` do goal-engine em 2026-07-21 — coluna `responsavelId` (nullable, override de `cartao.usuarioId` só para fins de total/agregação) + `repassadoPor`/`repassadoEm` (rastro mínimo) em `lancamento`, sem tabela de histórico separada. Desenho de UX (badge de repasse, botão de ação por item, comportamento dos filtros) documentado em `EXPERIENCE.md`/`DESIGN.md` (workspace `ux-fatura-a-dois-2026-07-18`), seção "Repasse de Lançamento para a Outra Pessoa".

### Story 6.2: Divisão parcial de lançamento (generaliza o repasse total da Story 6.1)

As a pessoa do casal,
I want poder atribuir ao meu parceiro só uma parte do valor de um lançamento (não só o total), e editar ou remover essa divisão depois,
So that gastos naturalmente fracionados entre nós dois (ex: mercado, contas de casa) sejam registrados com o valor real de cada um, sem precisar mentir pro sistema repassando tudo ou nada.

**Acceptance Criteria:**

**Given** um lançamento com titular já mapeado (Epic 2, Story 2.3), sem divisão registrada
**When** atribuo um valor de responsabilidade ao parceiro, de qualquer quantia entre R$0,01 e o valor total do lançamento (inclusive o total inteiro)
**Then** o valor atribuído passa a contar no total/detalhamento por categoria do parceiro (Story 4.1), o valor restante (total menos o atribuído) continua contando para quem fez a compra, e o titular do cartão (quem de fato gastou) continua sempre visível junto ao lançamento; quando o valor atribuído é igual ao total, o comportamento é idêntico ao repasse completo já existente (Story 6.1)

**Given** um lançamento com uma divisão já registrada
**When** qualquer um dos dois vê esse lançamento na lista, filtrando por qualquer uma das duas pessoas
**Then** o item aparece para AMBAS quando o valor é parcialmente dividido (a parte não atribuída ainda conta para quem comprou), mostrando um indicador com o valor total original e o valor especificamente atribuído ao parceiro visíveis juntos — nunca só um dos dois números

**Given** um lançamento com titular ainda pendente de mapeamento (motivo `titular_pendente`, Story 2.3)
**When** vejo esse lançamento na lista
**Then** a ação de dividir não está disponível — não é possível dividir algo cujo titular ainda é desconhecido

**Given** um lançamento com uma divisão já registrada (total ou parcial)
**When** qualquer um dos dois edita o valor atribuído (para outra quantia, incluindo o total = "reverter a repasse completo") ou remove a divisão inteiramente
**Then** o novo valor (ou a remoção completa, devolvendo o lançamento inteiro a quem originalmente comprou) é aplicado, e a ação pode ser repetida (dividir/editar/remover) qualquer número de vezes, por qualquer um dos dois — sem restrição a quem criou a divisão originalmente

**Given** uma tentativa de atribuir um valor maior que o total do lançamento, ou um valor zero/negativo
**When** a ação é submetida
**Then** é rejeitada com uma mensagem clara antes de qualquer escrita — o valor atribuído nunca excede o total nem é zero/negativo

**Given** dois cliques/dispositivos tentando dividir, editar ou remover a divisão do mesmo lançamento ao mesmo tempo
**When** a segunda ação chega depois da primeira já ter sido aplicada
**Then** a segunda é rejeitada com uma mensagem clara (estado já mudou), nunca aplicada silenciosamente por cima — mesmo padrão de guard já usado em `mapearCartao`/`rejeitarCartaoTerceiro` (Story 2.3) e em `repassarLancamento`/`desfazerRepasse` (Story 6.1)

**Given** um lançamento identificado como parcela de uma compra em andamento (Epic 5, Story 5.1)
**When** divido essa parcela por um valor X
**Then** o mesmo valor X (fixo em reais, não uma proporção) propaga automaticamente às parcelas futuras já projetadas da mesma compra (Story 5.2) e ao comprometimento de limite mensal (Story 5.3) — o casal não precisa repetir a divisão mês a mês; quando a parcela real do mês seguinte chegar por um novo upload (Epic 2, Story 2.2), ela herda a mesma divisão da parcela mais recente conhecida da mesma compra

**Given** um lançamento dividido manualmente
**When** a mesma competência é reenviada (Epic 2, Story 2.4, merge por delta) e o lançamento corresponde pela chave de delta
**Then** a divisão não é perdida nem revertida pelo reenvio — mesma garantia já dada para categoria corrigida manualmente e para repasse (Story 6.1); se o reenvio reduzir o valor total do lançamento para um valor menor que o já atribuído, o valor atribuído é ajustado automaticamente para nunca exceder o novo total (nunca falha o reenvio, nunca deixa um valor atribuído maior que o total)

**Given** uma divisão feita ou editada
**When** consulto o dado do lançamento
**Then** existe um registro mínimo de quem fez a última ação e quando, mesmo sem uma tela de histórico dedicada — suficiente para investigar uma divergência encontrada meses depois

**Given** os lançamentos já repassados integralmente em produção antes desta story (via `responsavelId` da Story 6.1)
**When** esta story entra em produção
**Then** o histórico de repasses existentes é migrado para o novo modelo sem perda de dado — continuam aparecendo como repassados integralmente (valor atribuído = valor total), sem exigir nenhuma ação manual do casal

**Nota de implementação:** avaliação técnica (Winston/tech-lead) registrada no `.memlog.md` do goal-engine em 2026-08-20 recomenda colunas novas em `lancamento` (`divisaoParaId`, `divisaoValorCentavos`, `divididoPor`, `divididoEm`) em vez de tabela 1:N separada (domínio é sempre exatamente 2 contas — Não-Objetivos do PRD já proíbe mais de duas contas — uma tabela resolveria um problema que este produto não tem), com migração dos dados de `responsavelId` já em produção (Story 6.1) para o novo formato (divisão = 100% do valor). Módulo novo (`server/visualizacao/dividir-lancamento.ts`), não extensão de `repassarLancamento` (máquina de estados binária, reescrevê-la para um terceiro estado é mais arriscado que um módulo irmão). `resumo-gastos.ts` precisa fracionar a contribuição de um lançamento dividido entre duas pessoas/categorias (quebra deliberadamente a invariante anterior de "um lançamento conta para uma pessoa só"); filtro de pessoa em `lancamentos-view.tsx` muda de comparação exata para inclusão. Desenho de UX (painel expansível com input de valor, variante do badge com valor no texto, ação simétrica) documentado em `EXPERIENCE.md`/`DESIGN.md` (workspace `ux-fatura-a-dois-2026-07-18`), seção "Repasse e Divisão de Lançamento para a Outra Pessoa".

## Epic 7: Infraestrutura de Design System — Migração para shadcn/ui

*(adicionado 2026-07-26, avaliação PM+tech-lead+UX sobre novo objetivo do usuário — ver `.memlog.md` do goal-engine para o plano completo dos 3 papéis)*

O produto migra de CSS artesanal (`app/globals.css`) para o shadcn/ui real (Tailwind CSS + Radix UI + componentes copiados via CLI), preservando a paleta de cor/radius/sombra já aprovada (rodadas 7/9/10) e todo o comportamento de UX já especificado (sidebar off-canvas mobile sem modal, feedback inline de Server Action, disciplina de coluna única, `<select>` nativo). Trabalho de infraestrutura de apresentação — nenhum comportamento de usuário muda.
**FRs covered:** nenhum — infraestrutura de apresentação.

### Story 7.1: Suíte de QA automatizada (Playwright) + baseline

As a desenvolvedor(a)/mantenedor(a) do projeto,
I want uma suíte automatizada de verificação estrutural e visual antes de qualquer migração de componente,
So that a migração real do design system tenha uma rede de segurança que hoje não existe (zero teste automatizado no projeto, apesar do Playwright já estar instalado).

**Acceptance Criteria:**

**Given** o estado atual do app (CSS artesanal, antes de qualquer mudança desta Epic)
**When** a suíte de QA é executada pela primeira vez
**Then** captura um baseline (screenshots + resultado de axe-core + contraste WCAG calculado) do estado atual, servindo como ponto de comparação para toda story seguinte desta Epic

**Given** qualquer rota real do app (autenticada via perfil persistente de Chromium, mesmo caminho já usado nesta run)
**When** a suíte estrutural roda
**Then** confirma ausência de erro de console/página, zero violação crítica/séria de acessibilidade (axe-core), e contraste WCAG AA calculado via `getComputedStyle` nos pares texto/fundo já documentados em `app/globals.css` — em claro e escuro

**Given** as 4 telas amostradas para verificação visual (`/lancamentos`, `/categorias`, `/`, `/login`)
**When** a suíte visual roda em claro e escuro
**Then** produz um diff de screenshot (via `toHaveScreenshot()` do Playwright) contra o baseline capturado, sinalizando qualquer mudança visual para revisão humana

**Nota de implementação:** pré-requisito bloqueante — nenhuma story seguinte desta Epic começa sem o baseline capturado. Plano técnico completo (estrutura de arquivos `e2e/`, fixture de autenticação, biblioteca de contraste WCAG) no `.memlog.md` do goal-engine, avaliação de Winston/tech-lead, 2026-07-26.

### Story 7.2: Setup do Tailwind + shadcn/ui e camada de tokens

As a desenvolvedor(a) do projeto,
I want Tailwind CSS e o shadcn/ui CLI configurados, com os tokens de cor/radius/sombra já aprovados aplicados na convenção do shadcn,
So that os componentes futuros tenham uma base de tema correta, sem nenhuma mudança visual perceptível ainda.

**Acceptance Criteria:**

**Given** o app sem Tailwind/Radix hoje
**When** o setup é concluído (`npx shadcn init`, `components.json`; dependências: `tailwindcss`, `class-variance-authority`, `clsx`+`tailwind-merge`, `lucide-react`, `@radix-ui/react-slot`)
**Then** a suíte de QA (Story 7.1) roda contra o app e não aponta nenhuma diferença visual em relação ao baseline (paridade de pixel)

**Given** que o produto usa dark mode via `prefers-color-scheme`, sem toggle manual
**When** a configuração de dark mode do Tailwind/shadcn é definida
**Then** usa a variante de media query, não a variante `.dark` por classe manual (padrão do boilerplate do shadcn) — achado real do tech lead: sem essa correção, nenhum `dark:` aplicado nas stories seguintes dispararia em produção, regressão silenciosa completa do modo escuro sem erro de build

**Given** os tokens já aprovados (`{colors.accent}` preto/roxo-claro rodada 7, `{rounded.DEFAULT}` 10px, sombra sutil rodada 10, mecanismo dual do `card`)
**When** o tema do shadcn é configurado
**Then** `--primary` do shadcn recebe o valor de `{colors.accent}` (mesmo papel/significado — nome só emprestado, nunca o inverso); o papel de "hover sutil" do shadcn (`--accent`, semanticamente diferente do `{colors.accent}` do produto) recebe um token novo próprio, nunca reaproveitando o nome/valor de `{colors.accent}`; `--card`/`--card-foreground` do shadcn ficam definidos mas o componente `Card` real do produto não os consome — mantém o mecanismo dual (claro: fundo+sombra sem borda; escuro: superfície+borda sem sombra) via classe composta própria

### Story 7.3: Shell de navegação — sidebar (corte atômico)

As a pessoa do casal,
I want o mesmo shell de navegação de hoje, agora implementado com o componente `Sidebar` do shadcn/ui,
So that a base de navegação de todo o app migre de uma vez, sem duas versões de nav coexistindo entre telas.

**Acceptance Criteria:**

**Given** o shell de navegação atual (desktop fixo + painel off-canvas mobile sem modal, ver `EXPERIENCE.md` → Accessibility Floor)
**When** a migração para o componente `Sidebar` do shadcn acontece
**Then** a estrutura desktop usa o componente oficial do shadcn; o painel off-canvas mobile **continua a implementação customizada já existente** — o `Sheet`/`Dialog` padrão do bloco oficial do shadcn não é adotado, por ser modal de verdade (`role="dialog"`, focus-trap completo), o que contradiz o contrato já documentado ("sem modal", foco só no primeiro link, fecha em Escape/scrim)

**Given** a migração da sidebar
**When** publicada
**Then** nenhuma tela do grupo `(app)` fica com a nav antiga enquanto outra já tem a nova — é um corte único, não fatiado por tela

**Given** a suíte de QA (Story 7.1)
**When** roda contra a nova sidebar
**Then** zero violação nova de acessibilidade e o diff visual é revisado como intencional (mudança de implementação, aparência preservada)

### Story 7.4: Migração de componentes — telas de autenticação de baixo tráfego

As a pessoa do casal,
I want `/esqueci-senha` e `/redefinir-senha` usando os componentes reais do shadcn (Button, Input, Card),
So that a migração comece pelas telas de menor consequência se algo ficar visualmente imperfeito por alguns dias.

**Acceptance Criteria:**

**Given** as telas `/esqueci-senha` e `/redefinir-senha` (fora do grupo `(app)`, sem sidebar)
**When** os componentes internos (formulário, botão, alerta de erro) são trocados pelos equivalentes shadcn
**Then** o comportamento existente (mensagem genérica anti-enumeração, fluxo PKCE, feedback de erro) não muda — só a implementação visual
**And** a suíte de QA confirma zero regressão estrutural/de acessibilidade

### Story 7.5: Migração de componentes — login

As a pessoa do casal,
I want `/login` usando os componentes reais do shadcn,
So that o ponto de entrada obrigatório do app migre depois que o processo já foi validado nas telas de menor risco (Story 7.4).

**Acceptance Criteria:**

**Given** a tela `/login`
**When** migrada para os componentes shadcn
**Then** o fluxo de autenticação (submissão, erro, redirecionamento pós-login) permanece idêntico
**And** a suíte de QA confirma zero regressão

### Story 7.6: Migração de componentes — telas de conteúdo simples (Parcelas, Cartões)

As a pessoa do casal,
I want `/parcelas` e `/cartoes` usando os componentes reais do shadcn (Card, Badge, Button),
So that as telas consultadas com menor frequência migrem antes das de uso diário.

**Acceptance Criteria:**

**Given** `/parcelas` e `/cartoes` (cards de resumo, badges de pendência, itens de lista)
**When** migradas
**Then** toda a lógica existente (identificação de parcela, mapeamento de cartão, badge de pendência) permanece funcionando sem alteração de comportamento
**And** a suíte de QA confirma zero regressão

### Story 7.7: Migração de componentes — Categorias

As a pessoa do casal,
I want `/categorias` usando os componentes reais do shadcn,
So that a tela de formulário mais complexa (seletor de ícone) seja migrada com cuidado antes da tela final.

**Acceptance Criteria:**

**Given** o formulário de categoria, incluindo o `icone-picker` (radio group com input visualmente escondido, semântica nativa)
**When** migrado para os componentes shadcn
**Then** o `<select>`/campos nativos continuam nativos — nenhum vira Radix Select, que perderia o picker nativo do sistema operacional em mobile; o padrão de acessibilidade do `icone-picker` (radio group real, foco visível, `:has()`) é preservado
**And** a suíte de QA confirma zero regressão

### Story 7.8: Migração de componentes — Início (Dashboard)

As a pessoa do casal,
I want `/` usando os componentes reais do shadcn,
So that o dashboard inicial migre antes da tela mais crítica.

**Acceptance Criteria:**

**Given** a tela `/` (3 estados priorizados, badges de pendência, comprometimento do próximo mês)
**When** migrada
**Then** os 3 estados e a lógica de detecção (fatura não enviada, cartão pendente, tudo em dia) permanecem funcionando sem alteração de comportamento
**And** a suíte de QA confirma zero regressão

### Story 7.9: Migração de componentes — Upload

As a pessoa do casal,
I want `/upload` usando os componentes reais do shadcn,
So that a tela de envio de arquivo real seja migrada com verificação funcional extra (não só visual).

**Acceptance Criteria:**

**Given** a tela `/upload` (seleção de competência, input de arquivo, submissão)
**When** migrada
**Then** o fluxo de envio de arquivo real (`.xlsx`) continua funcionando sem alteração de comportamento
**And** a suíte de QA confirma zero regressão; verificação funcional manual extra com um envio de arquivo real antes de considerar concluída

### Story 7.10: Migração de componentes — Lançamentos (última, maior risco)

As a pessoa do casal,
I want `/lancamentos` usando os componentes reais do shadcn,
So that a tela mais usada e tecnicamente mais complexa do produto (grid de 2 colunas, ícone de categoria, badges, destaque de card) migre por último, com o processo já validado nas stories anteriores.

**Acceptance Criteria:**

**Given** `/lancamentos` (grid de 2 colunas com altura compartilhada, filtro de categoria/pessoa reativo, `category-icon`, `card-highlight`, `titular-badge`/`badge-repasse`)
**When** migrada para os componentes shadcn
**Then** toda a interatividade (filtro reativo client-side, altura compartilhada entre lista e painel, badges) permanece funcionando sem alteração de comportamento
**And** a suíte de QA confirma zero regressão em claro e escuro
**And** um dos dois usa a tela com dado real antes de considerar a migração do Epic 7 concluída

**Nota de implementação:** `AlertDialog` continua deferido (nenhuma ação destrutiva órfã que precise dele hoje); `Toast` não é adotado (feedback inline existente é mais preciso). Plano técnico completo (sequenciamento, resolução de `--accent`/`--card`, achado de dark mode via media query, tabela de substituição componente a componente de Sally, critério de rollback por story de John) registrado no `.memlog.md` do goal-engine em 2026-07-26.

## Epic 8: Redesign Profissional — Ícones de Navegação e Hierarquia Visual

*(adicionado 2026-07-30, avaliação PM+tech-lead+UX sobre novo objetivo do usuário, após Epic 7 concluído — ver `.memlog.md` do goal-engine para o plano completo dos 3 papéis e a resolução da ambiguidade Bootstrap-como-inspiração)*

O usuário pediu que o produto "pareça produto profissional, não recibo minimalista", inspirado nos Examples e no Bootstrap Icons do Bootstrap — confirmado explicitamente como inspiração de repertório visual (não dependência literal do framework/pacote) e como polimento de componentes/hierarquia (não adoção do paradigma de layout tipo dashboard/marketing dos Examples). Escopo: ícones reais no chrome de navegação compartilhado (`nav.tsx`, via `lucide-react` — já instalado, zero dependência nova), hierarquia tipográfica mais forte (`section-title` 1.1rem, documentado desde a rodada 6 e nunca implementado), cards com mais respiro (padding), hover/ativo de navegação mais nítido. Trabalho de infraestrutura de apresentação — nenhum comportamento de usuário muda, nenhuma rota nova. Ver `DESIGN.md`/`EXPERIENCE.md` (rodada 14) para a especificação visual completa.

**FRs covered:** nenhum — infraestrutura de apresentação.

### Story 8.1: Chrome compartilhado — ícones de navegação e tokens base

As a pessoa do casal,
I want a sidebar de navegação com ícones reais ao lado de cada item, e os tokens visuais base (padding de card, hover de navegação) atualizados,
So that a primeira impressão do produto (chrome presente em toda tela) já comunique "profissional", com o processo de migração começando pelo componente único e compartilhado, antes de qualquer tela de conteúdo.

**Acceptance Criteria:**

**Given** a sidebar de navegação (`nav.tsx`, desktop e painel off-canvas mobile) com os 5 itens (Início, Lançamentos, Cartões, Categorias, Parcelas) hoje só com texto
**When** migrada
**Then** cada item ganha um ícone `lucide-react` à esquerda do rótulo, mesma gramática visual (`stroke="currentColor"`, monocromático) já usada em `category-icon` — nunca a biblioteca Bootstrap Icons, nunca emoji
**And** o comportamento existente (item ativo, badge de pendência, off-canvas mobile com foco/Escape/scrim, `aria-current`) permanece inalterado

**Given** o `Card` vendorizado real em produção (`components/ui/card.tsx`, `py-6`/`px-6` = 1.5rem — não a classe CSS artesanal `.card`, já morta desde o Épico 7) e o hover de `sidebar-nav` (`rgba(15,15,15,0.05)`)
**When** o padding sobe para `{spacing.4}` (1.75rem, aumento real sobre o 1.5rem já implementado) e o hover para `rgba(15,15,15,0.08)` (par escuro equivalente)
**Then** todo `card`/`item-card`/`summary-card`/`card-highlight` do produto reflete o novo padding uniformemente, e o contraste do hover é verificado (WCAG AA) nos dois modos antes de aceitar

**Given** a suíte de QA (Story 7.1)
**When** rodada após a mudança
**Then** confirma zero regressão estrutural/de acessibilidade; diff visual (screenshot) revisado manualmente antes de aceitar, dado que afeta toda tela do grupo `(app)` simultaneamente

**Nota de implementação:** migração de passada única (regra de atomicidade já aplicada à sidebar no Epic 7) — nunca duas telas com `nav.tsx` diferente coexistindo em produção. Mapeamento exato de qual ícone Lucide representa cada item de menu é decisão de implementação, não travada no spec.

### Story 8.2: Consistência estrutural e telas simples

As a pessoa do casal,
I want a última seção do produto ainda fora do padrão `Card` migrada, e a hierarquia visual das telas mais simples (`/categorias`, `/parcelas`, `/cartoes`) confirmada,
So that o restante do produto acompanhe a mudança de chrome da Story 8.1 sem deixar essas telas visualmente desatualizadas ou inconsistentes.

**Nota de replanejamento (2026-07-30, achado real da investigação desta story):** o AC original desta story pedia implementar `{typography.section-title.fontSize}` (1.1rem/17.6px) em todo `<h2 className="section-title">`. Investigação encontrou que o Epic 7 (Story 7.8) já hardcoded 22.5px em 10 das 11 ocorrências via `CardTitle asChild className="text-[22.5px] font-bold"` (preservando o tamanho que já renderizava por default do navegador) -- aplicar 1.1rem agora encolheria a única ocorrência restante sem afetar as outras 10, o oposto do pedido de hierarquia mais forte. Sem headroom real para aumentar mais (22.5px já fica a 1.5px de `page-title`=24px). Token corrigido em DESIGN.md/EXPERIENCE.md para refletir o valor real (22.5px). AC substituído abaixo pela correção estrutural real que ainda tinha valor: unificar a última seção crua para o mesmo padrão `Card` do resto do produto.

**Acceptance Criteria:**

**Given** a seção "Cartões marcados como não sendo do casal" em `cartoes/page.tsx` (única ocorrência restante de `<h2 className="section-title">` cru)
**When** o heading ganha `text-[22.5px] font-bold` diretamente (mesmo tratamento tipográfico das outras 10 ocorrências), sem envolver a seção num `Card` -- os itens da lista (`CartaoRejeitadoItem`) já são Cards individuais, um `Card` externo produziria aninhamento visual indevido (achado real do review adversarial, 1ª rodada)
**Then** o heading fica visualmente consistente com o resto do produto, sem introduzir "card dentro de card"; nenhuma mudança de comportamento (lista de cartões rejeitados continua idêntica)

**Given** `/categorias`, `/parcelas`, `/cartoes` (já migradas para shadcn no Epic 7)
**When** os tokens da Story 8.1 (padding de `Card` 1.75rem, hover de `sidebar-nav`) são confirmados propagados (herdados automaticamente via componente compartilhado, não uma reimplementação)
**Then** a suíte de QA confirma zero regressão funcional; diff visual revisado manualmente

### Story 8.3: Telas complexas — Lançamentos e autenticação (última, maior risco)

As a pessoa do casal,
I want `/lancamentos` e o fluxo de autenticação (`/login` e telas relacionadas) recebendo a mesma hierarquia visual,
So that a tela de maior densidade visual e o fluxo de menor tolerância a regressão migrem por último, com o padrão já validado nas stories anteriores — mesmo raciocínio de sequenciamento por risco já usado no Epic 7.

**Acceptance Criteria:**

**Given** `/lancamentos` (maior densidade visual do produto: `category-icon`, `titular-badge`, `badge-repasse`, indicador de parcela, 2 `icon-button` por item, grid de 2 colunas)
**When** os tokens de padding/tipografia/hover das Stories 8.1/8.2 se propagam
**Then** nenhum item da lista rolante quebra layout ou perde legibilidade; a suíte de QA confirma zero regressão em claro e escuro

**Given** o fluxo de autenticação (`/login`, `/esqueci-senha`, `/redefinir-senha`)
**When** os mesmos tokens se propagam
**Then** nenhuma regressão funcional no fluxo de acesso (menor tolerância a quebra do produto inteiro)
**And** um dos dois usa `/lancamentos` com dado real antes de considerar o Epic 8 concluído

**Nota de implementação:** armadilhas técnicas a evitar (Winston): não reabrir sombra no `card` em modo escuro, não recriar colisão `--accent`, manter `{rounded.DEFAULT}` único, cuidado com o bug de `font-weight` (`@layer base` vs `@layer utilities`) já corrigido na Story 7.8 — mesmo risco se reabre em qualquer `<h2>` cru que só agora ganha `CardTitle`. `nav-icon` precisa de fallback `forced-colors`, mesmo cuidado já aplicado a `.card`/`.category-icon`. Plano técnico completo no `.memlog.md` do goal-engine, 2026-07-30.

## Epic 9: Redesign "Fintech Vibrante & Escuro" — Tema Único, Tipografia e Composição por Categoria

*(adicionado 2026-08-30, avaliação PM+tech-lead+UX sobre novo objetivo do usuário, após Epic 8 concluído — usuário achou o produto "zuado, feio, sem vida" e escolheu esta direção entre 3 esboçadas num canvas de design real; 3 ambiguidades reais identificadas pelos 3 papéis, resolvidas via `AskUserQuestion` antes deste plano — ver `.memlog.md` do goal-engine para o racional completo)*

O produto migra de "claro por padrão + escuro condicional a `prefers-color-scheme`" para **um único tema, sempre escuro**, para as duas pessoas do casal, independente da preferência de sistema operacional de cada uma. A paleta muda para tons quase-pretos com um accent roxo-violeta mais vívido, títulos e valores monetários de destaque ganham uma segunda família tipográfica geométrica (reversão explícita de uma regra de design system de longa data), e o dashboard ganha uma mini barra estática de composição de gasto por categoria — primeira exceção deliberada ao princípio histórico "recibo organizado, não app fintech com gráficos". Ver `DESIGN.md`/`EXPERIENCE.md` (rodada 15) para a especificação visual e comportamental completa. Trabalho de infraestrutura de apresentação + um elemento visual novo — nenhuma capacidade/dado/fluxo de produto muda.

**FRs covered:** nenhum — infraestrutura de apresentação.

### Story 9.1: Tokens, chrome compartilhado e dashboard — tema único e primeira fatia visível

As a pessoa do casal,
I want a paleta escura nova aplicada em todo o produto (tokens base), a sidebar de navegação com a nova superfície dedicada, e o dashboard (`/`) com números de destaque na nova tipografia e a mini barra de composição por categoria,
So that a fatia mais visível e de menor raio de impacto do redesign fique pronta primeiro, para eu aprovar visualmente antes de propagar para o resto do produto — mesmo padrão já usado no Epic 8 (Story 8.1).

**Acceptance Criteria:**

**Given** o mecanismo atual de tema (`:root` claro padrão + `@media (prefers-color-scheme: dark)`, sem toggle, dois mecanismos paralelos de dark hoje — custom properties do produto e classes `dark:` do Tailwind já usadas nos componentes shadcn vendorizados)
**When** migrado para tema único
**Then** `app/globals.css` ganha `@custom-variant dark (&:where(.dark, .dark *));` no topo, `app/layout.tsx` aplica a classe `dark` fixa (sempre-on) em `<html>`, e os valores hoje dentro do bloco `@media (prefers-color-scheme: dark)` são migrados para `:root` (recalibrados para a nova paleta) — o bloco `@media` é removido
**And** o produto renderiza sempre no tema escuro, para qualquer pessoa, independente da preferência de SO de cada uma

**Given** a nova paleta (`DESIGN.md` → Colors, rodada 15: background `#14141C`, surface de card `#1E1E2A`, surface de sidebar `#191924`, accent `#8B7CFA` — todos marcados `[ASSUMPTION]`/`[PROPOSTO]`, herdados de um esboço de baixa fidelidade)
**When** aplicada
**Then** cada par de cor (`border`, `danger`, `pending`, `muted-foreground`, `highlight`, as 6 cores de `category-icon`, e `accent-foreground` — que pode precisar inverter de preto para branco, achado convergente de Winston/Sally) é reverificado formalmente (WCAG 2.1, mesmo método já usado na rodada 9 desta run) contra os novos valores de fundo antes de qualquer um ir para produção — nenhum valor do esboço é portado 1:1 sem essa verificação
**And** a suíte automatizada `e2e/contrast/contrast.spec.ts` é atualizada para os novos valores na mesma fatia de implementação, não depois

**Given** a sidebar de navegação (`nav.tsx`)
**When** migrada
**Then** usa a nova superfície dedicada (`surface-sidebar-dark`, distinta da superfície de card), preservando todo o comportamento existente (item ativo, badge de pendência, off-canvas mobile, `aria-current`)

**Given** o dashboard (`/`, `page.tsx`) e a fonte geométrica nova (`DESIGN.md` → Typography, `{typography.font-family-heading}`, ex. Space Grotesk, via `next/font/google`)
**When** migrado
**Then** os valores monetários de destaque dos cards de resumo ("Gastos de {mês}", cards de parcelas comprometidas) usam a fonte nova, tamanho maior, e `font-variant-numeric: tabular-nums` (requisito obrigatório, não opcional)
**And** um novo elemento estático (`composicao-categoria`, ver `DESIGN.md` → Components) aparece no card de resumo: barra segmentada horizontal, um segmento por categoria com gasto na competência, largura proporcional ao total, cor de cada segmento pelo mesmo hash determinístico de `lib/categoria-cor.ts` já usado em `category-icon`, com legenda (ponto colorido + nome) abaixo — sem hover, clique ou drill-down (estático)
**And** o dado usado é o campo `categorias` já retornado por `obterResumoGastos` (agregado entre as duas pessoas), sem nenhuma query nova

**Given** a suíte de QA (Story 7.1)
**When** rodada após a mudança
**Then** confirma zero regressão estrutural/de acessibilidade; diff visual (screenshot, claro+escuro — agora só escuro) revisado manualmente antes de aceitar, dado que afeta chrome de toda tela do grupo `(app)` simultaneamente

**Nota de implementação:** esta story fecha com uma pausa deliberada para aprovação visual do usuário sobre o resultado real (mesmo padrão da Story 8.1) antes de prosseguir para as Stories 9.2/9.3 — não avançar automaticamente. Mapeamento exato da fonte geométrica (Space Grotesk vs. alternativa próxima, se a legibilidade dos dígitos reais do produto pedir ajuste) e escopo exato de `{typography.valor-destaque}` além do dashboard são decisão de implementação dentro da regra já registrada em `EXPERIENCE.md` (cards de resumo/total, nunca linha individual de lista densa).

### Story 9.2: Telas simples — propagação da paleta e tipografia

As a pessoa do casal,
I want as telas de menor densidade visual (autenticação, `/categorias`, `/cartoes`, `/parcelas`) recebendo a nova paleta e tipografia,
So that o restante do produto acompanhe a mudança de tema da Story 9.1 sem deixar essas telas com o tema antigo (claro) ou inconsistentes.

**Acceptance Criteria:**

**Given** o fluxo de autenticação (`/login`, `/esqueci-senha`, `/redefinir-senha`) e `/categorias`, `/cartoes`, `/parcelas` (já migradas para shadcn no Epic 7, já com padding/hover do Epic 8)
**When** os tokens da Story 9.1 se propagam
**Then** todas herdam a nova paleta automaticamente via componentes compartilhados (`Card`, `Button`, `Input`, `Alert`) — nenhuma reimplementação por tela
**And** títulos de página/seção usam a nova tipografia geométrica (`{typography.font-family-heading}`, já aplicada a `page-title`/`section-title` em `DESIGN.md`)

**Given** a suíte de QA
**When** rodada após a mudança
**Then** confirma zero regressão funcional; diff visual revisado manualmente para cada tela antes de aceitar

### Story 9.3: `/lancamentos` — maior densidade visual (última, maior risco)

As a pessoa do casal,
I want `/lancamentos` recebendo a mesma paleta e tipografia, com as 6 cores de `category-icon` recalibradas contra o novo fundo,
So that a tela de maior densidade visual do produto (onde qualquer erro de contraste composto mais provavelmente aparece) migre por último, com o padrão já validado nas Stories 9.1/9.2 — mesmo raciocínio de sequenciamento por risco já usado nos Epics 7 e 8.

**Acceptance Criteria:**

**Given** `/lancamentos` (maior densidade visual do produto: `category-icon` com as 6 cores de categoria, `titular-badge`, `badge-repasse`, indicador de parcela, formulário de divisão inline, grid de 2 colunas com rolagem própria)
**When** os tokens das Stories 9.1/9.2 se propagam
**Then** as 6 cores de `category-icon` são reverificadas formalmente (WCAG) contra o novo `accent-foreground` (que pode ter invertido de preto para branco na Story 9.1) — nenhuma herda o par antigo por inércia
**And** nenhum item da lista rolante quebra layout ou perde legibilidade

**Given** a suíte de QA completa (incluindo `contrast.spec.ts` atualizado na Story 9.1)
**When** rodada com dado real
**Then** confirma zero regressão; um dos dois usa `/lancamentos` com dado real antes de considerar o Epic 9 concluído

**Nota de implementação:** armadilhas técnicas a evitar (Winston): não portar nenhum valor de cor do esboço lo-fi sem reverificação formal; cuidado com a mesma classe de bug já corrigida 3 vezes nesta run (`@layer utilities` vencendo `@layer base`, opacidade quebrando contraste sobre o próprio fundo, ordem de batelamento de classes `dark:`) — verificar via `getComputedStyle` real, não só leitura de código. Plano técnico completo no `.memlog.md` do goal-engine, 2026-08-30.
