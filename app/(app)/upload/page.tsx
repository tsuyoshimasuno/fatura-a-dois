'use client';

import Link from 'next/link';
import { useRef, useState, type DragEvent, type FormEvent } from 'react';
import { MESES } from '@/lib/meses';
import { processarUpload } from '@/server/ingestao/upload';

// Enviar fatura Meio a Meio (captures/enviar-fatura-claro.png,
// enviar-fatura-escuro.png): mês e ano, área para soltar a planilha .xlsx e
// "Enviar fatura". A importação é a de hoje (ENV-05).

const MENSAGEM_NAO_XLSX = 'Envie a planilha .xlsx exportada do Itaú.';

function ehXlsx(arquivo: File): boolean {
  return arquivo.name.toLowerCase().endsWith('.xlsx');
}

export default function UploadPage() {
  const agora = new Date();
  const anoAtual = agora.getFullYear();
  const anos = [anoAtual - 1, anoAtual, anoAtual + 1];
  const [mes, setMes] = useState(String(agora.getMonth() + 1));
  const [ano, setAno] = useState(String(anoAtual));
  const [arquivo, setArquivo] = useState<File | null>(null);
  const [arrastando, setArrastando] = useState(false);
  const [emVoo, setEmVoo] = useState(false);
  const [resultado, setResultado] = useState<{ ok: boolean; message: string } | null>(null);
  const [enviada, setEnviada] = useState<{ mes: string; ano: string } | null>(null);
  const campoArquivo = useRef<HTMLInputElement>(null);

  // ENV-03 e ENV-04: guarda a planilha .xlsx e mostra o nome; qualquer outro
  // arquivo é recusado.
  function receber(lista: FileList | null) {
    const escolhido = lista?.[0];
    if (!escolhido) return;
    if (!ehXlsx(escolhido)) {
      setResultado({ ok: false, message: MENSAGEM_NAO_XLSX });
      if (campoArquivo.current) campoArquivo.current.value = '';
      return;
    }
    setArquivo(escolhido);
    setResultado(null);
  }

  function soltar(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault();
    setArrastando(false);
    receber(event.dataTransfer.files);
  }

  async function enviar(event: FormEvent) {
    event.preventDefault();
    if (emVoo) return;
    if (!arquivo) {
      setResultado({ ok: false, message: MENSAGEM_NAO_XLSX });
      return;
    }
    const dados = new FormData();
    dados.set('competencia_mes', mes);
    dados.set('competencia_ano', ano);
    dados.set('arquivo', arquivo);
    setEmVoo(true);
    setResultado(null);
    try {
      const resposta = await processarUpload(dados);
      setResultado(resposta);
      if (resposta.ok) {
        setEnviada({ mes, ano });
        setArquivo(null);
        if (campoArquivo.current) campoArquivo.current.value = '';
      }
    } catch {
      setResultado({ ok: false, message: 'Falha inesperada ao enviar. Tente novamente.' });
    } finally {
      setEmVoo(false);
    }
  }

  return (
    <main className="mm-body mm-body--estreito">
      <div className="mm-ph">
        <div>
          <h1>Enviar fatura</h1>
          <p>A planilha .xlsx exportada do Itaú</p>
        </div>
      </div>

      <form className="mm-envio" onSubmit={enviar} noValidate>
        <div className="mm-fields">
          <label className="mm-field">
            Mês
            <span className="mm-field__v">
              <select value={mes} onChange={(e) => setMes(e.target.value)} disabled={emVoo}>
                {MESES.map((m) => (
                  <option key={m.value} value={m.value}>
                    {m.label}
                  </option>
                ))}
              </select>
            </span>
          </label>
          <label className="mm-field">
            Ano
            <span className="mm-field__v">
              <select value={ano} onChange={(e) => setAno(e.target.value)} disabled={emVoo}>
                {anos.map((a) => (
                  <option key={a} value={a}>
                    {a}
                  </option>
                ))}
              </select>
            </span>
          </label>
        </div>

        <label
          className={`mm-drop${arrastando ? ' mm-drop--sobre' : ''}`}
          onDragOver={(e) => {
            e.preventDefault();
            setArrastando(true);
          }}
          onDragLeave={() => setArrastando(false)}
          onDrop={soltar}
          data-drop=""
        >
          <input
            ref={campoArquivo}
            className="sr-only"
            type="file"
            accept=".xlsx"
            aria-label="Planilha da fatura (.xlsx)"
            disabled={emVoo}
            onChange={(e) => receber(e.target.files)}
          />
          {arquivo ? (
            <>
              <span className="mm-drop__file" data-arquivo="">
                <i aria-hidden="true" />
                {arquivo.name}
              </span>
              <span className="mm-mut">Arraste outra planilha para trocar</span>
            </>
          ) : (
            <>
              <span className="mm-drop__titulo">Arraste a planilha .xlsx aqui</span>
              <span className="mm-mut">ou clique para escolher o arquivo</span>
            </>
          )}
        </label>

        {resultado && (
          <p className={resultado.ok ? 'mm-envio__ok' : 'mm-erro'} role={resultado.ok ? 'status' : 'alert'}>
            {resultado.message}
          </p>
        )}
        {resultado?.ok && enviada && (
          <Link href={`/lancamentos?mes=${enviada.mes}&ano=${enviada.ano}`} className="mm-link">
            Ver gastos de {MESES.find((m) => m.value === enviada.mes)?.label ?? ''} de {enviada.ano} →
          </Link>
        )}

        <div className="mm-envio__acoes">
          <button type="submit" className="mm-btn mm-btn--k" disabled={emVoo}>
            {emVoo ? 'Enviando...' : 'Enviar fatura'}
          </button>
        </div>
      </form>
    </main>
  );
}
