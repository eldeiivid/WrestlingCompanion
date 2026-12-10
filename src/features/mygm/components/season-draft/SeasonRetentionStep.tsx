import { useId, useMemo, useState } from "react";
import { Crown } from "lucide-react";

import MarketFilterDialog from "../market/MarketFilterDialog";
import {
  emptyMarketFilters,
  filterLabels,
  filterOptionLabel,
} from "../market/marketOptions";
import type { MarketFilterChoice } from "../market/marketOptions";
import SeasonFilterTools from "./SeasonFilterTools";
import type { SeasonFilterChip } from "./SeasonFilterTools";
import SeasonPickCard from "./SeasonPickCard";
import SeasonStepBar from "./SeasonStepBar";
import { useSaveSeasonRetention } from "../../hooks/season-draft/useSaveSeasonRetention";

import type {
  SaveSeasonRetentionResult,
  SeasonTransitionData,
} from "../../types/season-draft/seasonDraft.types";

import "./SeasonDraftSteps.scss";

interface SeasonRetentionStepProps {
  data: SeasonTransitionData;
  selected: Set<string>;
  draftedCount: number;
  /** Gets the next selection from the current one, so quick taps never undo each other */
  onSelectedChange: (update: (current: Set<string>) => Set<string>) => void;
  onSaved: (result: SaveSeasonRetentionResult) => void;
}

type ShowFilter = "all" | "on" | "off" | "champions";

const showOptions = [
  { value: "on", label: "Retained" },
  { value: "off", label: "Not retained" },
  { value: "champions", label: "Champions" },
];

function isShowFilter(value: string): value is ShowFilter {
  return ["all", "on", "off", "champions"].includes(value);
}

