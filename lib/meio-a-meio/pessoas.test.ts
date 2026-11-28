import { describe, expect, it } from 'vitest';
import { artigo, inicial, nomeExibicao } from './pessoas';

describe('artigo', () => {
  it('PES-06: "o" para a conta azul (Tsuyoshi) e "a" para a rosa (Milena)', () => {
    expect(artigo('azul')).toBe('o');
    expect(artigo('rosa')).toBe('a');
  });
});

describe('nomeExibicao', () => {
  it('PES-07: o nome salvo no perfil vence o derivado do e-mail', () => {
    expect(nomeExibicao({ nomeExibicao: 'Milena' }, 'mi.souza@exemplo.com')).toBe('Milena');
  });

  it('PES-07: sem nome salvo, mostra o nome derivado do e-mail por primeiroNome', () => {
    expect(nomeExibicao({ nomeExibicao: null }, 'tsuyoshi.masuno@exemplo.com')).toBe('Tsuyoshi');
    expect(nomeExibicao(null, 'milena.teste@fatura-a-dois.test')).toBe('Milena');
    expect(nomeExibicao(undefined, 'tsuyoshi@exemplo.com')).toBe('Tsuyoshi');
  });

  it('PES-07: um nome salvo vazio ou só com espaços conta como sem nome', () => {
    expect(nomeExibicao({ nomeExibicao: '   ' }, 'tsuyoshi.masuno@exemplo.com')).toBe('Tsuyoshi');
    expect(nomeExibicao({ nomeExibicao: '' }, 'tsuyoshi.masuno@exemplo.com')).toBe('Tsuyoshi');
  });
});

describe('inicial', () => {
  it('PES-02: a inicial é a primeira letra do nome, maiúscula', () => {
    expect(inicial('Tsuyoshi')).toBe('T');
    expect(inicial('milena')).toBe('M');
  });
});
