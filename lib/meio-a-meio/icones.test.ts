import { describe, expect, it } from 'vitest';
import { ICONES, mensagemSugestao, sugerirIcone, type Chave } from './icones';

const nenhumUsado = new Map<Chave, string>();

describe('biblioteca de ícones', () => {
  it('CAT-02: tem exatamente os 24 ícones nomeados, na ordem da biblioteca', () => {
    expect(ICONES.map((icone) => icone.rotulo)).toEqual([
      'carrinho',
      'talheres',
      'café',
      'casa',
      'carro',
      'combustível',
      'coração',
      'remédio',
      'play',
      'música',
      'camiseta',
      'sacola',
      'presente',
      'avião',
      'livro',
      'celular',
      'wi-fi',
      'raio',
      'haltere',
      'pata',
      'tesoura',
      'chave',
      'guarda-chuva',
      'etiqueta',
    ]);
    expect(ICONES.map((icone) => icone.chave)).toEqual([
      'carrinho',
      'talheres',
      'cafe',
      'casa',
      'carro',
      'combustivel',
      'coracao',
      'remedio',
      'play',
      'musica',
      'camiseta',
      'sacola',
      'presente',
      'aviao',
      'livro',
      'celular',
      'wifi',
      'raio',
      'haltere',
      'pata',
      'tesoura',
      'chave',
      'guarda-chuva',
      'etiqueta',
    ]);
  });
});

describe('sugerirIcone', () => {
  it('CAT-03: "Pet" sugere a pata e mostra "Sugerido pelo nome: pata"', () => {
    const sugestao = sugerirIcone('Pet', nenhumUsado);
    expect(sugestao).toEqual({ tipo: 'sugerido', icone: 'pata' });
    expect(mensagemSugestao(sugestao)).toBe('Sugerido pelo nome: pata');
  });

  it('CAT-03: ignora caixa e acentos ("FARMÁCIA" sugere remédio)', () => {
    const sugestao = sugerirIcone('FARMÁCIA', nenhumUsado);
    expect(sugestao).toEqual({ tipo: 'sugerido', icone: 'remedio' });
    expect(mensagemSugestao(sugestao)).toBe('Sugerido pelo nome: remédio');
  });

  it('CAT-03: a cada tecla, um nome de 3+ letras que começa uma palavra-chave já sugere ("Farm" sugere remédio)', () => {
    expect(sugerirIcone('Farm', nenhumUsado)).toEqual({ tipo: 'sugerido', icone: 'remedio' });
  });

  it('CAT-03: o primeiro ícone na ordem da biblioteca vence ("Gasolina" sugere combustível, não raio)', () => {
    expect(sugerirIcone('Gasolina', nenhumUsado)).toEqual({ tipo: 'sugerido', icone: 'combustivel' });
  });

  it('CAT-04: com o ícone casado ocupado e outro livre casando, sugere o livre com a mensagem alternativa', () => {
    const usados = new Map<Chave, string>([['carrinho', 'Mercado']]);
    const sugestao = sugerirIcone('Mercado Livre', usados);
    expect(sugestao).toEqual({ tipo: 'alternativa', icone: 'sacola', ocupado: 'carrinho', ocupadoPor: 'Mercado' });
    expect(mensagemSugestao(sugestao)).toBe('O ícone de carrinho já é de Mercado. Sugestão alternativa: sacola');
  });

  it('CAT-05: "Uber" com o carro ocupado não seleciona nada e nomeia a dona', () => {
    const usados = new Map<Chave, string>([['carro', 'Transporte']]);
    const sugestao = sugerirIcone('Uber', usados);
    expect(sugestao).toEqual({ tipo: 'ocupado', ocupado: 'carro', ocupadoPor: 'Transporte' });
    expect(mensagemSugestao(sugestao)).toBe('O ícone de carro já é da categoria Transporte. Escolha outro abaixo.');
  });

  it('CAT-06: um nome sem palavra-chave não seleciona nada e mostra a mensagem', () => {
    const sugestao = sugerirIcone('Xyzw', nenhumUsado);
    expect(sugestao).toEqual({ tipo: 'nenhum' });
    expect(mensagemSugestao(sugestao)).toBe('Nenhuma sugestão para esse nome. Escolha um ícone abaixo.');
  });

  it('CAT-06: menos de 3 letras sem palavra-chave contida não sugere ("ca")', () => {
    expect(sugerirIcone('ca', nenhumUsado)).toEqual({ tipo: 'nenhum' });
  });
});
