import { useEffect, useId, useRef, useState } from "react";
import type { FormEvent } from "react";
import { ArrowRight, LoaderCircle, X } from "lucide-react";

import { adjustResource } from "../../services/resources/resourcesService";
import {
  formatResource,
  formatResourceWeek,
  getResourceAdjustment,
} from "../../rules/resources/resourceRules";
import type { MyGmResource } from "../../types/resources/resources.types";

import "../market/ContractModal.scss";
import "./ResourceAdjustmentModal.scss";

interface Props {
  careerId: string;
  resource: MyGmResource;
  total: string;
  currentTick: number;
  onClose: () => void;
  onSaved: () => void;
}

function isOutsideDialog(
  dialog: HTMLDialogElement,
  clientX: number,
  clientY: number,
) {
  const rect = dialog.getBoundingClientRect();
  return (
    clientX < rect.left ||
    clientX > rect.right ||
    clientY < rect.top ||
    clientY > rect.bottom
  );
}

// Manual correction (c-budget.html §5), in the frame of the contract dialogs: add or subtract,
// the amount, a reason, and the total before and after
export default function ResourceAdjustmentModal({
  careerId,
  resource,
  total,
  currentTick,
  onClose,
  onSaved,
}: Props) {
  const headingId = useId();
  const hintId = useId();
  const amountErrorId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const backdropPointerRef = useRef(false);
  const submitting = useRef(false);
  const mounted = useRef(false);
  const request = useRef<{ signature: string; id: string } | null>(null);
  const [direction, setDirection] = useState<"add" | "subtract">("add");
  const [amount, setAmount] = useState("");
  const [reason, setReason] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const adjustment = getResourceAdjustment(amount, direction, total);
  const validReason = reason.trim().length >= 1 && reason.trim().length <= 500;
  const money = resource === "money";
  const amountInvalid = amount !== "" && !adjustment;

  useEffect(() => {
    const dialog = dialogRef.current;
    const previousFocus =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    const content = dialog?.closest<HTMLElement>(".mygm-layout__content");
    const overflow = document.body.style.overflow;
    const contentOverflow = content?.style.overflowY;
    mounted.current = true;
    document.body.style.overflow = "hidden";
    if (content) content.style.overflowY = "hidden";
    if (dialog && !dialog.open) dialog.showModal();
    return () => {
      mounted.current = false;
      if (dialog?.open) dialog.close();
      document.body.style.overflow = overflow;
      if (content) content.style.overflowY = contentOverflow ?? "";
      if (previousFocus?.isConnected)
        previousFocus.focus({ preventScroll: true });
    };
  }, []);

  function close() {
    if (!submitting.current) onClose();
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current || !adjustment || !validReason) return;
    submitting.current = true;
    setSaving(true);
    setError("");
    const canonicalReason = reason.trim();
    const signature = JSON.stringify([
      careerId,
      resource,
      adjustment.amount,
      canonicalReason,
    ]);
    if (request.current?.signature !== signature)
      request.current = { signature, id: crypto.randomUUID() };
    try {
      await adjustResource(
        careerId,
        resource,
        adjustment.amount,
        canonicalReason,
        request.current.id,
      );
      if (mounted.current) onSaved();
    } catch (cause) {
      if (mounted.current)
        setError(
          cause instanceof Error
            ? cause.message
            : "The adjustment could not be recorded.",
        );
    } finally {
      submitting.current = false;
      if (mounted.current) setSaving(false);
    }
  }

  return (
    <dialog
      ref={dialogRef}
      className="contract-modal resource-adjustment"
      aria-labelledby={headingId}
      aria-describedby={hintId}
      onCancel={(event) => {
        event.preventDefault();
        close();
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
        if (clickedBackdrop) close();
      }}
    >
      <header className="contract-modal__head resource-adjustment__head">
        <span className="contract-modal__handle" aria-hidden="true" />
        <h2 id={headingId}>
          <span>
            {money ? "Budget" : "Fans"} · {formatResourceWeek(currentTick)}
          </span>
          Record adjustment
        </h2>
        <button
          className="contract-modal__close"
          type="button"
          aria-label="Close adjustment form"
          disabled={saving}
          onClick={close}
        >
          <X size={20} aria-hidden="true" />
        </button>
      </header>

      <form
        className="contract-modal__form"
        onSubmit={submit}
        aria-busy={saving}
      >
        <div className="contract-modal__scroll">
          <p id={hintId} className="contract-modal__intro">
            For corrections the game made that the app didn't record. Show
            results and contracts are already on the record.
          </p>

          <fieldset className="resource-adjustment__fields" disabled={saving}>
            <legend className="contract-modal__legend">
              Adjustment details
            </legend>

            <div
              className="resource-adjustment__direction"
              role="group"
              aria-label="Action"
            >
              {(["add", "subtract"] as const).map((value) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={direction === value}
                  onClick={() => {
                    setDirection(value);
                    setError("");
                  }}
                >
                  {value === "add" ? "Add" : "Subtract"}{" "}
                  {money ? "money" : "fans"}
                </button>
              ))}
            </div>

            <label className="contract-modal__field">
              <span>Amount</span>
              <span className="contract-modal__input resource-adjustment__amount">
                {money && <i aria-hidden="true">$</i>}
                <input
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]+"
                  maxLength={19}
                  required
                  autoFocus
                  autoComplete="off"
                  value={amount}
                  placeholder="0"
                  aria-invalid={amountInvalid}
                  aria-describedby={amountInvalid ? amountErrorId : undefined}
                  onChange={(event) => {
                    setAmount(event.target.value);
                    setError("");
                  }}
                />
              </span>
            </label>

            <label className="contract-modal__field">
              <span>Reason</span>
              <textarea
                className="resource-adjustment__reason"
                required
                maxLength={500}
                rows={3}
                value={reason}
                placeholder="What happened in the game?"
                onChange={(event) => {
                  setReason(event.target.value);
                  setError("");
                }}
              />
            </label>
          </fieldset>

          {amountInvalid && (
            <p
              className="contract-modal__error"
              role="alert"
              id={amountErrorId}
            >
              Enter a positive whole amount that keeps the total at zero or
              above and within the supported range.
            </p>
          )}

          <dl className="resource-adjustment__preview" aria-live="polite">
            <div>
              <dt>Now</dt>
              <dd>{formatResource(total, resource)}</dd>
            </div>
            <ArrowRight size={20} aria-hidden="true" />
            <div>
              <dt>After</dt>
              <dd
                className={
                  adjustment ? (direction === "add" ? "up" : "down") : undefined
                }
              >
                {adjustment ? formatResource(adjustment.total, resource) : "—"}
              </dd>
            </div>
          </dl>

          <p className="contract-modal__notice">
            The final amount is checked against your latest total when saved.
            Adjustments stay in the history: to undo one, record another in the
            opposite direction.
          </p>

          {error && (
            <p className="contract-modal__error" role="alert">
              {error}
            </p>
          )}
        </div>

        <footer className="contract-modal__actions">
          <button
            className="contract-modal__button"
            type="button"
            disabled={saving}
            onClick={close}
          >
            Cancel
          </button>
          <button
            className="contract-modal__button is-primary"
            type="submit"
            disabled={saving || !adjustment || !validReason}
          >
            {saving && (
              <LoaderCircle
                className="contract-modal__spinner"
                size={17}
                aria-hidden="true"
              />
            )}
            {saving ? "Recording…" : "Record adjustment"}
          </button>
        </footer>
      </form>
    </dialog>
  );
}
