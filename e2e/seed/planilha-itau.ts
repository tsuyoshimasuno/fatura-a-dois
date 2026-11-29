import * as XLSX from 'xlsx';

// Monta uma planilha .xlsx no layout da fatura do Itaú que
// `server/ingestao/parse-planilha-itau.ts` lê: coluna 0 vazia, cabeçalho
// "Data | Lançamento | Parcelamento | Valor" e, em cada linha, titular, tipo
// e número mascarado do cartão nas colunas 7 a 9. Só para testes.

export type LinhaPlanilhaItau = {
  data: string; // DD/MM/AAAA
  estabelecimento: string;
  parcelamento?: string; // "Parcela 4 de 10"
  valorCentavos: number;
  nomeTitular: string;
  tipoCartao: string;
  numeroMascarado: string;
};

function valorItau(centavos: number): string {
  const sinal = centavos < 0 ? '-' : '';
  const abs = Math.abs(centavos);
  const reais = Math.floor(abs / 100).toLocaleString('en-US');
  return `R$ ${sinal}${reais}.${String(abs % 100).padStart(2, '0')}`;
}

export function planilhaItau(linhas: LinhaPlanilhaItau[]): Buffer {
  const aoa: string[][] = [
    ['', 'Fatura do cartão'],
    [''],
    ['', 'Data', 'Lançamento', 'Parcelamento', 'Valor', '', '', 'Titular', 'Cartão', 'Número'],
    ...linhas.map((l) => [
      '',
      l.data,
      l.estabelecimento,
      l.parcelamento ?? '',
      valorItau(l.valorCentavos),
      '',
      '',
      l.nomeTitular,
      l.tipoCartao,
      l.numeroMascarado,
    ]),
    [''],
    ['', 'Subtotal'],
  ];
  const livro = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(livro, XLSX.utils.aoa_to_sheet(aoa), 'Fatura');
  return XLSX.write(livro, { type: 'buffer', bookType: 'xlsx' }) as Buffer;
}
