import { useDialog } from '../hooks/useDialog';

interface Props {
  question: string;
  detail?: string;
  answer: string;
  cancel?: string;
  onYes: () => void;
  onNo: () => void;
}

export function Confirm({
  question,
  detail,
  answer,
  cancel = 'Cancel',
  onYes,
  onNo,
}: Props) {
  const dialog = useDialog();
  return (
    <dialog
      tabIndex={-1}
      ref={dialog}
      className="confirm"
      aria-label={question}
      onClose={onNo}
    >
      <div>
        <h2>{question}</h2>
        {detail && <p>{detail}</p>}
        <button type="button" onClick={onNo}>
          {cancel}
        </button>
        <button type="button" className="primary" onClick={onYes}>
          {answer}
        </button>
      </div>
    </dialog>
  );
}
