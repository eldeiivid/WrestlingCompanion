import { useEffect, useId, useRef, useState } from "react";
import type { FormEvent } from "react";
import { Check, CircleAlert, LoaderCircle } from "lucide-react";

import { useExtendContract } from "../../hooks/market/useExtendContract";

import type { ExtendContractResult } from "../../types/market/marketContracts.types";

import ContractModalHead from "./ContractModalHead";
import { formatShortTick, plural } from "../roster/profile/profileFormat";

interface ExtendContractModalProps {
  careerId: string;
  membershipId: string;
  wrestlerName: string;
  wrestlerImage?: string | null;
  currentTick: number;
  contractEndTick: number;
  financesEnabled: boolean;
  budgetAvailable: string;
  onClose: () => void;
  onExtended: (result: ExtendContractResult) => void;
}

const maxBigInt = 9223372036854775807n;

const currencyFormatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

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

export default function ExtendContractModal({
  careerId,
  membershipId,
  wrestlerName,
  wrestlerImage = null,
  currentTick,
  contractEndTick,
  financesEnabled,
  budgetAvailable,
  onClose,
  onExtended,
}: ExtendContractModalProps) {
  const headingId = useId();
  const descriptionId = useId();
  const readinessId = useId();
  const weeksErrorId = useId();
  const costErrorId = useId();
  const budgetErrorId = useId();

  const dialogRef = useRef<HTMLDialogElement>(null);
  const submittingRef = useRef(false);
  const mountedRef = useRef(false);
  const backdropPointerRef = useRef(false);

  const requestRef = useRef<{
    signature: string;
    id: string;
  } | null>(null);

  const [weeks, setWeeks] = useState("");
  const [cost, setCost] = useState("");

  const { isExtending, errorMessage, extend, clearError } = useExtendContract();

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

  const addedWeeks = /^\d+$/.test(weeks) ? Number(weeks) : NaN;

  const hasActiveContract = contractEndTick >= currentTick;

  const hasValidWeeks =
    Number.isSafeInteger(addedWeeks) &&
    addedWeeks >= 1 &&
    addedWeeks <= 2147483646 - contractEndTick;

  const newEndTick = hasValidWeeks ? contractEndTick + addedWeeks : null;

  const hasValidCost = /^\d+$/.test(cost) && BigInt(cost) <= maxBigInt;

  const exceedsBudget =
    financesEnabled && hasValidCost && BigInt(cost) > BigInt(budgetAvailable);

  const remainingWeeks = Math.max(0, contractEndTick - currentTick + 1);

  const canSubmit =
    hasActiveContract &&
    hasValidWeeks &&
    (!financesEnabled || (hasValidCost && !exceedsBudget));

  function requestClose() {
    if (submittingRef.current || isExtending) {
      return;
    }

    onClose();
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!canSubmit || submittingRef.current) {
      return;
    }

    submittingRef.current = true;

    try {
      const extensionCost = financesEnabled ? BigInt(cost).toString() : null;

      const signature = JSON.stringify({
        careerId,
        membershipId,
        addedWeeks,
        cost: extensionCost,
      });

      if (requestRef.current?.signature !== signature) {
        requestRef.current = {
          signature,
          id: crypto.randomUUID(),
        };
      }

      const result = await extend({
        careerId,
        membershipId,
        requestId: requestRef.current.id,
        addedWeeks,
        cost: extensionCost,
      });

      if (result && mountedRef.current) {
        onExtended(result);
      }
    } finally {
      submittingRef.current = false;
    }
  }

  return (
    <dialog
      ref={dialogRef}
      className="contract-modal"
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
        action="Extend contract"
        wrestlerName={wrestlerName}
        wrestlerImage={wrestlerImage}
        closeLabel="Close extension form"
        isBusy={isExtending}
        onClose={requestClose}
      />

      <form
        className="contract-modal__form"
        onSubmit={handleSubmit}
        aria-busy={isExtending}
      >
        <div className="contract-modal__scroll">
          <p id={descriptionId} className="contract-modal__intro">
            Add weeks to the current contract using the extension details shown
            in your game.
          </p>

          <dl className="contract-modal__facts" aria-label="Current contract">
            <div>
              <dt>Contract until</dt>
              <dd>{formatShortTick(contractEndTick)}</dd>
            </div>
            <div>
              <dt>Remaining</dt>
              <dd>{plural(remainingWeeks, "week")}</dd>
            </div>
          </dl>

          <fieldset className="contract-modal__fields" disabled={isExtending}>
            <legend className="contract-modal__legend">
              Extension details
            </legend>

            <label className="contract-modal__field">
              <span>Weeks to add</span>
              <span className="contract-modal__input">
                <input
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]+"
                  maxLength={10}
                  value={weeks}
                  required
                  autoFocus
                  placeholder="0"
                  aria-invalid={weeks !== "" && !hasValidWeeks}
                  aria-describedby={
                    weeks !== "" && !hasValidWeeks ? weeksErrorId : undefined
                  }
                  onChange={(event) => {
                    setWeeks(event.target.value);
                    clearError();
                  }}
                />
                <i aria-hidden="true">weeks</i>
              </span>
            </label>

            {financesEnabled && (
              <label className="contract-modal__field">
                <span>Extension cost</span>
                <span className="contract-modal__input">
                  <i aria-hidden="true">$</i>
                  <input
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]+"
                    maxLength={19}
                    value={cost}
                    required
                    placeholder="Cost from your game"
                    aria-invalid={
                      cost !== "" && (!hasValidCost || exceedsBudget)
                    }
                    aria-describedby={
                      cost !== "" && !hasValidCost
                        ? costErrorId
                        : exceedsBudget
                          ? budgetErrorId
                          : undefined
                    }
                    onChange={(event) => {
                      setCost(event.target.value);
                      clearError();
                    }}
                  />
                </span>
                <span className="contract-modal__hint">
                  Available budget:{" "}
                  {currencyFormatter.format(BigInt(budgetAvailable))}
                </span>
              </label>
            )}
          </fieldset>

          {!hasActiveContract && (
            <p className="contract-modal__error" role="alert">
              This contract has expired and cannot be extended.
            </p>
          )}

          {weeks !== "" && !hasValidWeeks && (
            <p className="contract-modal__error" role="alert" id={weeksErrorId}>
              Enter a valid extension of at least one week within the supported
              calendar.
            </p>
          )}

          {financesEnabled && cost !== "" && !hasValidCost && (
            <p className="contract-modal__error" role="alert" id={costErrorId}>
              Enter a whole extension cost between 0 and
              9,223,372,036,854,775,807.
            </p>
          )}

          {exceedsBudget && (
            <p
              className="contract-modal__error"
              role="alert"
              id={budgetErrorId}
            >
              The extension cost exceeds the available budget.
            </p>
          )}

          {newEndTick !== null && (
            <section className="contract-modal__receipt" aria-live="polite">
              <h3>After the extension</h3>
              <dl>
                <div>
                  <dt>Contract until</dt>
                  <dd>{formatShortTick(newEndTick)}</dd>
                </div>
                <div>
                  <dt>Added</dt>
                  <dd>+{plural(addedWeeks, "week")}</dd>
                </div>
                {financesEnabled && hasValidCost && (
                  <>
                    <div>
                      <dt>Extension cost</dt>
                      <dd>{currencyFormatter.format(BigInt(cost))}</dd>
                    </div>
                    <div className={exceedsBudget ? "is-over" : undefined}>
                      <dt>
                        {exceedsBudget ? "Over budget by" : "Budget after"}
                      </dt>
                      <dd>
                        {currencyFormatter.format(
                          exceedsBudget
                            ? BigInt(cost) - BigInt(budgetAvailable)
                            : BigInt(budgetAvailable) - BigInt(cost),
                        )}
                      </dd>
                    </div>
                  </>
                )}
              </dl>
            </section>
          )}

          {errorMessage && (
            <p className="contract-modal__error" role="alert">
              {errorMessage}
            </p>
          )}

          <p
            className={`contract-modal__ready${canSubmit ? " is-ready" : ""}`}
            id={readinessId}
          >
            {canSubmit ? (
              <Check size={16} aria-hidden="true" />
            ) : (
              <CircleAlert size={16} aria-hidden="true" />
            )}
            {isExtending
              ? "Extending this contract…"
              : !hasActiveContract
                ? "This contract has expired and cannot be extended."
                : !hasValidWeeks
                  ? "Enter the additional weeks to continue."
                  : financesEnabled && !hasValidCost
                    ? "Enter the extension cost. Use 0 if it is free."
                    : exceedsBudget
                      ? "Reduce the extension cost to fit your available budget."
                      : "Extension details are ready to confirm."}
          </p>
        </div>

        <footer className="contract-modal__actions">
          <button
            className="contract-modal__button"
            type="button"
            disabled={isExtending}
            onClick={requestClose}
          >
            Cancel
          </button>
          <button
            className="contract-modal__button is-primary"
            type="submit"
            disabled={!canSubmit || isExtending}
            aria-describedby={readinessId}
          >
            {isExtending && (
              <LoaderCircle
                className="contract-modal__spinner"
                size={17}
                aria-hidden="true"
              />
            )}
            {isExtending ? "Extending…" : "Extend contract"}
          </button>
        </footer>
      </form>
    </dialog>
  );
}
