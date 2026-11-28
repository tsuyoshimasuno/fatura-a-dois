import { sql } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import * as schema from '@/db/schema';
import { planejarMigracaoIcones } from '@/lib/meio-a-meio/icones';
import { assertProjetoTeste, carregarAmbienteTeste } from './ambiente-teste';
import { CONTA_MILENA, CONTA_TSUYOSHI, garantirContasTeste } from './contas-teste';

const { cartao, categoria, compraParcelada, lancamento, perfil } = schema;

// Seed determinístico do projeto Supabase de TESTE. Apaga todos os dados do
// app (o banco de teste só tem dados do seed) e recria a competência atual.
//
// As categorias nascem do estado antigo (`CATEGORIAS_LEGADAS`: chaves
// antigas, uma sem ícone, duas com o mesmo). Desde a 0014 o banco não aceita
// ícone nulo nem repetido, então o seed grava o resultado da migração de
// ícones sobre esse estado. O teste da migração
// (scripts/migrar-icones-categorias.integ.test.ts) recria o estado antigo
// numa transação desfeita no fim.
//
// Uso: npx tsx e2e/seed/seed.ts

// Em ordem de criação: a ordem decide qual duplicado a migração mantém.
export const CATEGORIAS_LEGADAS: { nome: string; icone: string | null; iconeRevisar: boolean }[] = [
  { nome: 'Mercado', icone: 'mercado', iconeRevisar: false },
  { nome: 'Transporte', icone: 'transporte', iconeRevisar: false },
  { nome: 'Casa', icone: 'moradia', iconeRevisar: false },
  { nome: 'Restaurantes', icone: null, iconeRevisar: false },
  { nome: 'Supermercado', icone: 'mercado', iconeRevisar: false },
  { nome: 'Farmácia', icone: 'saude', iconeRevisar: false },
  { nome: 'Assinaturas', icone: 'contas', iconeRevisar: true },
];

export function competenciaAtual(agora = new Date()): { ano: number; mes: number } {
  return { ano: agora.getFullYear(), mes: agora.getMonth() + 1 };
}

