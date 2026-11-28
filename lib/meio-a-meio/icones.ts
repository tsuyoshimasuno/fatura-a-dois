// Biblioteca fixa de 24 ícones (CAT-02) e a sugestão pelo nome (CAT-03 a
// CAT-06), portadas do protótipo vinculante `captures/meio-a-meio.html`:
// mesma ordem, mesmas palavras-chave, mesma regra de casamento.
export const ICONES = [
  { chave: 'carrinho', rotulo: 'carrinho', palavras: ['mercado', 'supermercado', 'feira', 'hortifruti', 'atacad', 'sacolao', 'acougue'] },
  { chave: 'talheres', rotulo: 'talheres', palavras: ['restaurante', 'comida', 'ifood', 'lanche', 'almoco', 'jantar', 'delivery', 'refeic', 'pizza', 'hamburg'] },
  { chave: 'cafe', rotulo: 'café', palavras: ['padaria', 'cafe', 'cafeteria', 'doce', 'confeitaria', 'padoca'] },
  { chave: 'casa', rotulo: 'casa', palavras: ['casa', 'moradia', 'aluguel', 'condominio', 'decor', 'moveis', 'lar', 'iptu'] },
  { chave: 'carro', rotulo: 'carro', palavras: ['transporte', 'uber', 'carro', 'taxi', '99', 'estacionamento', 'pedagio', 'onibus', 'metro', 'mobilidade'] },
  { chave: 'combustivel', rotulo: 'combustível', palavras: ['combustivel', 'gasolina', 'posto', 'etanol', 'diesel', 'abastec'] },
  { chave: 'coracao', rotulo: 'coração', palavras: ['saude', 'medic', 'consulta', 'hospital', 'plano de saude', 'dentista', 'exame', 'clinica', 'terapia'] },
  { chave: 'remedio', rotulo: 'remédio', palavras: ['farmacia', 'remedio', 'drogaria', 'drogasil', 'raia', 'vitamina'] },
  { chave: 'play', rotulo: 'play', palavras: ['lazer', 'cinema', 'streaming', 'netflix', 'show', 'entretenimento', 'jogo', 'game', 'passeio'] },
  { chave: 'musica', rotulo: 'música', palavras: ['musica', 'spotify', 'deezer', 'instrumento'] },
  { chave: 'camiseta', rotulo: 'camiseta', palavras: ['roupa', 'vestuario', 'moda', 'calcado', 'sapato', 'tenis'] },
  { chave: 'sacola', rotulo: 'sacola', palavras: ['compras', 'shopping', 'loja', 'eletronico', 'amazon', 'mercado livre', 'shopee'] },
  { chave: 'presente', rotulo: 'presente', palavras: ['presente', 'aniversario', 'natal', 'doacao', 'lembranca'] },
  { chave: 'aviao', rotulo: 'avião', palavras: ['viagem', 'ferias', 'hotel', 'passagem', 'turismo', 'aereo', 'hospedagem', 'airbnb'] },
  { chave: 'livro', rotulo: 'livro', palavras: ['educacao', 'escola', 'curso', 'livro', 'faculdade', 'estudo', 'mensalidade'] },
  { chave: 'celular', rotulo: 'celular', palavras: ['celular', 'telefone', 'telefonia', 'recarga'] },
  { chave: 'wifi', rotulo: 'wi-fi', palavras: ['internet', 'assinatura', 'tv', 'wifi', 'banda larga'] },
  { chave: 'raio', rotulo: 'raio', palavras: ['luz', 'energia', 'conta', 'agua', 'gas', 'utilidade', 'enel', 'sabesp'] },
  { chave: 'haltere', rotulo: 'haltere', palavras: ['academia', 'esporte', 'ginastica', 'treino', 'crossfit', 'pilates', 'smartfit'] },
  { chave: 'pata', rotulo: 'pata', palavras: ['pet', 'cachorro', 'gato', 'veterin', 'racao', 'petshop', 'banho e tosa'] },
  { chave: 'tesoura', rotulo: 'tesoura', palavras: ['beleza', 'cabelo', 'salao', 'barbearia', 'estetica', 'manicure', 'unha'] },
  { chave: 'chave', rotulo: 'chave', palavras: ['manutencao', 'reforma', 'conserto', 'servico', 'oficina', 'mecanico', 'encanador'] },
  { chave: 'guarda-chuva', rotulo: 'guarda-chuva', palavras: ['seguro', 'seguros', 'protecao'] },
  { chave: 'etiqueta', rotulo: 'etiqueta', palavras: ['outros', 'outro', 'diversos', 'geral', 'variados'] },
] as const;

export type Chave = (typeof ICONES)[number]['chave'];

