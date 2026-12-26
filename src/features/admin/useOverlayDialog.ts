import { type KeyboardEvent, type MouseEvent, type SyntheticEvent, useEffect, useRef } from "react";

/**
 * A native modal dialog that starts below the bar and closes on a press beside its content.
 *
 * Spread onto the `<dialog>` itself, which is the dimmed area: whatever is drawn in it is a
 * child, so a click that reaches the element itself was beside all of them.
 */
export function useOverlayDialog({
  onClose,
  keys,
}: {
  readonly onClose: () => void;
  readonly keys: Readonly<Record<string, () => void>>;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    // Focus on the dialog, not on its first button: the arrow keys are for walking through.
    dialog?.focus();
    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = overflow;
      dialog?.close();
    };
  }, []);

  return {
    ref,
    tabIndex: -1,
    onCancel: (event: SyntheticEvent) => {
      event.preventDefault();
      onClose();
    },
    onClick: (event: MouseEvent) => {
      if (event.target === event.currentTarget) onClose();
    },
    onKeyDown: (event: KeyboardEvent) => {
      const act = keys[event.key];
      if (act === undefined) return;
      event.preventDefault();
      act();
    },
  };
}
