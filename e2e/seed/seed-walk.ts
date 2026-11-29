import { sql } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import * as schema from '@/db/schema';
import { assertProjetoTeste, carregarAmbienteTeste } from './ambiente-teste';
import { CONTA_MILENA, CONTA_TSUYOSHI, garantirContasTeste } from './contas-teste';
import { competenciaAtual } from './seed';

const { cartao, categoria, compraParcelada, lancamento, perfil } = schema;

// Dados do walk do Meio a Meio (step 9 do TLC) no projeto Supabase de TESTE.
// Monta a competência atual parecida com as capturas de
// `.specs/features/meio-a-meio/captures/`: 142 lançamentos, três cartões
// atribuídos (1102 e 7730 do Tsuyoshi, 5519 da Milena), o cartão pendente
// 4821 com 4 lançamentos sem dono somando R$ 318,90, o 0042 marcado como
// "não é do casal", oito categorias com ícone próprio e cinco compras
// parceladas em andamento (Fast Shop, Clínica Sorriso dividida, Magazine
// Luiza, Zara, Decathlon), que projetam R$ 1.240,00 para o mês seguinte.
//
// Apaga todos os dados do app, como o seed dos testes. Depois de usar, rode
// `npx tsx e2e/seed/seed.ts` antes da suíte e2e, que espera o seed dela.
//
// Uso: npx tsx e2e/seed/seed-walk.ts

const CATEGORIAS = [
  { nome: 'Mercado', icone: 'carrinho' },
  { nome: 'Casa', icone: 'casa' },
  { nome: 'Transporte', icone: 'carro' },
  { nome: 'Restaurantes', icone: 'talheres' },
  { nome: 'Saúde', icone: 'coracao' },
  { nome: 'Lazer', icone: 'play' },
  { nome: 'Roupas', icone: 'camiseta' },
  { nome: 'Esporte', icone: 'haltere' },
] as const;
type NomeCategoria = (typeof CATEGORIAS)[number]['nome'];

const ESTABELECIMENTOS: Record<NomeCategoria, string[]> = {
  Mercado: ['Carrefour', 'Pão de Açúcar', 'Hortifruti', 'Dia Supermercado', 'Oba Hortifruti', 'Assaí Atacadista', 'St Marche', 'Sacolão São Jorge'],
  Casa: ['Leroy Merlin', 'Tok&Stok', 'Camicado', 'Etna', 'Cobasi Casa', 'Havan'],
  Transporte: ['Uber', '99', 'Sem Parar', 'Estapar', 'Ipiranga'],
  Restaurantes: ['iFood', 'Outback', 'Madero', 'Coco Bambu', 'Rappi', 'Bar do Juarez', 'Starbucks', 'Spoleto', 'Habibs'],
  Saúde: ['Laboratório Fleury', 'Drogaria São Paulo'],
  Lazer: ['Cinemark', 'Spotify', 'Ingresso.com', 'Steam', 'Disney Plus', 'Teatro Renault'],
  Roupas: ['Renner'],
  Esporte: ['Centauro', 'Smart Fit', 'Nike Store'],
};

// Divide `totalCentavos` em `n` partes positivas, variadas e determinísticas.
function partes(totalCentavos: number, n: number, semente: number): number[] {
  const pesos = Array.from({ length: n }, (_, i) => 6 + ((i * 7 + semente * 3) % 11));
  const soma = pesos.reduce((a, b) => a + b, 0);
  const valores = pesos.map((p) => Math.floor((totalCentavos * p) / soma));
  valores[n - 1] += totalCentavos - valores.reduce((a, b) => a + b, 0);
  return valores;
}

