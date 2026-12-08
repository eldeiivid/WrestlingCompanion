import { useEffect, useId, useRef, useState } from "react";
import type { FormEvent } from "react";
import { LoaderCircle, X } from "lucide-react";

import { manageRivalry } from "../../services/rivalries/rivalriesService";
import type {
  RivalryListItem,
  RivalrySide,
} from "../../types/rivalries/rivalries.types";
import { formatShortTick } from "../roster/profile/profileFormat";
import { rivalryName, rivalrySide, sideNames } from "./rivalryFormat";

import "../market/ContractModal.scss";
import "./RivalryDialogs.scss";

interface RivalryActionDialogProps {
  careerId: string;
  currentTick: number;
  rivalry: RivalryListItem;
  action: "resolve" | "delete";
  onClose: () => void;
  onCompleted: () => void;
}

// Both sides under the rivalry texture with the brush VS. No decoding="async": Chrome may skip
// painting images inserted into an open dialog.
function FaceOff({ rivalry }: { rivalry: RivalryListItem }) {
  return (
    <>
      <span className="rivalry-dialog__sides" aria-hidden="true">
        {([1, 2] as const).map((side) => (
          <span key={side}>
            {rivalrySide(rivalry, side)
              .slice(0, 2)
              .map(
                (member) =>
                  member.image_url && (
                    <img
                      key={member.wrestler_id}
                      src={member.image_url}
                      alt=""
                    />
                  ),
              )}
          </span>
        ))}
      </span>
      <span className="rivalry-dialog__vs" aria-hidden="true" />
    </>
  );
}

// Finish a rivalry (who won it) or delete it (c-rivalries.html §4)
export default function RivalryActionDialog({
  careerId,
  currentTick,
  rivalry,
  action,
  onClose,
  onCompleted,
}: RivalryActionDialogProps) {
  const headingId = useId();
  const descriptionId = useId();
  const groupName = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const submittingRef = useRef(false);
  const mountedRef = useRef(false);
  const [winningSide, setWinningSide] = useState<RivalrySide | null>(null);
  const [confirmed, setConfirmed] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const deleting = action === "delete";
  const title = deleting ? "Delete rivalry" : "Finish rivalry";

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
    mountedRef.current = true;
    document.body.style.overflow = "hidden";
    if (scrollContainer) scrollContainer.style.overflowY = "hidden";
    if (!dialog.open) dialog.showModal();
    return () => {
      mountedRef.current = false;
      if (dialog.open) dialog.close();
      document.body.style.overflow = previousBodyOverflow;
      if (scrollContainer)
        scrollContainer.style.overflowY = previousContentOverflow ?? "";
      if (previousFocus?.isConnected)
        previousFocus.focus({ preventScroll: true });
    };
  }, []);

  function close() {
    if (!submittingRef.current) onClose();
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submittingRef.current || (deleting && !confirmed)) return;
    submittingRef.current = true;
    setSaving(true);
    setError("");
    try {
      await manageRivalry(
        careerId,
        rivalry.id,
        action,
        deleting ? null : winningSide,
      );
      if (mountedRef.current) onCompleted();
    } catch (cause) {
      if (mountedRef.current)
        setError(
          cause instanceof Error
            ? cause.message
            : "The rivalry could not be updated.",
        );
    } finally {
      submittingRef.current = false;
      if (mountedRef.current) setSaving(false);
    }
  }

  const options: { side: RivalrySide | null; label: string; sub: string }[] = [
    {
      side: 1,
      label: sideNames(rivalrySide(rivalry, 1)) || "Side 1",
      sub: "Side 1",
    },
    {
      side: 2,
      label: sideNames(rivalrySide(rivalry, 2)) || "Side 2",
      sub: "Side 2",
    },
    { side: null, label: "No winner", sub: "Finish it without a winner" },
  ];

  return (
    <dialog
      ref={dialogRef}
      className={`contract-modal rivalry-dialog${deleting ? " is-danger" : ""}`}
      aria-labelledby={headingId}
      aria-describedby={descriptionId}
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
    >
      <header className="rivalry-dialog__head has-faces">
        <span className="contract-modal__handle" aria-hidden="true" />
        <FaceOff rivalry={rivalry} />
        <h2 id={headingId}>
          <span>{title}</span> {rivalryName(rivalry)}
        </h2>
        <button
          className="contract-modal__close"
          type="button"
          aria-label={`Close ${title.toLowerCase()}`}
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
          <p className="contract-modal__intro" id={descriptionId}>
            {deleting
              ? "This removes the rivalry, its participants and its history. The matches and shows stay; they just stop pointing to it."
              : `It ends this week (${formatShortTick(currentTick)}) and moves to Resolved. Its matches and history stay.`}
          </p>

          {deleting ? (
            <label className="rivalry-dialog__confirm">
              <input
                type="checkbox"
                checked={confirmed}
                disabled={saving}
                onChange={(event) => setConfirmed(event.target.checked)}
              />
              I understand this cannot be undone.
            </label>
          ) : (
            <fieldset className="rivalry-dialog__winners" disabled={saving}>
              <legend className="rivalry-dialog__label">
                Who won the rivalry?
              </legend>
              {options.map((option) => (
                <label
                  key={option.side ?? "none"}
                  className={`rivalry-dialog__win${option.side ? "" : " is-none"}`}
                >
                  <input
                    type="radio"
                    name={groupName}
                    checked={winningSide === option.side}
                    onChange={() => {
                      setWinningSide(option.side);
                      setError("");
                    }}
                  />
                  {option.side && (
                    <span
                      className="rivalry-dialog__win-faces"
                      aria-hidden="true"
                    >
                      {rivalrySide(rivalry, option.side)
                        .slice(0, 2)
                        .map(
                          (member) =>
                            member.image_url && (
                              <img
                                key={member.wrestler_id}
                                src={member.image_url}
                                alt=""
                              />
                            ),
                        )}
                    </span>
                  )}
                  <b>{option.label}</b>
                  <small>{option.sub}</small>
                </label>
              ))}
            </fieldset>
          )}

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
            className={`contract-modal__button ${deleting ? "is-danger" : "is-primary"}`}
            type="submit"
            disabled={saving || (deleting && !confirmed)}
          >
            {saving && (
              <LoaderCircle
                className="rivalry-dialog__spinner"
                size={17}
                aria-hidden="true"
              />
            )}
            {saving ? (deleting ? "Deleting…" : "Finishing…") : title}
          </button>
        </footer>
      </form>
    </dialog>
  );
}
