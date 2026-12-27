import { useEffect, useRef } from 'react';

interface Props {
  question: string;
  detail?: string;
  answer: string;
  onYes: () => void;
  onNo: () => void;
}

export function Confirm({ question, detail, answer, onYes, onNo }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => dialog.current?.showModal(), []);
  return (
    <dialog ref={dialog} className="confirm" aria-label={question} onClose={onNo}>
      <h2>{question}</h2>
      {detail && <p>{detail}</p>}
      <button type="button" onClick={onNo}>
        Cancel
      </button>
      <button type="button" className="primary" onClick={onYes}>
        {answer}
      </button>
    </dialog>
  );
}
