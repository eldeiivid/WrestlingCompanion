import { useId, useRef, useState } from "react";
import type { ReactNode } from "react";
import {
  Check,
  CircleAlert,
  Flame,
  LoaderCircle,
  Mic2,
  Plus,
  Search,
  UserRound,
  X,
} from "lucide-react";

import CareerSetupArtwork from "../career-setup/CareerSetupArtwork";
import BookingDialog from "./BookingDialog";
import { formatMoney } from "./bookingPresentation";

// Pieces shared by the match and promo editors (c-booking-editor.html)

interface Face {
  id: string;
  image_url: string | null;
}

// The segment as it will look on the card: faces and VS on the right, the names on the left
export function EditorHead({
  headingId,
  kind,
  kicker,
  title,
  isEmpty,
  meta,
  sides,
  isBusy,
  onClose,
}: {
  headingId: string;
  kind: "match" | "promo";
  kicker: string;
  title: ReactNode;
  isEmpty: boolean;
  meta: string;
  sides: Face[][];
  isBusy: boolean;
  onClose: () => void;
}) {
  const shown = sides.map((side) => side.filter((face) => face.image_url).slice(0, 2));
  const hasFaces = shown.some((side) => side.length > 0);

  return (
    <header className={`booking-editor__head is-${kind}`}>
      <span className="booking-editor__handle" aria-hidden="true" />
      {hasFaces && kind === "match" && (
        <>
          <span className="booking-editor__faces" aria-hidden="true">
            {shown.map((side, index) => (
              <span key={index}>
                {side.map((face) => (
                  <CareerSetupArtwork key={face.id} src={face.image_url} fallback={null} />
                ))}
              </span>
            ))}
          </span>
          {sides.length === 2 && <span className="booking-editor__vs" aria-hidden="true" />}
        </>
      )}
      {hasFaces && kind === "promo" && (
        <span
          className={`booking-editor__speakers${shown.flat().length > 1 ? " is-duo" : ""}`}
          aria-hidden="true"
        >
          {shown
            .flat()
            .slice(0, 2)
            .map((face) => (
              <CareerSetupArtwork key={face.id} src={face.image_url} fallback={null} />
            ))}
        </span>
      )}
      <span className="booking-editor__kick">
        {kind === "promo" && <Mic2 size={14} aria-hidden="true" />}
        {kicker}
      </span>
      <h2 id={headingId} className={isEmpty ? "is-empty" : undefined}>
        {title}
      </h2>
      <span className="booking-editor__meta">{meta}</span>
      <button
        className="booking-editor__close"
        type="button"
        aria-label="Close editor"
        disabled={isBusy}
        onClick={onClose}
      >
        <X size={20} aria-hidden="true" />
      </button>
    </header>
  );
}

export function EditorStep({
  number,
  title,
  note,
  isDone,
  children,
}: {
  number: number;
  title: string;
  note: string;
  isDone: boolean;
  children: ReactNode;
}) {
  const headingId = useId();

  return (
    <section className="booking-editor__step" aria-labelledby={headingId}>
      <span className={`booking-editor__n${isDone ? " is-done" : ""}`} aria-hidden="true">
        {String(number).padStart(2, "0")}
      </span>
      <header>
        <h3 id={headingId}>{title}</h3>
        <span>{note}</span>
      </header>
      <div className="booking-editor__content">{children}</div>
    </section>
  );
}

