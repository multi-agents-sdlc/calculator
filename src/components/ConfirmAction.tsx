import { useEffect, useRef, useState } from 'react';

export interface ConfirmActionProps {
  /** Rótulo do botão inicial, por exemplo "Apagar antigos". */
  readonly label: string;
  /** Pergunta mostrada na confirmação, usada também como nome acessível do grupo. */
  readonly question: string;
  /** Rótulo do botão que executa a ação destrutiva. */
  readonly confirmLabel: string;
  readonly onConfirm: () => void;
}

/**
 * Ação destrutiva em dois passos, sem `window.confirm`: evita bloqueio do
 * browser, mantém o foco dentro da zona da ação e funciona com teclado.
 */
export function ConfirmAction({ label, question, confirmLabel, onConfirm }: ConfirmActionProps) {
  const [isConfirming, setIsConfirming] = useState(false);
  const confirmButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (isConfirming) {
      confirmButtonRef.current?.focus();
    }
  }, [isConfirming]);

  if (!isConfirming) {
    return (
      <button type="button" className="button button--ghost" onClick={() => setIsConfirming(true)}>
        {label}
      </button>
    );
  }

  return (
    <div className="confirm" role="group" aria-label={question}>
      <p className="confirm__question">{question}</p>
      <button
        ref={confirmButtonRef}
        type="button"
        className="button button--danger"
        onClick={() => {
          setIsConfirming(false);
          onConfirm();
        }}
      >
        {confirmLabel}
      </button>
      <button type="button" className="button button--ghost" onClick={() => setIsConfirming(false)}>
        Cancelar
      </button>
    </div>
  );
}
