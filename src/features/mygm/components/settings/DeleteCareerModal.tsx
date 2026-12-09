import { useEffect, useId, useRef, useState } from "react";
import type { FormEvent } from "react";
import { LoaderCircle, X } from "lucide-react";

import CareerSetupArtwork from "../career-setup/CareerSetupArtwork";
import { useDeleteCareer } from "../../hooks/settings/useDeleteCareer";
import type { DeleteCareerResult } from "../../types/settings/careerSettings.types";

import "../market/ContractModal.scss";
import "./DeleteCareerModal.scss";

interface Props {
  careerId: string;
  careerName: string;
  brandLogoUrl: string | null;
  onClose: () => void;
  onDeleted: (result: DeleteCareerResult) => void;
}

const LOST_WITH_CAREER = [
  "Roster",
  "Contracts",
  "Shows and results",
  "Title history",
  "Rivalries",
  "News",
  "Budget and fans",
];

function isOutsideDialog(
  dialog: HTMLDialogElement,
  clientX: number,
  clientY: number,
): boolean {
  const rect = dialog.getBoundingClientRect();
  return (
    clientX < rect.left ||
    clientX > rect.right ||
    clientY < rect.top ||
    clientY > rect.bottom
  );
}

// Delete career (c-settings.html §5) in the danger frame of the contract dialogs: the save, what
// goes with it, and the name typed exactly to confirm
export default function DeleteCareerModal({
  careerId,
  careerName,
  brandLogoUrl,
  onClose,
  onDeleted,
}: Props) {
  const headingId = useId();
  const descriptionId = useId();
  const hintId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const backdropPointerRef = useRef(false);
  const submittingRef = useRef(false);
  const mountedRef = useRef(false);
  const callbacksRef = useRef({ onClose, onDeleted });
  const [confirmationName, setConfirmationName] = useState("");
  const { isDeleting, errorMessage, deleteCareer, clearError } =
    useDeleteCareer();
  const isConfirmed = careerName.length > 0 && confirmationName === careerName;

  useEffect(() => {
    callbacksRef.current = { onClose, onDeleted };
  }, [onClose, onDeleted]);

  useEffect(() => {
    const dialog = dialogRef.current;
    const previousFocus =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    const content = dialog?.closest<HTMLElement>(".mygm-layout__content");
    const overflow = document.body.style.overflow;
    const contentOverflow = content?.style.overflowY;

    mountedRef.current = true;
    document.body.style.overflow = "hidden";
    if (content) content.style.overflowY = "hidden";
    if (dialog && !dialog.open) dialog.showModal();
    // showModal() focuses the close button; start on the safe choice instead
    dialog?.querySelector<HTMLButtonElement>("[data-safe-choice]")?.focus();

    return () => {
      mountedRef.current = false;
      if (dialog?.open) dialog.close();
      document.body.style.overflow = overflow;
      if (content) content.style.overflowY = contentOverflow ?? "";
      if (previousFocus?.isConnected)
        previousFocus.focus({ preventScroll: true });
    };
  }, []);

  function close() {
    if (!submittingRef.current && !isDeleting) callbacksRef.current.onClose();
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!isConfirmed || submittingRef.current || isDeleting) return;

    submittingRef.current = true;
    try {
      const result = await deleteCareer({ careerId, confirmationName });
      if (result && mountedRef.current) callbacksRef.current.onDeleted(result);
    } finally {
      submittingRef.current = false;
    }
  }

  return (
    <dialog
      ref={dialogRef}
      className="contract-modal is-danger delete-career"
      aria-labelledby={headingId}
      aria-describedby={descriptionId}
      onCancel={(event) => {
        event.preventDefault();
        close();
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
        const clickedBackdrop =
          backdropPointerRef.current &&
          event.target === event.currentTarget &&
          isOutsideDialog(event.currentTarget, event.clientX, event.clientY);
        backdropPointerRef.current = false;
        if (clickedBackdrop) close();
      }}
    >
      <header className="contract-modal__head delete-career__head">
        <span className="contract-modal__handle" aria-hidden="true" />
        <h2 id={headingId}>
          <span>Danger zone</span>
          Delete career
        </h2>
        <button
          className="contract-modal__close"
          type="button"
          aria-label="Close deletion form"
          disabled={isDeleting}
          onClick={close}
        >
          <X size={20} aria-hidden="true" />
        </button>
      </header>

      <form
        className="contract-modal__form"
        onSubmit={submit}
        aria-busy={isDeleting}
      >
        <div className="contract-modal__scroll">
          <div className="delete-career__target">
            {brandLogoUrl && (
              <CareerSetupArtwork src={brandLogoUrl} fallback={null} />
            )}
            <b>{careerName}</b>
          </div>

          <p id={descriptionId} className="contract-modal__intro">
            This deletes the career for good, with everything on its record:
          </p>

          <ul className="delete-career__lost">
            {LOST_WITH_CAREER.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>

          <label className="contract-modal__field">
            <span>Type the career name to confirm</span>
            <span className="contract-modal__input">
              <input
                type="text"
                value={confirmationName}
                required
                disabled={isDeleting}
                autoComplete="off"
                autoCapitalize="none"
                spellCheck={false}
                aria-describedby={hintId}
                onChange={(event) => {
                  setConfirmationName(event.target.value);
                  clearError();
                }}
              />
            </span>
          </label>

          <p
            id={hintId}
            className={`contract-modal__hint${isConfirmed ? " delete-career__match" : ""}`}
          >
            {isConfirmed
              ? "Name matches."
              : "Exactly as shown, with the same capitals and spaces."}
          </p>

          {errorMessage && (
            <p className="contract-modal__error" role="alert">
              {errorMessage}
            </p>
          )}

          <p className="contract-modal__sr" role="status">
            {isDeleting ? "Deleting career. Please wait…" : ""}
          </p>
        </div>

        <footer className="contract-modal__actions">
          <button
            className="contract-modal__button"
            type="button"
            disabled={isDeleting}
            data-safe-choice
            onClick={close}
          >
            Keep career
          </button>
          <button
            className="contract-modal__button is-danger"
            type="submit"
            disabled={!isConfirmed || isDeleting}
          >
            {isDeleting && (
              <LoaderCircle
                className="contract-modal__spinner"
                size={17}
                aria-hidden="true"
              />
            )}
            {isDeleting ? "Deleting…" : "Delete permanently"}
          </button>
        </footer>
      </form>
    </dialog>
  );
}