// Receipt, what is missing and the buttons: always in view at the bottom of the sheet
export function EditorFoot({
  kind,
  financesEnabled,
  segmentCost,
  cardTotal,
  budget,
  todo,
  isSaving,
  isEditing,
  canSave,
  readinessId,
  onCancel,
}: {
  kind: "match" | "promo";
  financesEnabled: boolean;
  segmentCost: bigint;
  cardTotal: bigint;
  budget: bigint;
  todo: string;
  isSaving: boolean;
  isEditing: boolean;
  canSave: boolean;
  readinessId: string;
  onCancel: () => void;
}) {
  const isOver = financesEnabled && cardTotal > budget;

  return (
    <footer className="booking-editor__foot">
      {financesEnabled && (
        <dl className="booking-editor__receipt" aria-live="polite">
          <div>
            <dt>This {kind}</dt>
            <dd>{segmentCost === 0n ? "Free" : formatMoney(segmentCost)}</dd>
          </div>
          <div className={isOver ? "is-over" : undefined}>
            <dt>Card total</dt>
            <dd>{formatMoney(cardTotal)}</dd>
          </div>
          <div className={isOver ? "is-over" : undefined}>
            <dt>Budget left</dt>
            <dd>{formatMoney(budget - cardTotal)}</dd>
          </div>
        </dl>
      )}
      <span
        className={`booking-editor__todo${canSave ? " is-ready" : ""}`}
        id={readinessId}
        role="status"
      >
        {canSave ? <Check size={16} aria-hidden="true" /> : <CircleAlert size={16} aria-hidden="true" />}
        {isSaving ? `Saving the ${kind}…` : canSave ? "Ready to save" : todo}
      </span>
      <div className="booking-editor__actions">
        <button className="booking-editor__button" type="button" disabled={isSaving} onClick={onCancel}>
          Cancel
        </button>
        <button
          className="booking-editor__button is-primary"
          type="submit"
          disabled={!canSave || isSaving}
          aria-describedby={readinessId}
        >
          {isSaving && <LoaderCircle className="booking-editor__spin" size={17} aria-hidden="true" />}
          {isSaving ? "Saving…" : isEditing ? "Save changes" : `Add ${kind}`}
        </button>
      </div>
    </footer>
  );
}

// A wrestler slot: the face and name once picked, a dashed "Choose wrestler" before
export function WrestlerSlot({
  wrestler,
  label,
  note,
  disabled,
  onPick,
  onClear,
  slotRef,
}: {
  wrestler: { name: string; image_url: string | null } | undefined;
  label: string;
  note?: string;
  disabled: boolean;
  onPick: () => void;
  onClear: () => void;
  slotRef?: (node: HTMLButtonElement | null) => void;
}) {
  return (
    <div className={`booking-editor__slot${wrestler ? "" : " is-empty"}`}>
      <button
        ref={slotRef}
        type="button"
        disabled={disabled}
        aria-label={wrestler ? `${label}: ${wrestler.name}. Change` : `${label}: choose wrestler`}
        onClick={onPick}
      >
        <span className="booking-editor__face" aria-hidden="true">
          {wrestler ? (
            <CareerSetupArtwork
              src={wrestler.image_url}
              fallback={<UserRound size={26} strokeWidth={1.4} />}
            />
          ) : (
            <Plus size={22} />
          )}
        </span>
        <span className="booking-editor__who">
          <b>{wrestler?.name ?? "Choose wrestler"}</b>
          <small>{wrestler ? (note ?? label) : label}</small>
        </span>
      </button>
      {wrestler && (
        <button
          className="booking-editor__clear"
          type="button"
          disabled={disabled}
          aria-label={`Remove ${wrestler.name} from ${label}`}
          onClick={onClear}
        >
          <X size={16} aria-hidden="true" />
        </button>
      )}
    </div>
  );
}

export interface PickerWrestler {
  id: string;
  name: string;
  image_url: string | null;
  gender?: "male" | "female";
  // here: in this slot · blocked: can't be picked (the reason says why)
  state: "free" | "here" | "blocked";
  reason?: string;
  // Booked elsewhere on the card: listed in a second group
  isBooked?: boolean;
  inRivalry?: boolean;
}