export type Sugestao =
  | { tipo: 'sugerido'; icone: Chave }
  | { tipo: 'alternativa'; icone: Chave; ocupado: Chave; ocupadoPor: string }
  | { tipo: 'ocupado'; ocupado: Chave; ocupadoPor: string }
  | { tipo: 'nenhum' };

export function rotuloIcone(chave: Chave): string {
  return ICONES.find((icone) => icone.chave === chave)?.rotulo ?? chave;
}

function normalizar(texto: string): string {
  return texto.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();
}

// `usados`: ícone -> nome da categoria que já o tem. O primeiro ícone livre
// que casa vence; um casado ocupado antes dele vira a mensagem de CAT-04.
export function sugerirIcone(nome: string, usados: ReadonlyMap<Chave, string>): Sugestao {
  const n = normalizar(nome);
  let ocupado: Chave | null = null;

  for (const icone of ICONES) {
    const casa = icone.palavras.some((palavra) => n.includes(palavra) || (n.length >= 3 && palavra.startsWith(n)));
    if (!casa) continue;
    if (!usados.has(icone.chave)) {
      return ocupado
        ? { tipo: 'alternativa', icone: icone.chave, ocupado, ocupadoPor: usados.get(ocupado)! }
        : { tipo: 'sugerido', icone: icone.chave };
    }
    ocupado ??= icone.chave;
  }

  return ocupado ? { tipo: 'ocupado', ocupado, ocupadoPor: usados.get(ocupado)! } : { tipo: 'nenhum' };
}

export function mensagemSugestao(sugestao: Sugestao): string {
  switch (sugestao.tipo) {
    case 'sugerido':
      return `Sugerido pelo nome: ${rotuloIcone(sugestao.icone)}`;
    case 'alternativa':
      return `O ícone de ${rotuloIcone(sugestao.ocupado)} já é de ${sugestao.ocupadoPor}. Sugestão alternativa: ${rotuloIcone(sugestao.icone)}`;
    case 'ocupado':
      return `O ícone de ${rotuloIcone(sugestao.ocupado)} já é da categoria ${sugestao.ocupadoPor}. Escolha outro abaixo.`;
    case 'nenhum':
      return 'Nenhuma sugestão para esse nome. Escolha um ícone abaixo.';
  }
}

// As 7 chaves de ícone antigas e o ícone novo de cada uma (CAT-18).
export const CHAVE_LEGADA: Record<string, Chave> = {
  mercado: 'carrinho',
  transporte: 'carro',
  saude: 'coracao',
  lazer: 'play',
  moradia: 'casa',
  contas: 'raio',
  outro: 'etiqueta',
};

export type CategoriaParaMigrar = {
  id: number;
  nome: string;
  icone: string | null;
  iconeRevisar: boolean;
  createdAt: Date;
};

export type IconePlanejado = { id: number; icone: Chave; revisar: boolean };

function chaveValida(icone: string | null): Chave | null {
  if (icone === null) return null;
  if (Object.hasOwn(CHAVE_LEGADA, icone)) return CHAVE_LEGADA[icone];
  return ICONES.some((item) => item.chave === icone) ? (icone as Chave) : null;
}

// CAT-16/CAT-17: em ordem de criação, cada categoria ativa mantém seu ícone
// (chave antiga traduzida) se nenhuma anterior o tem. As demais (sem ícone,
// chave desconhecida ou ícone repetido) recebem a sugestão do nome, ou o
// primeiro ícone livre marcado para revisão. Um ícone que não muda mantém a
// marcação atual, então rodar de novo não muda nada.
export function planejarMigracaoIcones(categorias: readonly CategoriaParaMigrar[]): IconePlanejado[] {
  const ordenadas = [...categorias].sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime() || a.id - b.id);
  const usados = new Map<Chave, string>();
  const plano = new Map<number, IconePlanejado>();

  for (const categoria of ordenadas) {
    const chave = chaveValida(categoria.icone);
    if (chave === null || usados.has(chave)) continue;
    usados.set(chave, categoria.nome);
    plano.set(categoria.id, {
      id: categoria.id,
      icone: chave,
      revisar: chave === categoria.icone ? categoria.iconeRevisar : false,
    });
  }

  for (const categoria of ordenadas) {
    if (plano.has(categoria.id)) continue;
    const sugestao = sugerirIcone(categoria.nome, usados);
    let icone: Chave;
    let revisar = false;
    if (sugestao.tipo === 'sugerido' || sugestao.tipo === 'alternativa') {
      icone = sugestao.icone;
    } else {
      const livre = ICONES.find((item) => !usados.has(item.chave));
      if (!livre) throw new Error('Mais de 24 categorias ativas: não há ícone livre.');
      icone = livre.chave;
      revisar = true;
    }
    usados.set(icone, categoria.nome);
    plano.set(categoria.id, { id: categoria.id, icone, revisar });
  }

  return ordenadas.map((categoria) => plano.get(categoria.id)!);
}
