import { describe, expect, it } from 'vitest';
import { paginasDevLiberadas } from './dev';

describe('paginasDevLiberadas', () => {
  it('AD-018: em produção (NODE_ENV=production) a folha de peças dá not-found', () => {
    expect(paginasDevLiberadas({ NODE_ENV: 'production' })).toBe(false);
  });

  it('AD-018: na Vercel (VERCEL definido) a folha de peças dá not-found, mesmo fora de produção', () => {
    expect(paginasDevLiberadas({ NODE_ENV: 'development', VERCEL: '1' })).toBe(false);
    expect(paginasDevLiberadas({ NODE_ENV: 'test', VERCEL: '1' })).toBe(false);
  });

  it('AD-018: no app local (next dev, sem VERCEL) a folha de peças abre', () => {
    expect(paginasDevLiberadas({ NODE_ENV: 'development' })).toBe(true);
    expect(paginasDevLiberadas({ NODE_ENV: 'test' })).toBe(true);
  });
});
