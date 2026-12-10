import { useEffect, useId, useRef } from "react";
import { Check, Trophy, UserRound, X } from "lucide-react";

import type { SlotDefinition } from "../../rules/championshipSlots";
import type {
  CatalogChampionship,
  ChampionshipSelection,
} from "../../types/career-setup/championships.types";
import type { RosterWrestler } from "../../types/career-setup/roster.types";
import CareerSetupArtwork from "./CareerSetupArtwork";

import "./ChampionshipSlotDialog.scss";

interface ChampionshipSlotDialogProps {
  slot: SlotDefinition;
  selection: ChampionshipSelection;
  titles: CatalogChampionship[];
  roster: RosterWrestler[];
  problem: string;
  onChange: (selection: ChampionshipSelection) => void;
  onClose: () => void;
}

// One championship slot (STYLE-GUIDE §9): pick the belt, then its champion from your roster or leave it
// vacant. Rendered inside the setup frame so it wears the show colour; a bottom sheet on phones.
export default function ChampionshipSlotDialog({
  slot,
  selection,
  titles,
  roster,
  problem,
  onChange,
  onClose,
}: ChampionshipSlotDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const closeRef = useRef(onClose);
  const titleId = useId();

  useEffect(() => {
    closeRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const previousFocus = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    dialog.showModal();

    return () => {
      if (dialog.open) dialog.close();
      document.body.style.overflow = previousOverflow;
      if (previousFocus instanceof HTMLElement && previousFocus.isConnected) {
        previousFocus.focus({ preventScroll: true });
      }
    };
  }, []);

  const belts = titles.filter(
    (title) =>
      title.gender === slot.gender &&
      title.division === slot.division &&
      title.category === slot.category,
  );
  const selectedTitle = titles.find((title) => title.id === selection.titleId);
  const eligible = roster.filter((wrestler) => wrestler.gender === slot.gender);
  const champions = selection.championIds;
  const isFull = champions.length >= slot.holders;
  const division = slot.gender === "male" ? "men" : "women";

  function chooseTitle(titleId: string) {
    onChange({ titleId, championIds: champions });
  }

  function toggleChampion(wrestlerId: string) {
    if (champions.includes(wrestlerId)) {
      onChange({ ...selection, championIds: champions.filter((id) => id !== wrestlerId) });
    } else if (slot.holders === 1) {
      onChange({ ...selection, championIds: [wrestlerId] });
    } else if (!isFull) {
      onChange({ ...selection, championIds: [...champions, wrestlerId] });
    }
  }

  return (
    <dialog
      ref={dialogRef}
      className="slot-dialog"
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        closeRef.current();
      }}
      onClick={(event) => {
        // The dialog has no padding: a click on the element itself is a click on the backdrop
        if (event.target === event.currentTarget) closeRef.current();
      }}
    >
      <header className="slot-dialog__head">
        <span className="slot-dialog__belt" aria-hidden="true">
          <CareerSetupArtwork
            src={selectedTitle?.image_url ?? belts[0]?.image_url ?? null}
            fallback={<Trophy size={56} strokeWidth={1.2} />}
          />
        </span>
        <span className="slot-dialog__kick">{slot.shortLabel}</span>
        <h3 id={titleId}>{selectedTitle?.name ?? slot.label}</h3>
        <button
          className="slot-dialog__close"
          type="button"
          aria-label="Close"
          onClick={() => closeRef.current()}
        >
          <X size={20} aria-hidden="true" />
        </button>
      </header>

      <div className="slot-dialog__body">
        {problem && (
          <p className="slot-dialog__problem" role="alert">
            {problem}
          </p>
        )}

        <fieldset className="slot-dialog__group">
          <legend className="slot-dialog__sub">Championship</legend>
          {belts.length === 0 ? (
            <p className="slot-dialog__empty">No championships of this kind in the catalogue.</p>
          ) : (
            <div className="slot-dialog__belts">
              {belts.map((title) => (
                <button
                  key={title.id}
                  type="button"
                  aria-pressed={selection.titleId === title.id}
                  onClick={() => chooseTitle(title.id)}
                >
                  <span className="slot-dialog__belt-image" aria-hidden="true">
                    <CareerSetupArtwork src={title.image_url} fallback={<Trophy size={24} />} />
                  </span>
                  <b>{title.name}</b>
                </button>
              ))}
            </div>
          )}
        </fieldset>

        {selection.titleId && (
          <fieldset className="slot-dialog__group">
            <legend className="slot-dialog__sub">
              {slot.holders === 2
                ? `Champions · pick two (${champions.length}/2)`
                : "Champion · from your roster"}
            </legend>
            <div className="slot-dialog__picks">
              <button
                type="button"
                aria-pressed={champions.length === 0}
                onClick={() => onChange({ ...selection, championIds: [] })}
              >
                <span className="slot-dialog__vacant" aria-hidden="true">
                  <Trophy size={20} />
                </span>
                <span>
                  <b>Vacant</b>
                  <small>Crown someone later in the game</small>
                </span>
              </button>
              {eligible.map((wrestler) => {
                const picked = champions.includes(wrestler.id);
                return (
                  <button
                    key={wrestler.id}
                    type="button"
                    aria-pressed={picked}
                    disabled={!picked && slot.holders === 2 && isFull}
                    onClick={() => toggleChampion(wrestler.id)}
                  >
                    <span className="slot-dialog__face" aria-hidden="true">
                      <CareerSetupArtwork
                        src={wrestler.image_url}
                        fallback={<UserRound size={20} />}
                      />
                    </span>
                    <span>
                      <b>{wrestler.name}</b>
                      <small>{wrestler.default_role === "face" ? "Face" : "Heel"}</small>
                    </span>
                    {picked && (
                      <span className="slot-dialog__tick" aria-hidden="true">
                        <Check size={14} strokeWidth={3} />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
            {eligible.length === 0 && (
              <p className="slot-dialog__empty">
                No {division} on your roster yet. The title can start vacant.
              </p>
            )}
            {slot.holders === 2 && champions.length === 1 && (
              <p className="slot-dialog__empty">Pick a partner, or leave the titles vacant.</p>
            )}
          </fieldset>
        )}
      </div>

      <footer className="slot-dialog__foot">
        {selection.titleId && (
          <button
            className="slot-dialog__button cut-s"
            type="button"
            onClick={() => {
              onChange({ titleId: "", championIds: [] });
              closeRef.current();
            }}
          >
            Remove title
          </button>
        )}
        <button
          className="slot-dialog__button slot-dialog__button--primary cut-s"
          type="button"
          onClick={() => closeRef.current()}
        >
          Done
        </button>
      </footer>
    </dialog>
  );
}