export async function semearWalk(): Promise<{ ano: number; mes: number }> {
  assertProjetoTeste();
  const contas = await garantirContasTeste();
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

      const cat = {} as Record<NomeCategoria, number>;
      for (const c of CATEGORIAS) {
        const [linha] = await tx.insert(categoria).values(c).returning({ id: categoria.id });
        cat[c.nome] = linha.id;
      }

      const [t1102, t7730, m5519, p4821] = await tx
        .insert(cartao)
        .values([
          { numeroMascarado: 'XXXX.XXXX.XXXX.1102', nomeTitular: 'TSUYOSHI TESTE', tipoCartao: 'Mastercard Black', usuarioId: tsuyoshi },
          { numeroMascarado: 'XXXX.XXXX.XXXX.7730', nomeTitular: 'TSUYOSHI TESTE', tipoCartao: 'Mastercard Virtual', usuarioId: tsuyoshi },
          { numeroMascarado: 'XXXX.XXXX.XXXX.5519', nomeTitular: 'MILENA TESTE', tipoCartao: 'Mastercard Black', usuarioId: milena },
          { numeroMascarado: 'XXXX.XXXX.XXXX.4821', nomeTitular: 'TSUYOSHI TESTE', tipoCartao: 'Mastercard Adicional' },
          { numeroMascarado: 'XXXX.XXXX.XXXX.0042', nomeTitular: 'FULANO TERCEIRO', tipoCartao: 'Visa', terceiro: true },
        ])
        .returning({ id: cartao.id });

      // Cinco compras parceladas: a parcela da competência atual é a mais recente.
      const compras = [
        { nome: 'Fast Shop', cartaoId: t1102.id, valor: 38900, n: 5, total: 12, categoria: 'Casa', d: 5 },
        { nome: 'Clínica Sorriso', cartaoId: m5519.id, valor: 36000, n: 6, total: 8, categoria: 'Saúde', d: 10, divisao: { para: tsuyoshi, valor: 18000, por: milena } },
        { nome: 'Magazine Luiza', cartaoId: m5519.id, valor: 24990, n: 3, total: 10, categoria: 'Casa', d: 24 },
        { nome: 'Zara', cartaoId: m5519.id, valor: 13110, n: 1, total: 4, categoria: 'Roupas', d: 15 },
        { nome: 'Decathlon', cartaoId: t7730.id, valor: 11000, n: 2, total: 3, categoria: 'Esporte', d: 8 },
      ] as const;
      const compraId: Record<string, number> = {};
      for (const c of compras) {
        const inicio = mes - (c.n - 1);
        const [linha] = await tx
          .insert(compraParcelada)
          .values({
            cartaoId: c.cartaoId,
            estabelecimentoNormalizado: c.nome.toLowerCase(),
            valorParcelaCentavos: c.valor,
            totalParcelas: c.total,
            competenciaInicialAno: inicio >= 1 ? ano : ano - 1,
            competenciaInicialMes: inicio >= 1 ? inicio : inicio + 12,
          })
          .returning({ id: compraParcelada.id });
        compraId[c.nome] = linha.id;
      }

      const base = { competenciaAno: ano, competenciaMes: mes };
      type Novo = typeof lancamento.$inferInsert;
      const parcela = (nome: (typeof compras)[number]['nome']): Novo => {
        const c = compras.find((x) => x.nome === nome)!;
        return {
          ...base,
          data: dia(c.d),
          estabelecimento: c.nome,
          valorCentavos: c.valor,
          cartaoId: c.cartaoId,
          categoriaId: cat[c.categoria],
          compraParceladaId: compraId[c.nome],
          parcelaNumero: c.n,
          parcelaTotal: c.total,
          ...('divisao' in c
            ? { divisaoParaId: c.divisao.para, divisaoValorCentavos: c.divisao.valor, divididoPor: c.divisao.por, divididoEm: new Date() }
            : {}),
        };
      };

      // O topo da lista (dias 28, 27 e 24), na ordem das capturas.
      const destaque: Novo[] = [
        { ...base, data: dia(28), estabelecimento: 'Pão de Açúcar', valorCentavos: 31245, cartaoId: t1102.id, categoriaId: cat.Mercado },
        {
          ...base, data: dia(28), estabelecimento: 'Netflix', valorCentavos: 5590, cartaoId: t1102.id, categoriaId: cat.Lazer,
          divisaoParaId: milena, divisaoValorCentavos: 2795, divididoPor: tsuyoshi, divididoEm: new Date(),
        },
        { ...base, data: dia(27), estabelecimento: 'PAG*JOSEFA LTDA', valorCentavos: 14200, cartaoId: p4821.id, categoriaId: null },
        { ...base, data: dia(27), estabelecimento: 'Uber', valorCentavos: 3890, cartaoId: m5519.id, categoriaId: cat.Transporte },
        parcela('Magazine Luiza'),
        { ...base, data: dia(24), estabelecimento: 'Drogasil', valorCentavos: 8970, cartaoId: t7730.id, categoriaId: cat['Saúde'] },
        // Demais sem dono do cartão 4821: com o PAG*JOSEFA, 4 somando R$ 318,90.
        { ...base, data: dia(22), estabelecimento: 'iFood', valorCentavos: 6490, cartaoId: p4821.id, categoriaId: cat.Restaurantes },
        { ...base, data: dia(18), estabelecimento: 'Posto Shell', valorCentavos: 8000, cartaoId: p4821.id, categoriaId: cat.Transporte },
        { ...base, data: dia(14), estabelecimento: 'Padaria Real', valorCentavos: 3200, cartaoId: p4821.id, categoriaId: cat.Mercado },
        parcela('Fast Shop'),
        parcela('Clínica Sorriso'),
        parcela('Zara'),
        parcela('Decathlon'),
      ];

      // O resto do mês, dias 1 a 23: [cartão, categoria, quantidade, soma em centavos].
      // Com as divisões, o Tsuyoshi fecha em R$ 3.912,10 e a Milena em R$ 2.930,20.
      const resto: [number, NomeCategoria, number, number][] = [
        [t1102.id, 'Mercado', 22, 80795],
        [m5519.id, 'Mercado', 14, 33000],
        [t1102.id, 'Casa', 11, 37130],
        [m5519.id, 'Casa', 8, 24990],
        [t7730.id, 'Transporte', 9, 50000],
        [m5519.id, 'Transporte', 6, 87130],
        [t1102.id, 'Restaurantes', 26, 84000],
        [m5519.id, 'Restaurantes', 14, 21410],
        [t7730.id, 'Saúde', 2, 4000],
        [t7730.id, 'Lazer', 5, 15435],
        [m5519.id, 'Lazer', 8, 61705],
        [m5519.id, 'Roupas', 1, 2000],
        [t7730.id, 'Esporte', 3, 8940],
      ];
      const demais: Novo[] = [];
      let k = 0;
      for (const [cartaoId, nome, n, soma] of resto) {
        const valores = partes(soma, n, k);
        const lojas = ESTABELECIMENTOS[nome];
        valores.forEach((valorCentavos, i) => {
          k++;
          demais.push({
            ...base,
            data: dia(1 + ((k * 5) % 23)),
            estabelecimento: lojas[(i + k) % lojas.length],
            valorCentavos,
            cartaoId,
            categoriaId: cat[nome],
          });
        });
      }

      await tx.insert(lancamento).values([...destaque, ...demais]);
    });
  } finally {
    await cliente.end();
  }

  return { ano, mes };
}

if (process.argv[1]?.endsWith('seed-walk.ts')) {
  carregarAmbienteTeste();
  semearWalk()
    .then(({ ano, mes }) => console.log(`Seed do walk aplicado na competência ${mes}/${ano}.`))
    .catch((erro) => {
      console.error('Falha no seed do walk:', erro);
      process.exitCode = 1;
    });
}