// Step 1 (c-season.html): tap everyone retained in the game. The list is the whole Season roster,
// so search and filters run here; the selection lives in the screen until it is saved.
export default function SeasonRetentionStep({
  data,
  selected,
  draftedCount,
  onSelectedChange,
  onSaved,
}: SeasonRetentionStepProps) {
  const headingId = useId();
  const [search, setSearch] = useState("");
  const [choice, setChoice] = useState<MarketFilterChoice>(emptyMarketFilters);
  const [show, setShow] = useState<ShowFilter>("all");
  const [filtersOpen, setFiltersOpen] = useState(false);

  const { isSaving, errorMessage, save, clearError } = useSaveSeasonRetention();

  const candidates = data.candidates;
  const champions = candidates.filter((candidate) => candidate.is_champion);
  const missingChampions = champions.filter(
    (candidate) => !selected.has(candidate.membership_id),
  );

  const classes = useMemo(
    () =>
      [
        ...new Set(
          candidates
            .map((candidate) => candidate.primary_class?.trim() ?? "")
            .filter(Boolean),
        ),
      ].sort((a, b) => a.localeCompare(b)),
    [candidates],
  );

  const query = search.trim().toLowerCase();
  const shown = candidates
    .filter((candidate) => {
      const isSelected = selected.has(candidate.membership_id);
      return (
        (choice.gender === "all" || candidate.gender === choice.gender) &&
        (choice.role === "all" || candidate.role === choice.role) &&
        (choice.category === "all" ||
          candidate.mygm_category === choice.category) &&
        (choice.primaryClass === "all" ||
          candidate.primary_class?.trim() === choice.primaryClass) &&
        (!query || candidate.name.toLowerCase().includes(query)) &&
        (show === "all" ||
          (show === "on" && isSelected) ||
          (show === "off" && !isSelected) ||
          (show === "champions" && candidate.is_champion))
      );
    })
    .sort((a, b) => a.name.localeCompare(b.name));

  const chips: SeasonFilterChip[] = [
    ...(show !== "all"
      ? [
          {
            key: "show",
            label: "Show",
            value: showOptions.find((option) => option.value === show)?.label ?? show,
          },
        ]
      : []),
    ...(Object.keys(choice) as (keyof MarketFilterChoice)[])
      .filter((key) => choice[key] !== "all")
      .map((key) => ({
        key,
        label: filterLabels[key],
        value: filterOptionLabel(key, choice[key]),
      })),
  ];

  function change(update: (current: Set<string>) => Set<string>) {
    if (isSaving) return;
    clearError();
    onSelectedChange(update);
  }

  function toggle(membershipId: string) {
    change((current) => {
      const next = new Set(current);
      if (next.has(membershipId)) next.delete(membershipId);
      else next.add(membershipId);
      return next;
    });
  }

  async function handleSave() {
    const result = await save({
      careerId: data.career_id,
      transitionId: data.transition.id,
      membershipIds: [...selected],
    });
    if (result) onSaved(result);
  }

  return (
    <section className="season-step" aria-labelledby={headingId}>
      <header className="season-step__head">
        <h2 id={headingId}>Who stays?</h2>
        <p>
          Tap everyone you retained in the game. Champions are recommended, but
          how many you keep is up to you. <b>Contracts start fresh</b>: weeks
          left from Season {data.transition.from_season} don&apos;t carry over.
        </p>
      </header>

      <SeasonFilterTools
        search={search}
        searchLabel={`Search your Season ${data.transition.from_season} roster`}
        placeholder={`Search your Season ${data.transition.from_season} roster`}
        chips={chips}
        extra={
          <button
            className="season-tools__quick"
            type="button"
            disabled={missingChampions.length === 0 || isSaving}
            onClick={() =>
              change(
                (current) =>
                  new Set([
                    ...current,
                    ...champions.map((candidate) => candidate.membership_id),
                  ]),
              )
            }
          >
            <Crown size={17} aria-hidden="true" />
            {missingChampions.length > 0
              ? `Keep champions (${missingChampions.length})`
              : champions.length > 0
                ? "Champions kept"
                : "No champions"}
          </button>
        }
        onSearch={setSearch}
        onOpenFilters={() => setFiltersOpen(true)}
        onRemove={(key) => {
          if (key === "show") setShow("all");
          else setChoice((previous) => ({ ...previous, [key]: "all" }));
        }}
        onClear={() => {
          setShow("all");
          setChoice(emptyMarketFilters);
        }}
      />

      <p className="season-step__count" role="status">
        Showing {shown.length} of {candidates.length} wrestlers from Season{" "}
        {data.transition.from_season}
      </p>

      {shown.length > 0 ? (
        <ul className="season-step__grid">
          {shown.map((candidate) => (
            <li key={candidate.membership_id}>
              <SeasonPickCard
                wrestler={candidate}
                action="Retain"
                isSelected={selected.has(candidate.membership_id)}
                championships={candidate.championships}
                disabled={isSaving}
                onToggle={() => toggle(candidate.membership_id)}
              />
            </li>
          ))}
        </ul>
      ) : (
        <p className="season-step__empty">
          {candidates.length === 0
            ? `Nobody was on the Season ${data.transition.from_season} roster.`
            : "Nobody matches these filters."}
        </p>
      )}

      {errorMessage && (
        <p className="season-step__error" role="alert">
          {errorMessage}
        </p>
      )}

      <SeasonStepBar
        status={
          selected.size > 0 ? (
            <>
              <b>{selected.size}</b> retained
            </>
          ) : (
            "Nobody retained yet: you can go to the draft without keeping anyone."
          )
        }
        retainedCount={selected.size}
        draftedCount={draftedCount}
        nextLabel="Save and go to the draft"
        dockLabel="Draft"
        busy={isSaving}
        onNext={() => void handleSave()}
      />

      {filtersOpen && (
        <MarketFilterDialog
          value={choice}
          classes={classes}
          show={{ legend: "Show", value: show, options: showOptions }}
          onApply={(value, nextShow) => {
            setChoice(value);
            setShow(isShowFilter(nextShow) ? nextShow : "all");
            setFiltersOpen(false);
          }}
          onClose={() => setFiltersOpen(false)}
        />
      )}
    </section>
  );
}
