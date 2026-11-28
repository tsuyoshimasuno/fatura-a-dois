import postgres from 'postgres';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { semear } from '@/e2e/seed/seed';
import { obterPessoas } from './perfil';

const sql = postgres(process.env.DATABASE_URL!, { prepare: false, max: 1 });

async function idPorEmail(email: string): Promise<string> {
  const [linha] = await sql`select id from auth.users where email = ${email}`;
  return linha.id;
}

beforeEach(async () => {
  await semear();
});

afterAll(async () => {
  await sql.end();
});

describe('obterPessoas', () => {
  it('PES-06 PES-01 nomes e cores vêm do perfil: Tsuyoshi azul primeiro, Milena rosa', async () => {
    const tsuyoshi = await idPorEmail('tsuyoshi.teste@fatura-a-dois.test');
    const milena = await idPorEmail('milena.teste@fatura-a-dois.test');

    expect(await obterPessoas()).toEqual([
      { usuarioId: tsuyoshi, nome: 'Tsuyoshi', cor: 'azul', inicial: 'T' },
      { usuarioId: milena, nome: 'Milena', cor: 'rosa', inicial: 'M' },
    ]);
  });

  it('PES-06 o nome exibido é o nome salvo no perfil, não o derivado do e-mail', async () => {
    const milena = await idPorEmail('milena.teste@fatura-a-dois.test');
    await sql`update perfil set nome_exibicao = 'Lena' where usuario_id = ${milena}`;

    const pessoas = await obterPessoas();
    expect(pessoas[1]).toEqual({ usuarioId: milena, nome: 'Lena', cor: 'rosa', inicial: 'L' });
  });

  it('PES-01 a cor segue perfil.cor e o azul vem primeiro, mesmo trocando as contas', async () => {
    const tsuyoshi = await idPorEmail('tsuyoshi.teste@fatura-a-dois.test');
    const milena = await idPorEmail('milena.teste@fatura-a-dois.test');
    await sql.begin(async (tx) => {
      await tx`delete from perfil`;
      await tx`insert into perfil (usuario_id, nome_exibicao, cor) values (${milena}, 'Milena', 'azul'), (${tsuyoshi}, 'Tsuyoshi', 'rosa')`;
    });

    expect(await obterPessoas()).toEqual([
      { usuarioId: milena, nome: 'Milena', cor: 'azul', inicial: 'M' },
      { usuarioId: tsuyoshi, nome: 'Tsuyoshi', cor: 'rosa', inicial: 'T' },
    ]);
  });

  it('PES-07 sem nome salvo, usa primeiroNome do e-mail da conta', async () => {
    const tsuyoshi = await idPorEmail('tsuyoshi.teste@fatura-a-dois.test');
    await sql`update perfil set nome_exibicao = 'Tsu' where usuario_id = ${tsuyoshi}`;
    expect((await obterPessoas())[0].nome).toBe('Tsu');

    await sql`update perfil set nome_exibicao = null where usuario_id = ${tsuyoshi}`;
    expect((await obterPessoas())[0]).toEqual({ usuarioId: tsuyoshi, nome: 'Tsuyoshi', cor: 'azul', inicial: 'T' });
  });
});
