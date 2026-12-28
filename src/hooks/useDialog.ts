import { useEffect, useRef } from 'react';

// Opens a dialog. It gets the focus itself, because iPhones draw a thick frame
// around the first button otherwise.
export function useDialog() {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    dialog.current?.showModal();
    dialog.current?.focus();
  }, []);
  return dialog;
}