// `realinharSenha: false` mantém as sessões abertas (uso dentro dos testes e2e).
export async function semear({ realinharSenha = true } = {}): Promise<{ ano: number; mes: number }> {
  // Antes de qualquer conexão: nunca escrever fora do projeto de teste.
  assertProjetoTeste();
  const contas = await garantirContasTeste({ realinharSenha });
  const tsuyoshi = contas.get(CONTA_TSUYOSHI)!;
  const milena = contas.get(CONTA_MILENA)!;
  const { ano, mes } = competenciaAtual();
  const dia = (d: number) => `${ano}-${String(mes).padStart(2, '0')}-${String(d).padStart(2, '0')}`;

  const cliente = postgres(process.env.DATABASE_URL!, { prepare: false, max: 1 });
  const db = drizzle(cliente, { schema });

  try {
    await db.transaction(async (tx) => {
      await tx.execute(
        sql`TRUNCATE lancamento, compra_parcelada, regra_categorizacao, cartao, categoria, perfil RESTART IDENTITY CASCADE`,
      );

      await tx.insert(perfil).values([
        { usuarioId: tsuyoshi, nomeExibicao: 'Tsuyoshi', cor: 'azul' },
        { usuarioId: milena, nomeExibicao: 'Milena', cor: 'rosa' },
      ]);

      // RESTART IDENTITY: os ids serão 1..7 na ordem de CATEGORIAS_LEGADAS.
      const plano = planejarMigracaoIcones(
        CATEGORIAS_LEGADAS.map((c, i) => ({ ...c, id: i + 1, createdAt: new Date(0) })),
      );
      const cat: Record<string, number> = {};
      for (const [i, c] of CATEGORIAS_LEGADAS.entries()) {
        const { icone, revisar } = plano.find((p) => p.id === i + 1)!;
        const [linha] = await tx
          .insert(categoria)
          .values({ nome: c.nome, icone, iconeRevisar: revisar })
          .returning({ id: categoria.id });
        cat[c.nome] = linha.id;
      }

      const [cTsuyoshi, cMilena, cPendente] = await tx
        .insert(cartao)
        .values([
          { numeroMascarado: 'XXXX.XXXX.XXXX.1111', nomeTitular: 'TSUYOSHI TESTE', tipoCartao: 'Mastercard Black', usuarioId: tsuyoshi },
          { numeroMascarado: 'XXXX.XXXX.XXXX.2222', nomeTitular: 'MILENA TESTE', tipoCartao: 'Mastercard Black', usuarioId: milena },
          { numeroMascarado: 'XXXX.XXXX.XXXX.4821', nomeTitular: 'TSUYOSHI TESTE', tipoCartao: 'Mastercard Adicional' },
          { numeroMascarado: 'XXXX.XXXX.XXXX.0042', nomeTitular: 'FULANO TERCEIRO', tipoCartao: 'Visa', terceiro: true },
        ])
        .returning({ id: cartao.id });

      const [compra] = await tx
        .insert(compraParcelada)
        .values({
          cartaoId: cMilena.id,
          estabelecimentoNormalizado: 'magazine luiza',
          valorParcelaCentavos: 15000,
          totalParcelas: 10,
          competenciaInicialAno: ano,
          competenciaInicialMes: mes,
        })
        .returning({ id: compraParcelada.id });

      const base = { competenciaAno: ano, competenciaMes: mes };
      await tx.insert(lancamento).values([
        // Tsuyoshi
        { ...base, data: dia(3), estabelecimento: 'Pão de Açúcar', valorCentavos: 18990, cartaoId: cTsuyoshi.id, categoriaId: cat.Mercado },
        { ...base, data: dia(4), estabelecimento: 'Uber', valorCentavos: 3450, cartaoId: cTsuyoshi.id, categoriaId: cat.Transporte },
        {
          ...base, data: dia(6), estabelecimento: 'Restaurante Sabor', valorCentavos: 12000, cartaoId: cTsuyoshi.id, categoriaId: cat.Restaurantes,
          divisaoParaId: milena, divisaoValorCentavos: 6000, divididoPor: tsuyoshi, divididoEm: new Date(),
        },
        { ...base, data: dia(8), estabelecimento: 'Estorno Uber', valorCentavos: -3450, cartaoId: cTsuyoshi.id, categoriaId: cat.Transporte },
        // Milena
        { ...base, data: dia(5), estabelecimento: 'Drogasil', valorCentavos: 4590, cartaoId: cMilena.id, categoriaId: cat['Farmácia'] },
        { ...base, data: dia(7), estabelecimento: 'Carrefour', valorCentavos: 23410, cartaoId: cMilena.id, categoriaId: cat.Supermercado },
        {
          ...base, data: dia(9), estabelecimento: 'Magazine Luiza', valorCentavos: 15000, cartaoId: cMilena.id, categoriaId: cat.Casa,
          compraParceladaId: compra.id, parcelaNumero: 3, parcelaTotal: 10,
        },
        // Cartão pendente (sem dono)
        { ...base, data: dia(10), estabelecimento: 'Posto Shell', valorCentavos: 20000, cartaoId: cPendente.id, categoriaId: cat.Transporte },
        { ...base, data: dia(11), estabelecimento: 'iFood', valorCentavos: 5590, cartaoId: cPendente.id, categoriaId: cat.Restaurantes },
        { ...base, data: dia(12), estabelecimento: 'Netflix', valorCentavos: 5590, cartaoId: cPendente.id, categoriaId: null },
      ]);
    });
  } finally {
    await cliente.end();
  }

  return { ano, mes };
}

// Uso direto (npx tsx e2e/seed/seed.ts). Importado por testes, não roda.
if (process.argv[1]?.endsWith('seed.ts')) {
  carregarAmbienteTeste();
  semear()
    .then(({ ano, mes }) => console.log(`Seed aplicado na competência ${mes}/${ano}.`))
    .catch((erro) => {
      console.error('Falha no seed:', erro);
      process.exitCode = 1;
    });
}
