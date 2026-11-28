import postgres from 'postgres';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { semear } from '@/e2e/seed/seed';
import { ICONES } from '@/lib/meio-a-meio/icones';
import { criarCategoria, editarCategoria } from './gerenciar-categorias';

const sql = postgres(process.env.DATABASE_URL!, { prepare: false, max: 1 });
// Segunda conexão: segura a transação "do outro usuário" no teste de corrida.
const outro = postgres(process.env.DATABASE_URL!, { prepare: false, max: 1 });

const LIMITE = 'Limite de 24 categorias atingido. Remova uma categoria para liberar um ícone.';
const CORRIDA = 'Esse ícone acabou de ser usado por outra categoria. Escolha outro.';

beforeEach(async () => {
  await semear();
});

afterAll(async () => {
  await sql.end();
  await outro.end();
});

async function ativas() {
  const linhas = await sql`select nome, icone, icone_revisar from categoria where removido_em is null order by id`;
  return linhas.map((l) => ({ ...l }));
}

async function idDe(nome: string): Promise<number> {
  const [linha] = await sql`select id from categoria where nome = ${nome}`;
  return linha.id;
}

// Completa as categorias ativas até 24 com os ícones ainda livres.
async function lotarCategorias() {
  const usados = new Set((await ativas()).map((c) => c.icone));
  const livres = ICONES.map((i) => i.chave).filter((c) => !usados.has(c));
  for (const [i, icone] of livres.entries()) {
    await sql`insert into categoria (nome, icone) values (${`Extra ${i}`}, ${icone})`;
  }
}

