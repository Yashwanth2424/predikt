import type { ReactNode } from 'react';
import { useDialog } from '../hooks/useDialog';

interface Props {
  title: string;
  children: ReactNode;
  onClose: () => void;
}

export function Sheet({ title, children, onClose }: Props) {
  const dialog = useDialog();
  return (
    <dialog
      ref={dialog}
      tabIndex={-1}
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
          <button
            type="button"
            className="primary"
            onClick={() => dialog.current?.close()}
          >
            Close
          </button>
        </footer>
      </div>
    </dialog>
  );
}
