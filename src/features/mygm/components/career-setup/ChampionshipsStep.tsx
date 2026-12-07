import { useState } from "react";
import type { FormEvent } from "react";
import { Briefcase, Trophy } from "lucide-react";

import { useChampionshipCatalog } from "../../hooks/career-setup/useChampionshipCatalog";
import {
  championshipSlots,
  hasBothMitb,
  matchesSlot,
  sortByBrand,
  validateChampionships,
} from "../../rules/championshipSlots";
import type { SlotDefinition } from "../../rules/championshipSlots";
import type {
  ChampionshipSelection,
  ChampionshipSlot,
  ChampionshipsDraft,
} from "../../types/career-setup/championships.types";
import type { RosterWrestler } from "../../types/career-setup/roster.types";
import CareerSetupArtwork from "./CareerSetupArtwork";
import ChampionshipSlotDialog from "./ChampionshipSlotDialog";

import "./ChampionshipsStep.scss";

// The action bar's Next button submits this form from outside it.
export const championshipsFormId = "career-championships-form";

interface ChampionshipsStepProps {
  draft: ChampionshipsDraft;
  brandName?: string;
  selectedWrestlers: RosterWrestler[];
  onChange: (draft: ChampionshipsDraft) => void;
  onNext: () => void;
  onValidationError: (message: string) => void;
}

type SlotState = "empty" | "vacant" | "set" | "review";

function slotState(
  slot: SlotDefinition,
  selection: ChampionshipSelection,
  holders: RosterWrestler[],
): SlotState {
  if (!selection.titleId) return "empty";
  if (selection.championIds.length === 0) return "vacant";
  return holders.length === slot.holders ? "set" : "review";
}

const statePills: Record<SlotState, string> = {
  empty: "Add a title +",
  vacant: "Starts vacant",
  set: "Champion set",
  review: "Needs a partner",
};

// Step 03 · Championships (STYLE-GUIDE §7, §9). Each slot opens a dialog to pick the belt and champion.
export default function ChampionshipsStep({
  draft,
  brandName,
  selectedWrestlers,
  onChange,
  onNext,
  onValidationError,
}: ChampionshipsStepProps) {
  const { titles: catalog, isLoading, errorMessage, retry } = useChampionshipCatalog();
  const titles = sortByBrand(catalog, brandName);

  const [openSlot, setOpenSlot] = useState<ChampionshipSlot | null>(null);
  const [slotProblem, setSlotProblem] = useState("");

  const mitbAvailable = hasBothMitb(titles);
  const briefcases = titles.filter((title) => title.category === "mitb");

  function updateSelection(slot: ChampionshipSlot, selection: ChampionshipSelection) {
    onChange({ ...draft, selections: { ...draft.selections, [slot]: selection } });
    setSlotProblem("");
    onValidationError("");
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isLoading || errorMessage) return;

    const problem = validateChampionships(draft, titles, selectedWrestlers);
    if (problem) {
      onValidationError(problem.message);
      if (problem.slot) {
        setSlotProblem(problem.message);
        setOpenSlot(problem.slot);
      }
      return;
    }

    onValidationError("");
    onNext();
  }

  const activeSlot = championshipSlots.find((slot) => slot.key === openSlot);

  return (
    <form
      className="championships-step"
      id={championshipsFormId}
      onSubmit={handleSubmit}
      noValidate
      aria-labelledby="championships-step-title"
    >
      <header className="championships-step__heading">
        <h2 id="championships-step-title">Put the gold in place.</h2>
        <p>Choose up to six championships. Crown your champions or leave the titles vacant.</p>
      </header>

      {errorMessage ? (
        <div className="championships-step__state">
          <p role="alert">{errorMessage}</p>
          <button className="championships-step__retry cut-s" type="button" onClick={retry}>
            Try again
          </button>
        </div>
      ) : isLoading ? (
        <ul className="championships-step__slots" aria-label="Loading championships">
          {championshipSlots.map((slot) => (
            <li key={slot.key} className="championships-step__skeleton" />
          ))}
        </ul>
      ) : (
        <>
          <ul className="championships-step__slots">
            {championshipSlots.map((slot) => {
              const selection = draft.selections[slot.key];
              const title = titles.find((item) => item.id === selection.titleId);
              const placeholder = titles.find((item) => matchesSlot(item, slot));
              const holders = selection.championIds
                .map((id) => selectedWrestlers.find((wrestler) => wrestler.id === id))
                .filter((wrestler): wrestler is RosterWrestler => wrestler !== undefined);
              const state = slotState(slot, selection, holders);
              const who =
                state === "empty"
                  ? "No title"
                  : state === "vacant"
                    ? "Vacant"
                    : holders.map((holder) => holder.name).join(" & ");

              return (
                <li key={slot.key}>
                  <button
                    className="title-slot"
                    type="button"
                    data-state={state}
                    aria-haspopup="dialog"
                    onClick={() => {
                      setSlotProblem("");
                      setOpenSlot(slot.key);
                    }}
                  >
                    <span className="title-slot__holders" aria-hidden="true">
                      {holders.map((holder) => (
                        <CareerSetupArtwork
                          key={holder.id}
                          src={holder.image_url}
                          fallback={null}
                        />
                      ))}
                    </span>
                    <span className="title-slot__belt" aria-hidden="true">
                      <CareerSetupArtwork
                        src={(title ?? placeholder)?.image_url ?? null}
                        fallback={<Trophy size={44} strokeWidth={1.2} />}
                      />
                    </span>
                    <span className="title-slot__kick">{slot.shortLabel}</span>
                    <span className="title-slot__who">{who}</span>
                    <span className="title-slot__title">
                      {state === "empty" ? "Not in this career" : title?.name}
                    </span>
                    <span className="title-slot__pill">{statePills[state]}</span>
                  </button>
                </li>
              );
            })}
          </ul>

          <div className="championships-step__mitb" data-on={draft.mitbEnabled}>
            <span className="championships-step__cases" aria-hidden="true">
              {briefcases.length > 0 ? (
                briefcases
                  .slice(0, 2)
                  .map((title) => (
                    <CareerSetupArtwork key={title.id} src={title.image_url} fallback={null} />
                  ))
              ) : (
                <Briefcase size={36} strokeWidth={1.4} />
              )}
            </span>
            <div className="championships-step__mitb-copy">
              <h4 id="setup-mitb-title">Money in the Bank</h4>
              <p id="setup-mitb-description">
                {mitbAvailable
                  ? "Both men's and women's briefcases. They start without holders."
                  : "Money in the Bank is currently unavailable."}
              </p>
            </div>
            <button
              className="championships-step__switch"
              type="button"
              role="switch"
              aria-checked={draft.mitbEnabled}
              aria-labelledby="setup-mitb-title"
              aria-describedby="setup-mitb-description"
              disabled={!mitbAvailable && !draft.mitbEnabled}
              onClick={() => {
                onChange({ ...draft, mitbEnabled: !draft.mitbEnabled });
                onValidationError("");
              }}
            />
          </div>
        </>
      )}

      {activeSlot && (
        <ChampionshipSlotDialog
          slot={activeSlot}
          selection={draft.selections[activeSlot.key]}
          titles={titles}
          roster={selectedWrestlers}
          problem={slotProblem}
          onChange={(selection) => updateSelection(activeSlot.key, selection)}
          onClose={() => setOpenSlot(null)}
        />
      )}
    </form>
  );
}
