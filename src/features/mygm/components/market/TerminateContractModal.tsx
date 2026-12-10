import { useEffect, useId, useRef, useState } from "react";
import type { FormEvent } from "react";
import { LoaderCircle, TriangleAlert } from "lucide-react";

import { useTerminateContract } from "../../hooks/market/useTerminateContract";

import type { TerminateContractResult } from "../../types/market/marketContracts.types";

import ContractModalHead from "./ContractModalHead";

interface TerminateContractModalProps {
  careerId: string;
  membershipId: string;
  wrestlerName: string;
  wrestlerImage?: string | null;
  hasChampionships: boolean;
  hasActiveRivalries: boolean;
  onClose: () => void;
  onTerminated: (result: TerminateContractResult) => void;
}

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

export default function TerminateContractModal({
  careerId,
  membershipId,
  wrestlerName,
  wrestlerImage = null,
  hasChampionships,
  hasActiveRivalries,
  onClose,
  onTerminated,
}: TerminateContractModalProps) {
  const headingId = useId();
  const descriptionId = useId();
  const consequencesId = useId();

  const dialogRef = useRef<HTMLDialogElement>(null);
  const submittingRef = useRef(false);
  const mountedRef = useRef(false);
  const backdropPointerRef = useRef(false);

  const [requestId] = useState(() => crypto.randomUUID());

  const { isTerminating, errorMessage, terminate } = useTerminateContract();

  useEffect(() => {
    const dialog = dialogRef.current;

    if (!dialog) {
      return;
    }

    mountedRef.current = true;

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

    return () => {
      mountedRef.current = false;

      if (dialog.open) {
        dialog.close();
      }

      document.body.style.overflow = previousBodyOverflow;

      if (scrollContainer) {
        scrollContainer.style.overflowY = previousContentOverflow ?? "";
      }

      if (previousFocus?.isConnected) {
        previousFocus.focus();
      }
    };
  }, []);

  function requestClose() {
    if (submittingRef.current || isTerminating) {
      return;
    }

    onClose();
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (submittingRef.current) {
      return;
    }

    submittingRef.current = true;

    try {
      const result = await terminate({
        careerId,
        membershipId,
        requestId,
      });

      if (result && mountedRef.current) {
        onTerminated(result);
      }
    } finally {
      submittingRef.current = false;
    }
  }

  return (
    <dialog
      ref={dialogRef}
      className="contract-modal is-danger"
      aria-labelledby={headingId}
      aria-describedby={descriptionId}
      onCancel={(event) => {
        event.preventDefault();
        requestClose();
      }}
      onPointerDown={(event) => {
        backdropPointerRef.current =
          event.target === event.currentTarget &&
          isOutsideDialog(event.currentTarget, event.clientX, event.clientY);
      }}
      onClick={(event) => {
        const clickedBackdrop =
          backdropPointerRef.current &&
          event.target === event.currentTarget &&
          isOutsideDialog(event.currentTarget, event.clientX, event.clientY);

        backdropPointerRef.current = false;

        if (clickedBackdrop) {
          requestClose();
        }
      }}
    >
      <ContractModalHead
        headingId={headingId}
        action="Release wrestler"
        wrestlerName={wrestlerName}
        wrestlerImage={wrestlerImage}
        closeLabel="Close release form"
        isBusy={isTerminating}
        onClose={requestClose}
      />

      <form
        className="contract-modal__form"
        onSubmit={handleSubmit}
        aria-busy={isTerminating}
      >
        <div className="contract-modal__scroll" id={consequencesId}>
          <p id={descriptionId} className="contract-modal__intro">
            End {wrestlerName}&apos;s current contract and release them from
            your roster.
          </p>

          {(hasChampionships || hasActiveRivalries) && (
            <section className="contract-modal__warning">
              <h3>
                <TriangleAlert size={17} aria-hidden="true" />
                Titles and rivalries
              </h3>
              <ul>
                {hasChampionships && (
                  <li>
                    All currently held championships will become vacant,
                    including the entire championship for shared titles.
                  </li>
                )}
                {hasActiveRivalries && (
                  <li>Active rivalries will become inactive.</li>
                )}
              </ul>
            </section>
          )}

          <section aria-label="What will change">
            <ul className="contract-modal__impact">
              <li>The wrestler will become available in the market.</li>
              <li>Career statistics and history will be preserved.</li>
              <li>There is no termination cost or refund.</li>
            </ul>
          </section>

          <p className="contract-modal__notice">
            Wrestlers booked in pending shows must be removed from their
            matches, promos and interferences before their contract can end.
          </p>

          {errorMessage && (
            <p className="contract-modal__error" role="alert">
              {errorMessage}
            </p>
          )}
        </div>

        <footer className="contract-modal__actions">
          <button
            className="contract-modal__button"
            type="button"
            disabled={isTerminating}
            autoFocus
            onClick={requestClose}
          >
            Keep contract
          </button>
          <button
            className="contract-modal__button is-danger"
            type="submit"
            disabled={isTerminating}
            aria-describedby={consequencesId}
          >
            {isTerminating && (
              <LoaderCircle
                className="contract-modal__spinner"
                size={17}
                aria-hidden="true"
              />
            )}
            {isTerminating ? "Releasing…" : "Release"}
          </button>
        </footer>
      </form>
    </dialog>
  );
}
