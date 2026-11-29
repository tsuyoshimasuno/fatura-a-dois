import { describe, expect, it } from 'vitest';
import { nomeBase, nomesCompativeis } from './nome-base';

describe('nome-base', () => {
  it('BORDA-02: o nome-base é a descrição normalizada cortada em 18 caracteres, sem espaços', () => {
    expect(nomeBase('Hotel Monreale Resor   Pocos De Cald Bra')).toBe('hotelmonrealeres');
    expect(nomeBase('  Livelo  ')).toBe('livelo');
  });

  it.each([
    ['Tera Treinamentossao Paulobra', 'Tera Treinamentos      Sao Paulo     Bra'],
    ['Apple.com/billsao Paulobra', 'Apple.com/bill    Sao Paulo     Bra'],
    ['Uber Tripsao Paulobra', 'Uber Trip     Sao Paulo     Bra'],
  ])('BORDA-04: loja de nome curto, cidade colada (out) e separada (nov), é a mesma: "%s" e "%s"', (outubro, novembro) => {
    expect(nomesCompativeis(outubro, novembro)).toBe(true);
    expect(nomesCompativeis(novembro, outubro)).toBe(true);
  });

  it.each([
    ['Hotel Monreale Res', 'Hotel Monreale Respocos De Cald Bra'],
    ['Hotel Monreale Res', 'Hotel Monreale Resor   Pocos De Cald Bra'],
    ['Hotel Monreale Respocos De Cald Bra', 'Hotel Monreale Resor   Pocos De Cald Bra'],
    ['Mercadolivre*2prod', 'Mercadolivre*2produto  Balneario De  Sc'],
    ['Vindi       *Plant', 'Vindi       *Plantie   Caxias Do Sul Bra'],
    ['Livelo*clube Livel', 'Livelo*clube Livelo    Santana De Pa Bra'],
    ['Tera Treinamentos', 'Tera Treinamentos      Sao Paulo     Bra'],
  ])('BORDA-02: "%s" e "%s" são a mesma loja', (a, b) => {
    expect(nomesCompativeis(a, b)).toBe(true);
    expect(nomesCompativeis(b, a)).toBe(true);
  });

  it('BORDA-02: um nome curto é comparado inteiro como prefixo', () => {
    expect(nomesCompativeis('Livelo', 'Livelo            Santana De Pa Bra')).toBe(true);
    expect(nomesCompativeis('Livelo', 'Livelo*clube Livel')).toBe(true);
    expect(nomesCompativeis('Livel', 'Lively Store')).toBe(true);
    expect(nomesCompativeis('Livelo', 'Lively Store')).toBe(false);
  });

  it('BORDA-02: lojas diferentes, mesmo com a mesma cidade colada, não são compatíveis', () => {
    expect(nomesCompativeis('Apple.com/billsao Paulobra', 'Restaurante Xsao Paulobra')).toBe(false);
    expect(nomesCompativeis('Shopee *Vidaoxigni', 'Shopee *Outraloja')).toBe(false);
    expect(nomesCompativeis('Mercadolivre*2prod', 'Mercadolivre*mercadolosascobra')).toBe(false);
  });

  it('BORDA-02: descrição vazia nunca é compatível', () => {
    expect(nomesCompativeis('', 'Livelo')).toBe(false);
    expect(nomesCompativeis('   ', '   ')).toBe(false);
  });
});
