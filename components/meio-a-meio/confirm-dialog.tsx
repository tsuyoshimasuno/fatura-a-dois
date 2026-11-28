'use client';

import { useEffect, useRef } from 'react';

type ConfirmDialogProps = {
  aberto: boolean;
  titulo: string;
  mensagem: string;
  confirmar: string;
  emVoo?: boolean;
  onConfirmar: () => void;
  onCancelar: () => void;
};

// Pergunta de confirmação antes de uma ação que mexe em muitos dados (CAR-06).
// Usa o <dialog> nativo: foco preso no diálogo e Esc cancela.
export function ConfirmDialog({ aberto, titulo, mensagem, confirmar, emVoo, onConfirmar, onCancelar }: ConfirmDialogProps) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialogo = ref.current;
    if (!dialogo) return;
    if (aberto && !dialogo.open) dialogo.showModal();
    if (!aberto && dialogo.open) dialogo.close();
  }, [aberto]);

  return (
    <dialog
      ref={ref}
      className="mm-dialog"
      role="alertdialog"
      aria-labelledby="mm-dialog-titulo"
      aria-describedby="mm-dialog-mensagem"
      onCancel={(e) => {
        e.preventDefault();
        onCancelar();
      }}
    >
      <h2 id="mm-dialog-titulo">{titulo}</h2>
      <p id="mm-dialog-mensagem">{mensagem}</p>
      <div className="mm-dialog__acoes">
        <button type="button" className="mm-btn mm-btn--g" onClick={onCancelar} disabled={emVoo}>
          Cancelar
        </button>
        <button type="button" className="mm-btn mm-btn--k" onClick={onConfirmar} disabled={emVoo}>
          {confirmar}
        </button>
      </div>
    </dialog>
  );
}
