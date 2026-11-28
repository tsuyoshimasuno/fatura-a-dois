import postgres from 'postgres';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { semear } from '@/e2e/seed/seed';
import { obterResumoGastos } from '@/server/visualizacao/resumo-gastos';
import { listarCartoesAtribuidos } from './mapear-cartao';
import { trocarDonoCartao } from './trocar-dono-cartao';

const sql = postgres(process.env.DATABASE_URL!, { prepare: false, max: 1 });
const FALHA = { ok: false, message: 'Falha ao trocar o dono do cartão.' };
let ano: number;
let mes: number;

async function cartao(final4: string) {
  const [linha] = await sql`select id, usuario_id, terceiro from cartao where numero_mascarado like ${`%${final4}`}`;
  return { ...linha } as { id: number; usuario_id: string | null; terceiro: boolean };
}

async function idPorEmail(email: string): Promise<string> {
  const [linha] = await sql`select id from auth.users where email = ${email}`;
  return linha.id;
}

beforeEach(async () => {
  ({ ano, mes } = await semear());
});

afterAll(async () => {
  await sql.end();
});

describe('trocarDonoCartao', () => {
  it('CAR-07 o cartão passa para a outra pessoa com todos os lançamentos, inclusive de meses passados', async () => {
    const tsuyoshi = await idPorEmail('tsuyoshi.teste@fatura-a-dois.test');
    const milena = await idPorEmail('milena.teste@fatura-a-dois.test');
    const doMilena = await cartao('2222');
    const anterior = mes === 1 ? { a: ano - 1, m: 12 } : { a: ano, m: mes - 1 };
    await sql`insert into lancamento (competencia_ano, competencia_mes, data, estabelecimento, valor_centavos, cartao_id, categoria_id)
      values (${anterior.a}, ${anterior.m}, ${`${anterior.a}-${String(anterior.m).padStart(2, '0')}-20`}, 'Drogasil', 2500, ${doMilena.id},
        (select id from categoria where nome = 'Farmácia'))`;

    expect(await trocarDonoCartao(doMilena.id)).toEqual({ ok: true });

    expect((await cartao('2222')).usuario_id).toBe(tsuyoshi);
    const grupos = await listarCartoesAtribuidos(ano, mes);
    expect(grupos.map((g) => ({ nome: g.pessoa.nome, finais: g.cartoes.map((c) => c.final4) }))).toEqual([
      { nome: 'Tsuyoshi', finais: ['1111', '2222'] },
      { nome: 'Milena', finais: [] },
    ]);

    // O mês passado também passa a contar para o Tsuyoshi.
    const passado = await obterResumoGastos(anterior.a, anterior.m);
    const total = (id: string) => passado.pessoas.find((p) => p.usuarioId === id)?.totalCentavos;
    expect({ tsuyoshi: total(tsuyoshi), milena: total(milena) }).toEqual({ tsuyoshi: 2500, milena: 0 });

    // E volta, trocando de novo.
    expect(await trocarDonoCartao(doMilena.id)).toEqual({ ok: true });
    expect((await cartao('2222')).usuario_id).toBe(milena);
  });

  it('CAR-09 um cartão inválido devolve "Falha ao trocar o dono do cartão." e nenhum cartão muda', async () => {
    const antes = await sql`select id, usuario_id, terceiro from cartao order by id`;

    expect(await trocarDonoCartao(999999)).toEqual(FALHA);
    // Pendente (sem dono) e "não é do casal" não têm dono para trocar.
    expect(await trocarDonoCartao((await cartao('4821')).id)).toEqual(FALHA);
    expect(await trocarDonoCartao((await cartao('0042')).id)).toEqual(FALHA);

    const depois = await sql`select id, usuario_id, terceiro from cartao order by id`;
    expect(depois.map((c) => ({ ...c }))).toEqual(antes.map((c) => ({ ...c })));
  });

  it('CAR-09 sem a outra pessoa do casal, a troca falha e o cartão fica onde estava', async () => {
    const doTsuyoshi = await cartao('1111');
    const milena = await idPorEmail('milena.teste@fatura-a-dois.test');
    // Sem o perfil da Milena, o casal não tem "outra pessoa".
    await sql`delete from perfil where usuario_id = ${milena}`;

    expect(await trocarDonoCartao(doTsuyoshi.id)).toEqual(FALHA);
    expect((await cartao('1111')).usuario_id).toBe(doTsuyoshi.usuario_id);
  });
});
