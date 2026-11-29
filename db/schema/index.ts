import { sql } from 'drizzle-orm';
import {
  boolean,
  check,
  date,
  index,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';
import { authUsers } from './auth-ref';

export const cartao = pgTable('cartao', {
  id: serial('id').primaryKey(),
  numeroMascarado: text('numero_mascarado').notNull().unique(),
  nomeTitular: text('nome_titular').notNull(),
  tipoCartao: text('tipo_cartao').notNull(),
  usuarioId: uuid('usuario_id').references(() => authUsers.id),
  terceiro: boolean('terceiro').notNull().default(false),
  createdAt: timestamp('created_at').notNull().defaultNow(),
});

// Compartilhada pelas duas contas (AD-8) -- nunca ganha coluna de escopo por
// usuário. Exclusão é sempre lógica (removidoEm): um lançamento que aponta
// para uma categoria removida continua com FK íntegra, distinguindo
// "categoria removida" de "nunca categorizado" (categoriaId is null).
export const categoria = pgTable(
  'categoria',
  {
    id: serial('id').primaryKey(),
    nome: text('nome').notNull(),
    // Ícone obrigatório e único entre as categorias ativas (CAT-15, AD-003):
    // uma das 24 chaves de `lib/meio-a-meio/icones.ts`, validada em código,
    // nunca um `pgEnum`. NOT NULL desde a 0014, depois do backfill
    // `scripts/migrar-icones-categorias.ts`.
    icone: text('icone').notNull(),
    // Marcada quando a migração de ícones deu à categoria um ícone livre por
    // falta de sugestão (CAT-17). Volta a false quando alguém salva um ícone.
    iconeRevisar: boolean('icone_revisar').notNull().default(false),
    removidoEm: timestamp('removido_em'),
    createdAt: timestamp('created_at').notNull().defaultNow(),
  },
  (table) => [
    // Índice único parcial: só categorias ativas precisam de nome único,
    // permitindo recriar uma categoria com o mesmo nome de uma já removida.
    uniqueIndex('categoria_nome_ativa_idx').on(table.nome).where(sql`removido_em is null`),
    // Um ícone por categoria ativa (CAT-14): o banco barra a corrida entre
    // dois usuários salvando o mesmo ícone. Remover a categoria libera o ícone.
    uniqueIndex('categoria_icone_ativa_idx').on(table.icone).where(sql`removido_em is null`),
  ],
);

// Perfil de cada conta do casal (PES-06, PES-01, TEMA-03): nome de exibição,
// a cor da pessoa (uma conta por cor) e o tema salvo. Nome e tema nulos caem
// no fallback (primeiroNome do e-mail; tema do aparelho).
export const perfil = pgTable(
  'perfil',
  {
    usuarioId: uuid('usuario_id')
      .primaryKey()
      .references(() => authUsers.id, { onDelete: 'cascade' }),
    nomeExibicao: text('nome_exibicao'),
    cor: text('cor').notNull().unique(),
    tema: text('tema'),
  },
  (table) => [
    check('perfil_cor_valida', sql`${table.cor} IN ('azul', 'rosa')`),
    check('perfil_tema_valido', sql`${table.tema} IS NULL OR ${table.tema} IN ('claro', 'escuro')`),
  ],
);

// Regra memorizada de categorização por padrão de estabelecimento (AD-3,
// Story 3.3) -- compartilhada pelas duas contas, assim como `categoria`.
// Uma linha por `padraoEstabelecimento` (upsert em `corrigir-categoria.ts`
// garante isso); `resolverCategoriaSugerida` consulta via `similarity()`
// (pg_trgm) contra o estabelecimento normalizado de um lançamento novo.
export const regraCategorizacao = pgTable('regra_categorizacao', {
  id: serial('id').primaryKey(),
  padraoEstabelecimento: text('padrao_estabelecimento').notNull().unique(),
  categoriaId: integer('categoria_id')
    .notNull()
    .references(() => categoria.id),
  atualizadoEm: timestamp('atualizado_em').notNull().defaultNow(),
});

// Identidade de uma compra parcelada (AD-4) -- uma linha por compra
// original, materializada quando a primeira parcela conhecida (upload,
// Epic 2) é processada. A chave de identidade é o índice único
// composto abaixo: cartão + estabelecimento normalizado (AD-9) + valor de
// cada parcela + total de parcelas -- nunca `data` nem `parcelaNumero`, que
// variam entre parcelas da mesma compra. `server/parcelas` é o único módulo
// que escreve aqui (AD-7); `server/ingestao` sempre chama uma função de
// serviço exposta por `server/parcelas`, nunca insere/seleciona aqui direto.
export const compraParcelada = pgTable(
  'compra_parcelada',
  {
    id: serial('id').primaryKey(),
    cartaoId: integer('cartao_id')
      .notNull()
      .references(() => cartao.id),
    estabelecimentoNormalizado: text('estabelecimento_normalizado').notNull(),
    valorParcelaCentavos: integer('valor_parcela_centavos').notNull(),
    totalParcelas: integer('total_parcelas').notNull(),
    // Apenas âncora/exibição: competência do lançamento que disparou a
    // criação desta compra. A projeção de parcelas futuras (Story 5.2) não
    // depende deste valor para calcular meses futuros -- usa a competência e
    // o número da parcela do lançamento real mais recente conhecido.
    competenciaInicialAno: integer('competencia_inicial_ano').notNull(),
    competenciaInicialMes: integer('competencia_inicial_mes').notNull(),
    createdAt: timestamp('created_at').notNull().defaultNow(),
  },
  (table) => [
    // Busca da compra pela data (spec parcelas-duplicadas). Não é única: a
    // mesma loja, valor e total podem ter duas compras reais em datas
    // diferentes (PARC-02).
    index('compra_parcelada_busca_idx').on(table.cartaoId, table.valorParcelaCentavos, table.totalParcelas),
  ],
);

export const lancamento = pgTable(
  'lancamento',
  {
    id: serial('id').primaryKey(),
    competenciaAno: integer('competencia_ano').notNull(),
    competenciaMes: integer('competencia_mes').notNull(),
    data: date('data').notNull(),
    estabelecimento: text('estabelecimento').notNull(),
    valorCentavos: integer('valor_centavos').notNull(),
    cartaoId: integer('cartao_id')
      .notNull()
      .references(() => cartao.id),
    categoriaId: integer('categoria_id').references(() => categoria.id),
    compraParceladaId: integer('compra_parcelada_id').references(() => compraParcelada.id),
    parcelaNumero: integer('parcela_numero'),
    parcelaTotal: integer('parcela_total'),
    // Divisão parcial de lançamento (Epic 6, Story 6.2) -- generaliza o
    // repasse binário da Story 6.1 (`responsavelId`/`repassadoPor`/
    // `repassadoEm`, removidos desta tabela depois que o backfill de dado em
    // produção confirmou 100% dos repasses existentes migrados sem perda):
    // `divisaoParaId` é a conta que recebe parte (ou o total) do valor,
    // `divisaoValorCentavos` é o valor atribuído a ela
    // (sempre 0 < valor <= `valorCentavos`, nunca 0/negativo/excedente,
    // validado no server). O restante (`valorCentavos - divisaoValorCentavos`)
    // continua contando para `cartao.usuarioId` (o comprador). `null` nos
    // dois preserva o comportamento histórico (100% do titular do cartão).
    // Repasse total (Story 6.1) é o caso degenerado `divisaoValorCentavos ===
    // valorCentavos`, nunca um caminho de código separado. A exibição de
    // titular ("quem gastou") nunca lê estas colunas, sempre
    // `cartao.usuarioId`. `divididoPor`/`divididoEm` registram só a última
    // ação (dividir, editar valor ou remover), não um histórico completo.
    divisaoParaId: uuid('divisao_para_id').references(() => authUsers.id, { onDelete: 'set null' }),
    divisaoValorCentavos: integer('divisao_valor_centavos'),
    divididoPor: uuid('dividido_por').references(() => authUsers.id, { onDelete: 'set null' }),
    divididoEm: timestamp('dividido_em'),
    createdAt: timestamp('created_at').notNull().defaultNow(),
  },
  (table) => [
    index('lancamento_cartao_id_idx').on(table.cartaoId),
    // Epic 4 (visão por competência) e Epic 5 (parcelas) sempre filtram por
    // competência -- índice composto cobre ambos os padrões de consulta.
    index('lancamento_competencia_idx').on(table.competenciaAno, table.competenciaMes),
    // Defesa em profundidade (Story 6.2, achado real do review adversarial):
    // todo caminho de escrita já valida `0 < divisaoValorCentavos <=
    // valorCentavos` em aplicação, mas uma constraint no banco garante que
    // nenhum bug futuro (aqui ou em qualquer código que venha a escrever
    // nesta tabela) consiga persistir um valor dividido inválido.
    check(
      'lancamento_divisao_valor_valido',
      sql`${table.divisaoValorCentavos} IS NULL OR (${table.divisaoValorCentavos} > 0 AND ${table.divisaoValorCentavos} <= ${table.valorCentavos})`
    ),
    // Defesa em profundidade adicional (review pass 2): `divisaoParaId` e
    // `divisaoValorCentavos` sempre andam juntos -- os dois nulos (sem
    // divisão) ou os dois preenchidos, nunca um sem o outro. Todo código de
    // leitura (`resumo-gastos.ts`, `comprometimento-limite.ts`) já trata o
    // par desalinhado como "sem divisão" por defesa em profundidade; esta
    // constraint garante que esse estado nunca chega a existir de verdade.
    check(
      'lancamento_divisao_par_valido',
      sql`(${table.divisaoParaId} IS NULL AND ${table.divisaoValorCentavos} IS NULL) OR (${table.divisaoParaId} IS NOT NULL AND ${table.divisaoValorCentavos} IS NOT NULL)`
    ),
  ],
);
