import { describe, expect, it } from 'vitest';
import { resolverTema } from './tema';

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
