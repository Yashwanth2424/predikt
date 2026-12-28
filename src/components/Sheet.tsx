import { useEffect, useRef, type ReactNode } from 'react';

interface Props {
  title: string;
  children: ReactNode;
  onClose: () => void;
}

export function Sheet({ title, children, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => dialog.current?.showModal(), []);
  return (
    <dialog
      ref={dialog}
      className="panel-sheet"
      aria-label={title}
      onClose={onClose}
      onClick={(event) => {
        if (event.target === dialog.current) dialog.current.close();
      }}
    >
      <div>
        <h2>{title}</h2>
        {children}
        <footer>
          {' '}
          <button
            type="button"
            className="primary"
            onClick={() => dialog.current?.close()}
          >
            Close
          </button>
        </footer>{' '}
      </div>
    </dialog>
  );
}