describe('criarCategoria / editarCategoria', () => {
  it('CAT-13 com 24 categorias ativas, a 25ª é recusada com a mensagem do limite', async () => {
    await lotarCategorias();
    const antes = await ativas();
    expect(antes).toHaveLength(24);

    expect(await criarCategoria('Pet', 'pata')).toEqual({ ok: false, message: LIMITE });
    expect(await ativas()).toEqual(antes);
  });

  it('CAT-13 remover uma das 24 libera a criação de outra', async () => {
    await lotarCategorias();
    const [extra] = await sql`select id, icone from categoria where nome = 'Extra 0'`;
    await sql`update categoria set removido_em = now() where id = ${extra.id}`;

    const resultado = await criarCategoria('Nova', extra.icone);
    expect(resultado.ok).toBe(true);
    expect(await ativas()).toHaveLength(24);
  });

  it('CAT-14 dois usuários salvando o mesmo ícone ao mesmo tempo: só o primeiro salva, o segundo recebe a mensagem', async () => {
    let liberar!: () => void;
    const segurando = new Promise<void>((resolve) => (liberar = resolve));
    let inserido!: () => void;
    const primeiroInseriu = new Promise<void>((resolve) => (inserido = resolve));

    // O "primeiro usuário" insere Pet com a pata e ainda não confirmou.
    const primeiro = outro.begin(async (tx) => {
      await tx`insert into categoria (nome, icone) values ('Pet', 'pata')`;
      inserido();
      await segurando;
    });
    await primeiroInseriu;

    // O segundo não vê a linha ainda: passa da checagem e trava no índice único.
    const segundo = criarCategoria('Bichos', 'pata');
    for (let i = 0; i < 100; i++) {
      const [{ n }] = await sql`select count(*)::int as n from pg_stat_activity where wait_event_type = 'Lock' and query ilike '%insert into "categoria"%'`;
      if (n > 0) break;
      await new Promise((r) => setTimeout(r, 100));
    }
    liberar();
    await primeiro;

    expect(await segundo).toEqual({ ok: false, message: CORRIDA });
    const comPata = await sql`select nome from categoria where icone = 'pata' and removido_em is null`;
    expect(comPata.map((c) => c.nome)).toEqual(['Pet']);
  });

  it('CAT-14 editar para um ícone tomado na corrida também devolve a mensagem', async () => {
    let liberar!: () => void;
    const segurando = new Promise<void>((resolve) => (liberar = resolve));
    let inserido!: () => void;
    const primeiroInseriu = new Promise<void>((resolve) => (inserido = resolve));

    const primeiro = outro.begin(async (tx) => {
      await tx`insert into categoria (nome, icone) values ('Pet', 'pata')`;
      inserido();
      await segurando;
    });
    await primeiroInseriu;

    const casa = await idDe('Casa');
    const segundo = editarCategoria(casa, 'Casa', 'pata');
    for (let i = 0; i < 100; i++) {
      const [{ n }] = await sql`select count(*)::int as n from pg_stat_activity where wait_event_type = 'Lock' and query ilike '%update "categoria"%'`;
      if (n > 0) break;
      await new Promise((r) => setTimeout(r, 100));
    }
    liberar();
    await primeiro;

    expect(await segundo).toEqual({ ok: false, message: CORRIDA });
    const [linha] = await sql`select icone from categoria where id = ${casa}`;
    expect(linha.icone).toBe('casa');
  });

  it('CAT-15 o servidor recusa criar sem ícone, com ícone fora da biblioteca ou com ícone de outra categoria ativa', async () => {
    const antes = await ativas();

    expect(await criarCategoria('Pet', '')).toEqual({ ok: false, message: 'Escolha um ícone para criar a categoria.' });
    expect(await criarCategoria('Pet', '   ')).toEqual({ ok: false, message: 'Escolha um ícone para criar a categoria.' });
    expect(await criarCategoria('Pet', 'foguete')).toEqual({
      ok: false,
      message: 'Ícone inválido. Escolha um dos ícones da biblioteca.',
    });
    // Chave antiga também está fora da biblioteca.
    expect(await criarCategoria('Pet', 'mercado')).toEqual({
      ok: false,
      message: 'Ícone inválido. Escolha um dos ícones da biblioteca.',
    });
    expect(await criarCategoria('Feira', 'carrinho')).toEqual({
      ok: false,
      message: 'O ícone de carrinho já é da categoria Mercado. Escolha outro.',
    });

    expect(await ativas()).toEqual(antes);
  });

  it('CAT-15 o servidor recusa editar sem ícone, com ícone fora da biblioteca ou com ícone de outra categoria ativa', async () => {
    const antes = await ativas();
    const casa = await idDe('Casa');

    expect(await editarCategoria(casa, 'Casa', '')).toEqual({ ok: false, message: 'Escolha um ícone para a categoria.' });
    expect(await editarCategoria(casa, 'Casa', 'foguete')).toEqual({
      ok: false,
      message: 'Ícone inválido. Escolha um dos ícones da biblioteca.',
    });
    expect(await editarCategoria(casa, 'Casa', 'carrinho')).toEqual({
      ok: false,
      message: 'O ícone de carrinho já é da categoria Mercado. Escolha outro.',
    });

    expect(await ativas()).toEqual(antes);
  });

  it('CAT-15 um ícone de categoria removida está livre, e criar com ícone livre grava o ícone', async () => {
    await sql`update categoria set removido_em = now() where nome = 'Mercado'`;

    const resultado = await criarCategoria('Feira', 'carrinho');
    expect(resultado.ok).toBe(true);
    const [linha] = await sql`select nome, icone, icone_revisar from categoria where nome = 'Feira'`;
    expect({ ...linha }).toEqual({ nome: 'Feira', icone: 'carrinho', icone_revisar: false });
  });

  it('CAT-17 salvar um ícone tira a marcação "revisar", inclusive mantendo o mesmo ícone', async () => {
    const supermercado = await idDe('Supermercado');
    expect(await editarCategoria(supermercado, 'Supermercado', 'cafe')).toEqual({ ok: true });
    const [mesmo] = await sql`select icone, icone_revisar from categoria where id = ${supermercado}`;
    expect({ ...mesmo }).toEqual({ icone: 'cafe', icone_revisar: false });

    await sql`update categoria set icone_revisar = true where id = ${supermercado}`;
    expect(await editarCategoria(supermercado, 'Supermercado', 'sacola')).toEqual({ ok: true });
    const [outroIcone] = await sql`select icone, icone_revisar from categoria where id = ${supermercado}`;
    expect({ ...outroIcone }).toEqual({ icone: 'sacola', icone_revisar: false });
  });
});
