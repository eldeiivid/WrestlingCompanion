import { useEffect, useId, useRef, useState } from "react";
import type { FormEvent } from "react";
import { Check, CircleAlert, LoaderCircle } from "lucide-react";

import { useSignWrestler } from "../../hooks/market/useSignWrestler";

import type {
  SigningWrestlerReference,
  SignWrestlerResult,
} from "../../types/market/marketContracts.types";

import ContractModalHead from "./ContractModalHead";
import { formatShortTick } from "../roster/profile/profileFormat";

interface SignWrestlerModalProps {
  careerId: string;
  wrestler: SigningWrestlerReference;
  wrestlerName: string;
  wrestlerImage?: string | null;
  currentTick: number;
  financesEnabled: boolean;
  budgetAvailable: string;
  onClose: () => void;
  onSigned: (result: SignWrestlerResult) => void;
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

export default function SignWrestlerModal({
  careerId,
  wrestler,
  wrestlerName,
  wrestlerImage = null,
  currentTick,
  financesEnabled,
  budgetAvailable,
  onClose,
  onSigned,
}: SignWrestlerModalProps) {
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

  const { isSigning, errorMessage, sign, clearError } = useSignWrestler();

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

  const contractWeeks = /^\d+$/.test(weeks) ? Number(weeks) : NaN;

  const hasValidWeeks =
    Number.isSafeInteger(contractWeeks) &&
    contractWeeks >= 1 &&
    contractWeeks <= 2147483646 - currentTick + 1;

  const endTick = hasValidWeeks ? currentTick + contractWeeks - 1 : null;

  const hasValidCost = /^\d+$/.test(cost) && BigInt(cost) <= maxBigInt;

  const exceedsBudget =
    financesEnabled && hasValidCost && BigInt(cost) > BigInt(budgetAvailable);

  const canSubmit =
    hasValidWeeks && (!financesEnabled || (hasValidCost && !exceedsBudget));

  function requestClose() {
    if (submittingRef.current || isSigning) {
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
      const signingCost = financesEnabled ? BigInt(cost).toString() : null;

      const signature = JSON.stringify({
        careerId,
        wrestler,
        contractWeeks,
        cost: signingCost,
      });

      if (requestRef.current?.signature !== signature) {
        requestRef.current = {
          signature,
          id: crypto.randomUUID(),
        };
      }

      const result = await sign({
        careerId,
        requestId: requestRef.current.id,
        wrestler,
        contractWeeks,
        cost: signingCost,
      });

      if (result && mountedRef.current) {
        onSigned(result);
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
        action="Sign wrestler"
        wrestlerName={wrestlerName}
        wrestlerImage={wrestlerImage}
        closeLabel="Close signing form"
        isBusy={isSigning}
        onClose={requestClose}
      />

      <form
        className="contract-modal__form"
        onSubmit={handleSubmit}
        aria-busy={isSigning}
      >
        <div className="contract-modal__scroll">
          <p id={descriptionId} className="contract-modal__intro">
            Enter the contract details shown in your game. The contract starts
            this week.
          </p>

          <fieldset className="contract-modal__fields" disabled={isSigning}>
            <legend className="contract-modal__legend">Contract details</legend>

            <label className="contract-modal__field">
              <span>Contract length</span>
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
                <span>Signing cost</span>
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

          {weeks !== "" && !hasValidWeeks && (
            <p className="contract-modal__error" role="alert" id={weeksErrorId}>
              Enter a valid contract length of at least one week.
            </p>
          )}

          {financesEnabled && cost !== "" && !hasValidCost && (
            <p className="contract-modal__error" role="alert" id={costErrorId}>
              Enter a whole signing cost between 0 and
              9,223,372,036,854,775,807.
            </p>
          )}

          {exceedsBudget && (
            <p
              className="contract-modal__error"
              role="alert"
              id={budgetErrorId}
            >
              The signing cost exceeds the available budget.
            </p>
          )}

          {endTick !== null && (
            <section className="contract-modal__receipt" aria-live="polite">
              <h3>Contract summary</h3>
              <dl>
                <div>
                  <dt>Starts</dt>
                  <dd>{formatShortTick(currentTick)}</dd>
                </div>
                <div>
                  <dt>Contract until</dt>
                  <dd>{formatShortTick(endTick)}</dd>
                </div>
                {financesEnabled && hasValidCost && (
                  <>
                    <div>
                      <dt>Signing cost</dt>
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
            {isSigning
              ? "Signing this wrestler…"
              : !hasValidWeeks
                ? "Enter a valid contract length to continue."
                : financesEnabled && !hasValidCost
                  ? "Enter the signing cost from your game. Use 0 if it is free."
                  : exceedsBudget
                    ? "Reduce the signing cost to fit your available budget."
                    : "Contract details are ready. Confirm to add this wrestler to your roster."}
          </p>
        </div>

        <footer className="contract-modal__actions">
          <button
            className="contract-modal__button"
            type="button"
            disabled={isSigning}
            onClick={requestClose}
          >
            Cancel
          </button>
          <button
            className="contract-modal__button is-primary"
            type="submit"
            disabled={!canSubmit || isSigning}
            aria-describedby={readinessId}
          >
            {isSigning && (
              <LoaderCircle
                className="contract-modal__spinner"
                size={17}
                aria-hidden="true"
              />
            )}
            {isSigning ? "Signing…" : "Sign wrestler"}
          </button>
        </footer>
      </form>
    </dialog>
  );
}
