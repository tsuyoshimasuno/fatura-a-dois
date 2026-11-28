'use client';

import { useCallback, useEffect, useState, type ReactNode } from 'react';

// Aviso passageiro no rodapé da tela (TEMA-05, CAR-03, CAR-09): some sozinho
// depois de alguns segundos. Cada tela usa o próprio `useToast()` e
// renderiza o nó devolvido.
const DURACAO_MS = 6000;

export function useToast(): [ReactNode, (mensagem: string) => void] {
  const [mensagem, setMensagem] = useState<string | null>(null);
  // Muda a cada aviso, para reiniciar o tempo mesmo com a mesma mensagem.
  const [vez, setVez] = useState(0);

  useEffect(() => {
    if (!mensagem) return;
    const timer = setTimeout(() => setMensagem(null), DURACAO_MS);
    return () => clearTimeout(timer);
  }, [mensagem, vez]);

  const mostrar = useCallback((texto: string) => {
    setMensagem(texto);
    setVez((v) => v + 1);
  }, []);

  const no = mensagem ? (
    <div className="mm-toast" role="status">
      {mensagem}
    </div>
  ) : null;

  return [no, mostrar];
}
