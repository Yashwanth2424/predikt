interface Props {
  question: string;
  answer: string;
  onYes: () => void;
  onNo: () => void;
}

export const Confirm = ({ question, answer, onYes, onNo }: Props) => (
  <div className="confirm" role="alertdialog" aria-label={question}>
    <p>{question}</p>
    <button type="button" onClick={onNo}>
      No
    </button>
    <button type="button" className="primary" onClick={onYes}>
      {answer}
    </button>
  </div>
);
