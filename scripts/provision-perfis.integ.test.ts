import postgres from 'postgres';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { semear } from '@/e2e/seed/seed';
import { provisionarPerfil } from './provision-perfis';

const sql = postgres(process.env.DATABASE_URL!, { prepare: false, max: 1 });
const MILENA = 'milena.teste@fatura-a-dois.test';

async function perfilDe(email: string) {
  const [linha] = await sql`select p.nome_exibicao, p.cor, p.tema from perfil p join auth.users u on u.id = p.usuario_id where u.email = ${email}`;
  return linha ? { ...linha } : undefined;
}

beforeEach(async () => {
  await semear();
});

afterAll(async () => {
  await sql.end();
});

describe('provision-perfis', () => {
  it('PES-06 cria o perfil de uma conta sem perfil, achada pelo e-mail', async () => {
    await sql`delete from perfil where usuario_id = (select id from auth.users where email = ${MILENA})`;
    await provisionarPerfil({ email: MILENA, nome: 'Milena', cor: 'rosa' });
    expect(await perfilDe(MILENA)).toEqual({ nome_exibicao: 'Milena', cor: 'rosa', tema: null });
  });

  it('PES-06 atualiza o nome de um perfil existente sem tocar no tema', async () => {
    await sql`update perfil set tema = 'escuro' where usuario_id = (select id from auth.users where email = ${MILENA})`;
    await provisionarPerfil({ email: MILENA, nome: 'Mi', cor: 'rosa' });
    expect(await perfilDe(MILENA)).toEqual({ nome_exibicao: 'Mi', cor: 'rosa', tema: 'escuro' });
  });

  it('recusa uma cor que já é de outra conta', async () => {
    await expect(provisionarPerfil({ email: MILENA, nome: 'Milena', cor: 'azul' })).rejects.toThrow(
      'A cor azul já pertence a outra conta.',
    );
    expect(await perfilDe(MILENA)).toEqual({ nome_exibicao: 'Milena', cor: 'rosa', tema: null });
  });

  it('recusa um e-mail sem conta e uma cor fora de azul/rosa', async () => {
    await expect(provisionarPerfil({ email: 'ninguem@fatura-a-dois.test', nome: 'X', cor: 'rosa' })).rejects.toThrow(
      'Nenhuma conta com o e-mail ninguem@fatura-a-dois.test.',
    );
    await expect(provisionarPerfil({ email: MILENA, nome: 'Milena', cor: 'verde' })).rejects.toThrow(
      '--cor deve ser azul ou rosa.',
    );
  });
});
