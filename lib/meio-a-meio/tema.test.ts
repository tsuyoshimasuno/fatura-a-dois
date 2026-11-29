import { describe, expect, it } from 'vitest';
import { decidirTemaDaPagina, resolverTema, temaDoCookieDaConta, valorCookieTema } from './tema';

describe('resolverTema', () => {
  it('TEMA-04: o cookie vence o tema salvo na conta', () => {
    expect(resolverTema('escuro', 'claro')).toBe('escuro');
    expect(resolverTema('claro', 'escuro')).toBe('claro');
  });

  it('TEMA-04: sem cookie, vale o tema salvo na conta', () => {
    expect(resolverTema(undefined, 'escuro')).toBe('escuro');
    expect(resolverTema(null, 'claro')).toBe('claro');
  });

  it('TEMA-04: sem cookie e sem tema salvo, o resultado é null (seguir o aparelho)', () => {
    expect(resolverTema(undefined, null)).toBeNull();
    expect(resolverTema(null, undefined)).toBeNull();
  });

  it('TEMA-04: valores desconhecidos são ignorados', () => {
    expect(resolverTema('roxo', 'escuro')).toBe('escuro');
    expect(resolverTema('roxo', 'azul')).toBeNull();
  });
});

describe('decidirTemaDaPagina', () => {
  const T = 'aaaaaaaa-0000-0000-0000-000000000001';
  const M = 'bbbbbbbb-0000-0000-0000-000000000002';

  it('TEMA-03: com sessão, o tema salvo na conta vence o cookie deste aparelho e o cookie é regravado', () => {
    expect(decidirTemaDaPagina({ usuarioId: T, salvo: 'escuro', cookie: valorCookieTema(T, 'claro'), pendente: null })).toEqual({
      tema: 'escuro',
      gravarCookie: valorCookieTema(T, 'escuro'),
    });
    // Cookie antigo, sem conta, também é trocado pelo da conta.
    expect(decidirTemaDaPagina({ usuarioId: T, salvo: 'claro', cookie: 'escuro', pendente: null })).toEqual({
      tema: 'claro',
      gravarCookie: valorCookieTema(T, 'claro'),
    });
  });

  it('TEMA-03: cookie igual ao tema da conta não é regravado', () => {
    expect(decidirTemaDaPagina({ usuarioId: T, salvo: 'claro', cookie: valorCookieTema(T, 'claro'), pendente: undefined })).toEqual({
      tema: 'claro',
      gravarCookie: null,
    });
  });

  it('TEMA-03: o cookie de outra conta no mesmo navegador não vale para esta', () => {
    expect(
      decidirTemaDaPagina({ usuarioId: M, salvo: 'claro', cookie: valorCookieTema(T, 'escuro'), pendente: valorCookieTema(T, 'escuro') }),
    ).toEqual({ tema: 'claro', gravarCookie: valorCookieTema(M, 'claro') });
    expect(temaDoCookieDaConta(valorCookieTema(T, 'escuro'), M)).toBeNull();
    expect(temaDoCookieDaConta(valorCookieTema(T, 'escuro'), T)).toBe('escuro');
  });

  it('TEMA-04: conta sem tema salvo segue o aparelho e apaga o cache', () => {
    expect(decidirTemaDaPagina({ usuarioId: T, salvo: null, cookie: valorCookieTema(T, 'escuro'), pendente: null })).toEqual({
      tema: null,
      gravarCookie: '',
    });
    expect(decidirTemaDaPagina({ usuarioId: T, salvo: null, cookie: undefined, pendente: null })).toEqual({ tema: null, gravarCookie: null });
  });

  it('TEMA-05: a escolha desta sessão que não salvou vence o tema da conta', () => {
    expect(
      decidirTemaDaPagina({ usuarioId: T, salvo: 'claro', cookie: valorCookieTema(T, 'claro'), pendente: valorCookieTema(T, 'escuro') }).tema,
    ).toBe('escuro');
  });

  it('TEMA-07: se a leitura da conta falhar, vale o cache desta conta, sem regravar', () => {
    expect(decidirTemaDaPagina({ usuarioId: T, salvo: undefined, cookie: valorCookieTema(T, 'escuro'), pendente: null })).toEqual({
      tema: 'escuro',
      gravarCookie: null,
    });
    expect(decidirTemaDaPagina({ usuarioId: M, salvo: undefined, cookie: valorCookieTema(T, 'escuro'), pendente: null }).tema).toBeNull();
  });

  it('TEMA-07: sem sessão, vale o último tema deste navegador', () => {
    expect(decidirTemaDaPagina({ usuarioId: null, salvo: null, cookie: valorCookieTema(T, 'escuro'), pendente: null })).toEqual({
      tema: 'escuro',
      gravarCookie: null,
    });
    expect(decidirTemaDaPagina({ usuarioId: null, salvo: null, cookie: undefined, pendente: null }).tema).toBeNull();
  });
});
