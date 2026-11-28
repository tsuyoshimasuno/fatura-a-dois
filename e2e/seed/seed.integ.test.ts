import postgres from 'postgres';
import { afterAll, describe, expect, it } from 'vitest';
import { competenciaAtual, semear } from './seed';

// Roda contra o projeto de teste (vitest.integration.config.ts carrega
// `.env.test.local` e confere o ref antes de qualquer teste).
const sql = postgres(process.env.DATABASE_URL!, { prepare: false, max: 1 });

afterAll(async () => {
  await sql.end();
});

// Linhas de dados do app, sem timestamps gerados no momento da execução.
async function fotografar() {
  return {
    perfil: await sql`select usuario_id, nome_exibicao, cor, tema from perfil order by usuario_id`,
    categoria: await sql`select id, nome, icone, icone_revisar, removido_em from categoria order by id`,
    cartao: await sql`select id, numero_mascarado, nome_titular, tipo_cartao, usuario_id, terceiro from cartao order by id`,
    compra: await sql`select id, cartao_id, estabelecimento_normalizado, valor_parcela_centavos, total_parcelas, competencia_inicial_ano, competencia_inicial_mes from compra_parcelada order by id`,
    lancamento: await sql`select id, competencia_ano, competencia_mes, data, estabelecimento, valor_centavos, cartao_id, categoria_id, compra_parcelada_id, parcela_numero, parcela_total, divisao_para_id, divisao_valor_centavos, dividido_por from lancamento order by id`,
  };
}

describe('seed do projeto de teste', () => {
  it('seed recusa rodar quando DATABASE_URL não é do projeto de teste', async () => {
    const original = process.env.DATABASE_URL;
    process.env.DATABASE_URL = 'postgresql://postgres.outroprojeto:senha@aws-0-us-east-2.pooler.supabase.com:6543/postgres';
    try {
      await expect(semear()).rejects.toThrow('DATABASE_URL não é do projeto de teste');
    } finally {
      process.env.DATABASE_URL = original;
    }
  });

  it('seed cria a competência atual com as contagens esperadas', async () => {
    const { ano, mes } = await semear();
    expect({ ano, mes }).toEqual(competenciaAtual());

    const perfis = await sql`select p.cor, p.nome_exibicao, u.email from perfil p join auth.users u on u.id = p.usuario_id order by p.cor`;
    expect(perfis.map((p) => ({ ...p }))).toEqual([
      { cor: 'azul', nome_exibicao: 'Tsuyoshi', email: 'tsuyoshi.teste@fatura-a-dois.test' },
      { cor: 'rosa', nome_exibicao: 'Milena', email: 'milena.teste@fatura-a-dois.test' },
    ]);

    const [cartoes] = await sql`select
      count(*)::int as total,
      count(*) filter (where usuario_id is null and not terceiro)::int as pendentes,
      count(*) filter (where terceiro)::int as rejeitados,
      count(*) filter (where usuario_id is not null)::int as atribuidos
      from cartao`;
    expect({ ...cartoes }).toEqual({ total: 4, pendentes: 1, rejeitados: 1, atribuidos: 2 });
    const [pendente] = await sql`select numero_mascarado from cartao where usuario_id is null and not terceiro`;
    expect(pendente.numero_mascarado.endsWith('4821')).toBe(true);
    const [rejeitado] = await sql`select numero_mascarado from cartao where terceiro`;
    expect(rejeitado.numero_mascarado.endsWith('0042')).toBe(true);

    const [lanc] = await sql`select
      count(*)::int as total,
      count(*) filter (where l.divisao_para_id is not null)::int as divididos,
      count(*) filter (where l.valor_centavos < 0)::int as estornos,
      count(*) filter (where c.usuario_id is null)::int as sem_dono,
      count(*) filter (where p.cor = 'azul')::int as do_azul,
      count(*) filter (where p.cor = 'rosa')::int as do_rosa
      from lancamento l join cartao c on c.id = l.cartao_id left join perfil p on p.usuario_id = c.usuario_id
      where l.competencia_ano = ${ano} and l.competencia_mes = ${mes}`;
    expect({ ...lanc }).toEqual({ total: 10, divididos: 1, estornos: 1, sem_dono: 3, do_azul: 4, do_rosa: 3 });

    const parcelas = await sql`select l.parcela_numero, l.parcela_total, cp.total_parcelas, p.cor
      from lancamento l join compra_parcelada cp on cp.id = l.compra_parcelada_id
      join cartao c on c.id = l.cartao_id join perfil p on p.usuario_id = c.usuario_id`;
    expect(parcelas.map((p) => ({ ...p }))).toEqual([
      { parcela_numero: 3, parcela_total: 10, total_parcelas: 10, cor: 'rosa' },
    ]);

    const [cats] = await sql`select
      count(*)::int as total,
      count(*) filter (where icone is null)::int as sem_icone,
      count(*) filter (where icone_revisar)::int as revisar,
      (select count(*)::int from (select icone from categoria where icone is not null group by icone having count(*) > 1) d) as icones_repetidos
      from categoria`;
    // Desde a 0014 o seed grava o estado antigo já migrado: sem nulos, sem
    // repetidos, chaves novas, e o ícone livre marcado para revisão.
    expect({ ...cats }).toEqual({ total: 7, sem_icone: 0, revisar: 1, icones_repetidos: 0 });
    const icones = await sql`select nome, icone, icone_revisar from categoria order by id`;
    expect(icones.map((c) => ({ ...c }))).toEqual([
      { nome: 'Mercado', icone: 'carrinho', icone_revisar: false },
      { nome: 'Transporte', icone: 'carro', icone_revisar: false },
      { nome: 'Casa', icone: 'casa', icone_revisar: false },
      { nome: 'Restaurantes', icone: 'talheres', icone_revisar: false },
      { nome: 'Supermercado', icone: 'cafe', icone_revisar: true },
      { nome: 'Farmácia', icone: 'coracao', icone_revisar: false },
      { nome: 'Assinaturas', icone: 'raio', icone_revisar: false },
    ]);
  });

  it('seed rodado duas vezes produz as mesmas linhas (idempotente)', async () => {
    await semear();
    const primeira = await fotografar();
    await semear();
    const segunda = await fotografar();
    expect(segunda).toEqual(primeira);
    expect(segunda.lancamento).toHaveLength(10);
  });
});
