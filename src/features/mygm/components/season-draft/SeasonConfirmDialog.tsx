import { useEffect, useId, useRef } from "react";
import { Banknote, Check, Crown, LoaderCircle, X } from "lucide-react";

import type { SeasonDraftReviewData } from "../../types/season-draft/seasonDraftReview.types";

import "../market/ContractModal.scss";
import "./SeasonConfirmDialog.scss";

interface SeasonConfirmDialogProps {
  review: SeasonDraftReviewData;
  finalCount: number;
  isConfirming: boolean;
  errorMessage: string;
  onConfirm: () => void;
  onClose: () => void;
}

const numberFormatter = new Intl.NumberFormat("en-US");
const moneyFormatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

function isOutsideDialog(dialog: HTMLDialogElement, clientX: number, clientY: number) {
  const rect = dialog.getBoundingClientRect();
  return (
    clientX < rect.left ||
    clientX > rect.right ||
    clientY < rect.top ||
    clientY > rect.bottom
  );
}

// "Start Season N?" (c-season.html) in the contract dialog frame: what the confirmation does
// before it closes the season. Bottom sheet on phones.
export default function SeasonConfirmDialog({
  review,
  finalCount,
  isConfirming,
  errorMessage,
  onConfirm,
  onClose,
}: SeasonConfirmDialogProps) {
  const headingId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const backdropPointerRef = useRef(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const previousFocus =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const scrollContainer = dialog.closest<HTMLElement>(".mygm-layout__content");
    const previousBodyOverflow = document.body.style.overflow;
    const previousContentOverflow = scrollContainer?.style.overflowY;

    document.body.style.overflow = "hidden";
    if (scrollContainer) scrollContainer.style.overflowY = "hidden";
    if (!dialog.open) dialog.showModal();

    return () => {
      if (dialog.open) dialog.close();
      document.body.style.overflow = previousBodyOverflow;
      if (scrollContainer) scrollContainer.style.overflowY = previousContentOverflow ?? "";
      if (previousFocus?.isConnected) previousFocus.focus();
    };
  }, []);

  const { from_season: from, to_season: to } = review.transition;
  const vacated = review.championships.filter((title) => title.will_vacate);
  const ending = review.rivalries.filter((rivalry) => rivalry.will_end).length;
  const balances = [
    review.finances_enabled && review.starting_money !== null
      ? moneyFormatter.format(BigInt(review.starting_money))
      : null,
    review.fans_enabled && review.starting_fans !== null
      ? `${numberFormatter.format(BigInt(review.starting_fans))} fans`
      : null,
  ].filter((value): value is string => value !== null);

  return (
    <dialog
      ref={dialogRef}
      className="contract-modal season-confirm"
      aria-labelledby={headingId}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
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
        if (clickedBackdrop) onClose();
      }}
    >
      <header className="contract-modal__head season-confirm__head">
        <span className="contract-modal__handle" aria-hidden="true" />
        <h2 id={headingId}>
          <span>
            Season {from} → Season {to}
          </span>
          Start Season {to}?
        </h2>
        <button
          className="contract-modal__close"
          type="button"
          aria-label="Close"
          disabled={isConfirming}
          onClick={onClose}
        >
          <X size={20} aria-hidden="true" />
        </button>
      </header>

      <div className="contract-modal__form">
        <div className="contract-modal__scroll">
          <ul className="season-confirm__list">
            <li>
              <Check size={18} aria-hidden="true" />
              <span>
                <b>
                  {finalCount} {finalCount === 1 ? "wrestler signs" : "wrestlers sign"}
                </b>{" "}
                new Season {to} contracts.
              </span>
            </li>
            <li>
              <Check size={18} aria-hidden="true" />
              <span>Season {from} contracts close; weeks left don&apos;t carry over.</span>
            </li>
            {vacated.length > 0 && (
              <li>
                <Crown size={18} aria-hidden="true" />
                <span>
                  <b>{vacated.map((title) => title.name).join(", ")}</b>{" "}
                  {vacated.length === 1 ? "becomes" : "become"} vacant.
                </span>
              </li>
            )}
            {ending > 0 && (
              <li>
                <Check size={18} aria-hidden="true" />
                <span>
                  <b>
                    {ending} {ending === 1 ? "rivalry ends" : "rivalries end"}
                  </b>
                  .
                </span>
              </li>
            )}
            {balances.length > 0 && (
              <li>
                <Banknote size={18} aria-hidden="true" />
                <span>
                  Starting {balances.length === 1 ? "balance" : "balances"}:{" "}
                  <b>{balances.join(" and ")}</b>.
                </span>
              </li>
            )}
          </ul>

          <p className="contract-modal__notice">
            Season {from} stays in your history, record book and title lineages.
          </p>

          {errorMessage && (
            <p className="contract-modal__error" role="alert">
              {errorMessage}
            </p>
          )}

          <p className="contract-modal__sr" role="status">
            {isConfirming ? `Starting Season ${to}. Please wait…` : ""}
          </p>
        </div>

        <footer className="contract-modal__actions">
          <button
            className="contract-modal__button"
            type="button"
            disabled={isConfirming}
            onClick={onClose}
          >
            Not yet
          </button>
          <button
            className="contract-modal__button is-primary"
            type="button"
            disabled={isConfirming}
            onClick={onConfirm}
          >
            {isConfirming && (
              <LoaderCircle className="contract-modal__spinner" size={17} aria-hidden="true" />
            )}
            {isConfirming ? "Starting…" : `Start Season ${to}`}
          </button>
        </footer>
      </div>
    </dialog>
  );
}
