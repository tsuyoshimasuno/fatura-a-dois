import { describe, expect, it } from 'vitest';
import { aplicarPreset, percentuais, validarValorDivisao } from './divisao';

// Intl pt-BR separa "R$" do número com espaço não separável (U+00A0).
const MENSAGEM_5590 = 'O valor da divisão deve ser maior que zero e no máximo R$ 55,90.';

describe('percentuais', () => {
  it('INI-02: cada metade segue a parte da pessoa, em inteiros que somam 100', () => {
    expect(percentuais(1000, 2000)).toEqual({ a: 33, b: 67 });
    expect(percentuais(2000, 1000)).toEqual({ a: 67, b: 33 });
    expect(percentuais(5000, 5000)).toEqual({ a: 50, b: 50 });
    expect(percentuais(1, 7)).toEqual({ a: 13, b: 87 });
  });

  it('INI-02: o arredondamento sempre fecha 100', () => {
    for (const [a, b] of [
      [1, 2],
      [333, 667],
      [1, 199],
      [12345, 6789],
    ]) {
      const resultado = percentuais(a, b);
      expect(resultado.a + resultado.b).toBe(100);
      expect(Number.isInteger(resultado.a)).toBe(true);
    }
  });

  it('EDGE-01: uma pessoa sem gasto fica com 0%', () => {
    expect(percentuais(0, 4500)).toEqual({ a: 0, b: 100 });
    expect(percentuais(4500, 0)).toEqual({ a: 100, b: 0 });
  });

  it('EDGE-01: sem gasto dos dois, as duas metades ficam em 0%', () => {
    expect(percentuais(0, 0)).toEqual({ a: 0, b: 0 });
  });
});

describe('aplicarPreset', () => {
  it('LAN-06: 60/40 de R$ 55,90 dá R$ 33,54 para a pessoa 1 e R$ 22,36 para a pessoa 2', () => {
    const a = aplicarPreset(5590, '60/40');
    expect(a).toBe(3354);
    expect(5590 - a).toBe(2236);
  });

  it('LAN-06: 50/50 arredonda ao centavo e as partes somam o total', () => {
    expect(aplicarPreset(5590, '50/50')).toBe(2795);
    expect(aplicarPreset(5591, '50/50')).toBe(2796);
  });

  it('LAN-06: "Tudo [pessoa 1]" dá o valor inteiro à pessoa 1 e "Tudo [pessoa 2]" à pessoa 2', () => {
    expect(aplicarPreset(5590, 'tudo-a')).toBe(5590);
    expect(aplicarPreset(5590, 'tudo-b')).toBe(0);
  });
});

describe('validarValorDivisao', () => {
  it('LAN-08: valor entre 1 centavo e o valor do lançamento é aceito', () => {
    expect(validarValorDivisao(1, 5590)).toBeNull();
    expect(validarValorDivisao(2236, 5590)).toBeNull();
    expect(validarValorDivisao(5590, 5590)).toBeNull();
  });

  it('LAN-08: zero, negativo ou acima do valor é recusado com a mensagem exata', () => {
    expect(validarValorDivisao(0, 5590)).toBe(MENSAGEM_5590);
    expect(validarValorDivisao(-100, 5590)).toBe(MENSAGEM_5590);
    expect(validarValorDivisao(5591, 5590)).toBe(MENSAGEM_5590);
  });

  it('PAR-09: valor por parcela fora da faixa é recusado com a mensagem exata, com o valor da parcela', () => {
    expect(validarValorDivisao(0, 12990)).toBe('O valor da divisão deve ser maior que zero e no máximo R$ 129,90.');
    expect(validarValorDivisao(13000, 12990)).toBe(
      'O valor da divisão deve ser maior que zero e no máximo R$ 129,90.'
    );
    expect(validarValorDivisao(6495, 12990)).toBeNull();
  });
});
