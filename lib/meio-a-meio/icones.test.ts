import { describe, expect, it } from 'vitest';
import {
  CHAVE_LEGADA,
  ICONES,
  mensagemSugestao,
  planejarMigracaoIcones,
  sugerirIcone,
  type CategoriaParaMigrar,
  type Chave,
} from './icones';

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

function cat(id: number, nome: string, icone: string | null, dia: number, iconeRevisar = false): CategoriaParaMigrar {
  return { id, nome, icone, iconeRevisar, createdAt: new Date(2026, 0, dia) };
}

describe('planejarMigracaoIcones', () => {
  it('CAT-18: as 7 chaves antigas viram seus ícones novos', () => {
    expect(CHAVE_LEGADA).toEqual({
      mercado: 'carrinho',
      transporte: 'carro',
      saude: 'coracao',
      lazer: 'play',
      moradia: 'casa',
      contas: 'raio',
      outro: 'etiqueta',
    });
    const plano = planejarMigracaoIcones([
      cat(1, 'Mercado', 'mercado', 1),
      cat(2, 'Transporte', 'transporte', 2),
      cat(3, 'Saúde', 'saude', 3),
      cat(4, 'Lazer', 'lazer', 4),
      cat(5, 'Moradia', 'moradia', 5),
      cat(6, 'Contas', 'contas', 6),
      cat(7, 'Outro', 'outro', 7),
    ]);
    expect(plano).toEqual([
      { id: 1, icone: 'carrinho', revisar: false },
      { id: 2, icone: 'carro', revisar: false },
      { id: 3, icone: 'coracao', revisar: false },
      { id: 4, icone: 'play', revisar: false },
      { id: 5, icone: 'casa', revisar: false },
      { id: 6, icone: 'raio', revisar: false },
      { id: 7, icone: 'etiqueta', revisar: false },
    ]);
  });

  it('CAT-16: uma categoria sem ícone recebe o ícone que o nome sugere', () => {
    expect(planejarMigracaoIcones([cat(1, 'Pet', null, 1)])).toEqual([{ id: 1, icone: 'pata', revisar: false }]);
  });

  it('CAT-16: um ícone repetido fica com a categoria criada antes, e a posterior recebe a sugestão do nome', () => {
    // A posterior vem primeiro no array e tem id menor: vale a data de criação.
    const plano = planejarMigracaoIcones([cat(1, 'Farmácia', 'saude', 5), cat(2, 'Médico', 'saude', 2)]);
    expect(plano).toEqual([
      { id: 2, icone: 'coracao', revisar: false },
      { id: 1, icone: 'remedio', revisar: false },
    ]);
  });

  it('CAT-16: uma categoria com ícone válido o mantém mesmo que o nome de uma anterior sem ícone case com ele', () => {
    const plano = planejarMigracaoIcones([cat(1, 'Supermercado', null, 1), cat(2, 'Feira', 'carrinho', 2)]);
    expect(plano).toEqual([
      { id: 1, icone: 'talheres', revisar: true },
      { id: 2, icone: 'carrinho', revisar: false },
    ]);
  });

  it('CAT-16/CAT-17: sem palavra-chave, recebe o primeiro ícone livre na ordem da biblioteca e fica marcada para revisão', () => {
    const plano = planejarMigracaoIcones([cat(1, 'Mercado', 'mercado', 1), cat(2, 'Xyzw', null, 2)]);
    expect(plano).toEqual([
      { id: 1, icone: 'carrinho', revisar: false },
      { id: 2, icone: 'talheres', revisar: true },
    ]);
  });

  it('CAT-16/CAT-17: com o ícone casado ocupado e nenhum outro casando, recebe o primeiro livre e fica marcada', () => {
    const plano = planejarMigracaoIcones([cat(1, 'Transporte', 'transporte', 1), cat(2, 'Uber', 'transporte', 2)]);
    expect(plano).toEqual([
      { id: 1, icone: 'carro', revisar: false },
      { id: 2, icone: 'carrinho', revisar: true },
    ]);
  });

  it('CAT-16: uma chave desconhecida é tratada como sem ícone', () => {
    expect(planejarMigracaoIcones([cat(1, 'Pet', 'foguete', 1)])).toEqual([{ id: 1, icone: 'pata', revisar: false }]);
  });

  it('CAT-16: um segundo plano sobre o resultado do primeiro não muda nada', () => {
    const inicial = [
      cat(1, 'Mercado', 'mercado', 1),
      cat(2, 'Supermercado', 'mercado', 2),
      cat(3, 'Xyzw', null, 3),
      cat(4, 'Pet', null, 4),
    ];
    const primeiro = planejarMigracaoIcones(inicial);
    const aplicado = inicial.map((categoria) => {
      const linha = primeiro.find((item) => item.id === categoria.id)!;
      return { ...categoria, icone: linha.icone as string, iconeRevisar: linha.revisar };
    });
    expect(planejarMigracaoIcones(aplicado)).toEqual(primeiro);
    expect(primeiro.filter((linha) => linha.revisar).map((linha) => linha.id)).toEqual([2, 3]);
  });

  it('CAT-16: sem ícone livre (mais de 24 categorias ativas) o plano falha em vez de repetir ícone', () => {
    const categorias = Array.from({ length: 25 }, (_, i) => cat(i + 1, `Xyzw ${i}`, null, i + 1));
    expect(() => planejarMigracaoIcones(categorias)).toThrow('Mais de 24 categorias ativas: não há ícone livre.');
  });
});
