import { useEffect, useRef } from "react";
import type { ReactNode } from "react";

interface BookingDialogProps {
  className: string;
  labelledBy: string;
  describedBy?: string;
  isBusy?: boolean;
  // Element to focus once the dialog opens; the browser's first focusable element otherwise
  initialFocus?: string;
  onRequestClose: () => void;
  children: ReactNode;
}

function isOutsideDialog(
  dialog: HTMLDialogElement,
  clientX: number,
  clientY: number,
): boolean {
  const bounds = dialog.getBoundingClientRect();

  return (
    clientX < bounds.left ||
    clientX > bounds.right ||
    clientY < bounds.top ||
    clientY > bounds.bottom
  );
}

// Modal shell shared by the booking dialogs: opens with showModal(), locks the career scroll,
// closes on Esc or a backdrop click (never while busy) and gives focus back on close.
export default function BookingDialog({
  className,
  labelledBy,
  describedBy,
  isBusy = false,
  initialFocus,
  onRequestClose,
  children,
}: BookingDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const backdropPointerRef = useRef(false);
  const busyRef = useRef(isBusy);
  const onRequestCloseRef = useRef(onRequestClose);
  const initialFocusRef = useRef(initialFocus);

  useEffect(() => {
    busyRef.current = isBusy;
    onRequestCloseRef.current = onRequestClose;
  }, [isBusy, onRequestClose]);

  useEffect(() => {
    const dialog = dialogRef.current;

    if (!dialog) return;

    const previousFocus =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    const scrollContainer = dialog.closest<HTMLElement>(
      ".mygm-layout__content",
    );
    const previousBodyOverflow = document.body.style.overflow;
    const previousContentOverflow = scrollContainer?.style.overflowY;

    document.body.style.overflow = "hidden";

    if (scrollContainer) {
      scrollContainer.style.overflowY = "hidden";
    }

    if (!dialog.open) {
      dialog.showModal();
    }

    if (initialFocusRef.current) {
      dialog.querySelector<HTMLElement>(initialFocusRef.current)?.focus();
    }

    return () => {
      if (dialog.open) {
        dialog.close();
      }

      document.body.style.overflow = previousBodyOverflow;

      if (scrollContainer) {
        scrollContainer.style.overflowY = previousContentOverflow ?? "";
      }

      if (previousFocus?.isConnected) {
        previousFocus.focus({ preventScroll: true });
      }
    };
  }, []);

  function requestClose() {
    if (busyRef.current) return;

    onRequestCloseRef.current();
  }

  return (
    <dialog
      ref={dialogRef}
      className={className}
      aria-labelledby={labelledBy}
      aria-describedby={describedBy}
      aria-busy={isBusy}
      onCancel={(event) => {
        event.preventDefault();
        // A nested dialog (the wrestler picker) handles its own Esc
        if (event.target === event.currentTarget) requestClose();
      }}
      onPointerDown={(event) => {
        backdropPointerRef.current =
          event.target === event.currentTarget &&
          isOutsideDialog(event.currentTarget, event.clientX, event.clientY);
      }}
      onPointerCancel={() => {
        backdropPointerRef.current = false;
      }}
      onClick={(event) => {
        const shouldClose =
          backdropPointerRef.current &&
          event.target === event.currentTarget &&
          isOutsideDialog(event.currentTarget, event.clientX, event.clientY);

        backdropPointerRef.current = false;

        if (shouldClose) requestClose();
      }}
    >
      {children}
    </dialog>
  );
}