// Choose a wrestler: a second sheet over the editor with search, a gender filter and face cards
export function WrestlerPickerDialog({
  kicker,
  progress,
  wrestlers,
  genderFilter,
  onGenderFilterChange,
  onPick,
  onClose,
}: {
  kicker: string;
  progress?: string;
  wrestlers: PickerWrestler[];
  genderFilter?: "all" | "male" | "female";
  onGenderFilterChange?: (value: "all" | "male" | "female") => void;
  onPick: (id: string) => void;
  onClose: () => void;
}) {
  const headingId = useId();
  const [query, setQuery] = useState("");
  const searchRef = useRef<HTMLInputElement>(null);
  // Only jump to the search on mouse-and-keyboard devices: on a phone focusing
  // it would pop the on-screen keyboard over the wrestlers.
  const [focusSearch] = useState(
    () => typeof window !== "undefined" && window.matchMedia("(hover: hover) and (pointer: fine)").matches,
  );
  const bodyRef = useRef<HTMLDivElement>(null);
  const search = query.trim().toLocaleLowerCase();

  const visible = wrestlers.filter(
    (wrestler) =>
      (wrestler.state === "here" ||
        !genderFilter ||
        genderFilter === "all" ||
        wrestler.gender === genderFilter) &&
      wrestler.name.toLocaleLowerCase().includes(search),
  );
  const open = visible.filter((wrestler) => !wrestler.isBooked);
  const booked = visible.filter((wrestler) => wrestler.isBooked);

  function card(wrestler: PickerWrestler) {
    const tag =
      wrestler.state === "here"
        ? "Selected"
        : wrestler.state === "blocked"
          ? wrestler.reason
          : wrestler.inRivalry
            ? "Rivalry"
            : null;

    return (
      <li key={wrestler.id}>
        <button
          type="button"
          className={[
            "booking-picker__card",
            wrestler.state === "here" && "is-here",
            wrestler.state === "free" && wrestler.inRivalry && "is-feud",
          ]
            .filter(Boolean)
            .join(" ")}
          disabled={wrestler.state === "blocked"}
          aria-pressed={wrestler.state === "here"}
          aria-label={`${wrestler.name}${wrestler.reason ? `, ${wrestler.reason}` : ""}${wrestler.inRivalry ? ", in an active rivalry" : ""}`}
          onClick={() => {
            // The picker may stay open for the next slot: start it fresh
            setQuery("");
            bodyRef.current?.scrollTo({ top: 0 });
            if (focusSearch) searchRef.current?.focus({ preventScroll: true });
            onPick(wrestler.id);
          }}
        >
          <CareerSetupArtwork
            src={wrestler.image_url}
            fallback={<UserRound size={40} strokeWidth={1.2} aria-hidden="true" />}
          />
          {tag && (
            <span className="booking-picker__tag">
              {wrestler.state === "free" && wrestler.inRivalry && (
                <Flame size={12} aria-hidden="true" />
              )}
              {tag}
            </span>
          )}
          <b>{wrestler.name}</b>
        </button>
      </li>
    );
  }

  return (
    <BookingDialog
      className="booking-picker"
      labelledBy={headingId}
      initialFocus={focusSearch ? "input" : undefined}
      onRequestClose={onClose}
    >
      <header className="booking-picker__head">
        <span className="booking-editor__handle" aria-hidden="true" />
        <div className="booking-picker__top">
          <span>
            <span className="booking-editor__kick" aria-live="polite">
              {kicker}
              {progress ? ` · ${progress}` : ""}
            </span>
            <h2 id={headingId}>Choose wrestler</h2>
          </span>
          <button
            className="booking-editor__close"
            type="button"
            aria-label="Close wrestler selection"
            onClick={onClose}
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>
        <label className="booking-picker__search">
          <Search size={18} aria-hidden="true" />
          <span className="booking-editor__sr">Search by name</span>
          <input
            ref={searchRef}
            type="search"
            value={query}
            maxLength={200}
            placeholder="Search by name"
            autoComplete="off"
            onKeyDown={(event) => {
              if (event.key === "Enter") event.preventDefault();
            }}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>
        {genderFilter && onGenderFilterChange && (
          <div className="booking-picker__filters" role="group" aria-label="Gender filter">
            {(
              [
                ["all", "All"],
                ["male", "Men"],
                ["female", "Women"],
              ] as const
            ).map(([value, label]) => (
              <button
                key={value}
                type="button"
                aria-pressed={genderFilter === value}
                onClick={() => onGenderFilterChange(value)}
              >
                {label}
              </button>
            ))}
          </div>
        )}
      </header>
      <div ref={bodyRef} className="booking-picker__body">
        {open.length > 0 ? (
          <>
            <p className="booking-picker__group">Available · {open.length}</p>
            <ul className="booking-picker__grid">{open.map(card)}</ul>
          </>
        ) : (
          <p className="booking-picker__empty" role="status">
            Nobody matches this search{genderFilter && genderFilter !== "all" ? " and filter" : ""}.
          </p>
        )}
        {booked.length > 0 && (
          <>
            <p className="booking-picker__group">Already on this card · {booked.length}</p>
            <ul className="booking-picker__grid">{booked.map(card)}</ul>
          </>
        )}
      </div>
    </BookingDialog>
  );
}
