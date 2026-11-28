import { describe, expect, it } from 'vitest';
import { estadoInicio, topCategorias } from './resumo';

describe('topCategorias', () => {
  it('INI-01: lista as 3 categorias de maior total da pessoa, em ordem decrescente', () => {
    const pessoa = {
      categorias: [
        { categoriaId: 1, nome: 'Mercado', totalCentavos: 30000 },
        { categoriaId: 2, nome: 'Lazer', totalCentavos: 5000 },
        { categoriaId: 3, nome: 'Restaurantes', totalCentavos: 45000 },
        { categoriaId: 4, nome: 'Transporte', totalCentavos: 12000 },
      ],
    };
    expect(topCategorias(pessoa, 3).map((c) => c.nome)).toEqual(['Restaurantes', 'Mercado', 'Transporte']);
    expect(topCategorias(pessoa).map((c) => c.nome)).toEqual(['Restaurantes', 'Mercado', 'Transporte']);
  });

  it('INI-01: com menos de 3 categorias, lista as que existem', () => {
    const pessoa = { categorias: [{ categoriaId: 2, nome: 'Lazer', totalCentavos: 5000 }] };
    expect(topCategorias(pessoa)).toEqual([{ categoriaId: 2, nome: 'Lazer', totalCentavos: 5000 }]);
    expect(topCategorias({ categorias: [] })).toEqual([]);
  });
});

describe('estadoInicio', () => {
  it('INI-04: sem lançamento na competência, o estado é "fatura não enviada"', () => {
    expect(estadoInicio({ totalLancamentos: 0, pendentesCartoes: 0 })).toBe('fatura-nao-enviada');
    expect(estadoInicio({ totalLancamentos: 0, pendentesCartoes: 2 })).toBe('fatura-nao-enviada');
  });

  it('INI-05: com cartão pendente, o estado é "cartões pendentes"', () => {
    expect(estadoInicio({ totalLancamentos: 12, pendentesCartoes: 1 })).toBe('cartoes-pendentes');
  });

  it('INI-01: com a fatura enviada e nenhum cartão pendente, o estado é o principal', () => {
    expect(estadoInicio({ totalLancamentos: 12, pendentesCartoes: 0 })).toBe('principal');
  });
});
