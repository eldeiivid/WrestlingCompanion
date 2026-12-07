import { useEffect, useId, useRef, useState } from "react";
import type { FormEvent } from "react";
import { X } from "lucide-react";
import { adjustResource } from "../../services/resources/resourcesService";
import {
  formatResource,
  formatResourceWeek,
  getResourceAdjustment,
} from "../../rules/resources/resourceRules";
import type { MyGmResource } from "../../types/resources/resources.types";

interface Props {
  careerId: string;
  resource: MyGmResource;
  total: string;
  currentTick: number;
  onClose: () => void;
  onSaved: () => void;
}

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
  const dialogRef = useRef<HTMLDialogElement>(null);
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
    dialog?.showModal();
    return () => {
      mounted.current = false;
      dialog?.close();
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
      className="resource-adjustment"
      aria-labelledby={headingId}
      aria-describedby={hintId}
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
    >
      <header>
        <div>
          <p>
            {resource === "money" ? "Budget" : "Fans"} ·{" "}
            {formatResourceWeek(currentTick)}
          </p>
          <h2 id={headingId}>Record adjustment</h2>
        </div>
        <button
          type="button"
          aria-label="Close adjustment form"
          disabled={saving}
          onClick={close}
        >
          <X size={20} aria-hidden="true" />
        </button>
      </header>
      <form onSubmit={submit} aria-busy={saving}>
        <div className="resource-adjustment__body">
          <p id={hintId}>
            Record a manual correction for the current week. Show results and
            contract costs are already recorded automatically.
          </p>
          <fieldset disabled={saving}>
            <legend className="resource-screen__sr-only">
              Adjustment details
            </legend>
            <label>
              Action
              <select
                value={direction}
                onChange={(event) => {
                  setDirection(event.target.value as "add" | "subtract");
                  setError("");
                }}
              >
                <option value="add">
                  {resource === "money" ? "Add money" : "Add fans"}
                </option>
                <option value="subtract">
                  {resource === "money" ? "Subtract money" : "Subtract fans"}
                </option>
              </select>
            </label>
            <label>
              Amount
              <input
                type="text"
                inputMode="numeric"
                pattern="[0-9]+"
                maxLength={19}
                required
                autoFocus
                value={amount}
                placeholder="Enter a whole amount"
                onChange={(event) => {
                  setAmount(event.target.value);
                  setError("");
                }}
              />
            </label>
            <label>
              Reason
              <textarea
                required
                maxLength={500}
                rows={3}
                value={reason}
                placeholder="Explain this adjustment"
                onChange={(event) => {
                  setReason(event.target.value);
                  setError("");
                }}
              />
            </label>
          </fieldset>
          {amount !== "" && !adjustment && (
            <p role="alert">
              Enter a positive whole amount that keeps the resulting total
              within the supported range and at zero or above.
            </p>
          )}
          <dl className="resource-adjustment__preview">
            <div>
              <dt>Current total</dt>
              <dd>{formatResource(total, resource)}</dd>
            </div>
            <div>
              <dt>Estimated new total</dt>
              <dd>
                {adjustment ? formatResource(adjustment.total, resource) : "—"}
              </dd>
            </div>
          </dl>
          <p>
            The final amount is checked against your latest total when saved.
            Adjustments remain in history; corrections require a new
            compensating adjustment.
          </p>
          {error && <p role="alert">{error}</p>}
        </div>
        <footer>
          <button type="button" disabled={saving} onClick={close}>
            Cancel
          </button>
          <button
            type="submit"
            className="resource-screen__primary"
            disabled={saving || !adjustment || !validReason}
          >
            {saving ? "Recording…" : "Record adjustment"}
          </button>
        </footer>
      </form>
    </dialog>
  );
}
