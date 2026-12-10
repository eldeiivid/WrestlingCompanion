import { useEffect, useId, useRef, useState } from "react";
import { X } from "lucide-react";

import {
  categoryOptions,
  emptyMarketFilters,
  genderOptions,
  roleOptions,
} from "./marketOptions";
import type { MarketFilterChoice, MarketOption } from "./marketOptions";

import "./ContractModal.scss";
import "./MarketFilterDialog.scss";

// An extra first group some lists add, like Retained / Not retained in the season change
export interface MarketFilterShow {
  legend: string;
  value: string;
  options: MarketOption<string>[];
}

interface MarketFilterDialogProps {
  value: MarketFilterChoice;
  classes: string[];
  show?: MarketFilterShow;
  onApply: (value: MarketFilterChoice, show: string) => void;
  onClose: () => void;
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

// One filter: "All" plus its options, as a segmented row or as tiles when there are many
function Choice<T extends string>({
  legend,
  value,
  options,
  layout,
  onChange,
}: {
  legend: string;
  value: T | "all";
  options: MarketOption<T>[];
  layout: "row" | "tiles";
  onChange: (value: T | "all") => void;
}) {
  return (
    <fieldset className="market-filters__group">
      <legend>{legend}</legend>
      <div className={`market-filters__${layout}`}>
        {[{ value: "all" as const, label: "All" }, ...options].map((option) => (
          <button
            key={option.value}
            className="market-filters__option"
            type="button"
            aria-pressed={value === option.value}
            onClick={() => onChange(option.value)}
          >
            {option.label}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

// Market and roster filters (c-market.html §4b): choices apply together with "Show results", so the list
// does not reload on every tap. Bottom sheet on phones, centred dialog from 576px.
export default function MarketFilterDialog({
  value,
  classes,
  show,
  onApply,
  onClose,
}: MarketFilterDialogProps) {
  const headingId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const backdropPointerRef = useRef(false);
  const [draft, setDraft] = useState<MarketFilterChoice>(value);
  const [showDraft, setShowDraft] = useState(show?.value ?? "all");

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
    if (scrollContainer) scrollContainer.style.overflowY = "hidden";
    if (!dialog.open) dialog.showModal();

    return () => {
      if (dialog.open) dialog.close();
      document.body.style.overflow = previousBodyOverflow;
      if (scrollContainer)
        scrollContainer.style.overflowY = previousContentOverflow ?? "";
      if (previousFocus?.isConnected) previousFocus.focus();
    };
  }, []);

  // A class that disappeared from the current results stays selectable while it is applied
  const classOptions = (
    draft.primaryClass === "all" || classes.includes(draft.primaryClass)
      ? classes
      : [...classes, draft.primaryClass]
  ).map((name) => ({ value: name, label: name }));

  const isDefault =
    showDraft === "all" &&
    Object.entries(emptyMarketFilters).every(
      ([key, empty]) => draft[key as keyof MarketFilterChoice] === empty,
    );

  return (
    <dialog
      ref={dialogRef}
      className="contract-modal market-filters"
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
      <header className="market-filters__head">
        <span className="contract-modal__handle" aria-hidden="true" />
        <h2 id={headingId}>Filters</h2>
        <button
          className="contract-modal__close"
          type="button"
          aria-label="Close filters"
          onClick={onClose}
        >
          <X size={20} aria-hidden="true" />
        </button>
      </header>

      <div className="market-filters__body">
        {show && (
          <Choice
            legend={show.legend}
            value={showDraft}
            options={show.options}
            layout="row"
            onChange={setShowDraft}
          />
        )}
        <Choice
          legend="Gender"
          value={draft.gender}
          options={genderOptions}
          layout="row"
          onChange={(gender) =>
            setDraft((previous) => ({ ...previous, gender }))
          }
        />
        <Choice
          legend="Role"
          value={draft.role}
          options={roleOptions}
          layout="row"
          onChange={(role) => setDraft((previous) => ({ ...previous, role }))}
        />
        <Choice
          legend="Category"
          value={draft.category}
          options={categoryOptions}
          layout="row"
          onChange={(category) =>
            setDraft((previous) => ({ ...previous, category }))
          }
        />
        {classOptions.length > 0 && (
          <Choice
            legend="Primary class"
            value={draft.primaryClass}
            options={classOptions}
            layout="tiles"
            onChange={(primaryClass) =>
              setDraft((previous) => ({ ...previous, primaryClass }))
            }
          />
        )}
      </div>

      <footer className="contract-modal__actions market-filters__actions">
        <button
          className="contract-modal__button"
          type="button"
          disabled={isDefault}
          onClick={() => {
            setDraft(emptyMarketFilters);
            setShowDraft("all");
          }}
        >
          Reset
        </button>
        <button
          className="contract-modal__button is-primary"
          type="button"
          onClick={() => onApply(draft, showDraft)}
        >
          Show results
        </button>
      </footer>
    </dialog>
  );
}
