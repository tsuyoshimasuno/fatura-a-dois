import postgres from 'postgres';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { semear } from '@/e2e/seed/seed';
import { gravarTema, obterTemaSalvo } from './perfil';
import { salvarTema } from './salvar-tema';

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

describe('salvarTema', () => {
  it('TEMA-03 o tema salvo é lido de volta para a mesma conta, e só para ela', async () => {
    const tsuyoshi = await idPorEmail('tsuyoshi.teste@fatura-a-dois.test');
    const milena = await idPorEmail('milena.teste@fatura-a-dois.test');
    expect(await obterTemaSalvo(milena)).toBeNull();

    expect(await gravarTema(milena, 'escuro')).toBe(true);
    expect(await obterTemaSalvo(milena)).toBe('escuro');
    expect(await obterTemaSalvo(tsuyoshi)).toBeNull();

    expect(await gravarTema(milena, 'claro')).toBe(true);
    expect(await obterTemaSalvo(milena)).toBe('claro');
    const [linha] = await sql`select tema from perfil where usuario_id = ${milena}`;
    expect(linha.tema).toBe('claro');
  });

  it('TEMA-03 conta sem perfil não tem onde guardar o tema', async () => {
    const milena = await idPorEmail('milena.teste@fatura-a-dois.test');
    await sql`delete from perfil where usuario_id = ${milena}`;

    expect(await gravarTema(milena, 'escuro')).toBe(false);
    expect(await obterTemaSalvo(milena)).toBeNull();
  });

  it('TEMA-05 um tema fora de claro/escuro não é salvo e devolve a mensagem', async () => {
    expect(await salvarTema('azul' as never)).toEqual({
      ok: false,
      message: 'Não foi possível salvar o tema. Ele vale só neste aparelho por enquanto.',
    });
    const temas = await sql`select tema from perfil`;
    expect(temas.map((t) => t.tema)).toEqual([null, null]);
  });
});
