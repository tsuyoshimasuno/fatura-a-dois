import { describe, expect, it } from 'vitest';
import { primeiroNome } from '@/lib/pessoa';

// Sanidade do harness: o runner encontra lib/meio-a-meio e resolve o alias @/.
describe('harness', () => {
  it('harness resolve o alias @/ e roda uma asserção', () => {
    expect(primeiroNome('milena.teste@fatura-a-dois.test')).toBe('Milena');
  });
});
