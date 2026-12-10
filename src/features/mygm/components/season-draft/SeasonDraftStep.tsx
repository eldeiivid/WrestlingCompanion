import { useEffect, useId, useRef, useState } from "react";
import { ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";

import MarketFilterDialog from "../market/MarketFilterDialog";
import {
  emptyMarketFilters,
  filterLabels,
  filterOptionLabel,
  sortOptions,
} from "../market/marketOptions";
import type { MarketFilterChoice } from "../market/marketOptions";
import SeasonFilterTools from "./SeasonFilterTools";
import SeasonPickCard from "./SeasonPickCard";
import SeasonStepBar from "./SeasonStepBar";
import { useSaveSeasonDraft } from "../../hooks/season-draft/useSaveSeasonDraft";
import { useSeasonDraftOptions } from "../../hooks/season-draft/useSeasonDraftOptions";

import type {
  SaveSeasonDraftResult,
  SeasonTransitionData,
} from "../../types/season-draft/seasonDraft.types";
import type { SeasonDraftOption } from "../../types/season-draft/seasonDraftOptions.types";

import "./SeasonDraftSteps.scss";

const PAGE_SIZE = 12;

interface SeasonDraftStepProps {
  data: SeasonTransitionData;
  retainedCount: number;
  selected: Set<string>;
  hasBalances: boolean;
  /** Gets the next picks from the current ones, so quick taps never undo each other */
  onSelectedChange: (update: (current: Set<string>) => Set<string>) => void;
  /** Wrestlers seen in the pool, so the roster sheet can show the picks' faces */
  onSeen: (items: SeasonDraftOption[]) => void;
  onSaved: (result: SaveSeasonDraftResult, destination: "back" | "next") => void;
}

// Step 2 (c-season.html): the draft pool, paged and filtered on the server like the market.
// Picks are kept by draft key, so they survive paging and filters until they are saved.
export default function SeasonDraftStep({
  data,
  retainedCount,
  selected,
  hasBalances,
  onSelectedChange,
  onSeen,
  onSaved,
}: SeasonDraftStepProps) {
  const headingId = useId();
  const gridRef = useRef<HTMLDivElement>(null);
  const [filtersOpen, setFiltersOpen] = useState(false);

  const {
    data: options,
    filters,
    availableClasses,
    page,
    isLoading,
    isSearching,
    errorMessage: optionsError,
    updateFilters,
    resetFilters,
    goToPage,
    retry,
  } = useSeasonDraftOptions(data.career_id, data.transition.id, PAGE_SIZE);

  const { isSaving, errorMessage, save, clearError } = useSaveSeasonDraft();

  useEffect(() => {
    if (options) onSeen(options.items);
  }, [options, onSeen]);

  const choice: MarketFilterChoice = {
    gender: filters.gender,
    role: filters.role,
    category: filters.category,
    primaryClass: filters.primaryClass,
  };
  const activeKeys = (Object.keys(choice) as (keyof MarketFilterChoice)[]).filter(
    (key) => choice[key] !== "all",
  );
  const isFiltered = activeKeys.length > 0 || filters.search.trim() !== "";

  function toggle(draftKey: string) {
    if (isSaving) return;
    clearError();
    onSelectedChange((current) => {
      const next = new Set(current);
      if (next.has(draftKey)) next.delete(draftKey);
      else next.add(draftKey);
      return next;
    });
  }

  function changePage(nextPage: number) {
    goToPage(nextPage);
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    gridRef.current?.scrollIntoView({
      block: "start",
      behavior: reduceMotion ? "instant" : "smooth",
    });
  }

  async function handleSave(destination: "back" | "next") {
    const result = await save({
      careerId: data.career_id,
      transitionId: data.transition.id,
      draftKeys: [...selected],
    });
    if (result) onSaved(result, destination);
  }

  return (
    <section className="season-step" aria-labelledby={headingId}>
      <header className="season-step__head">
        <h2 id={headingId}>Draft picks</h2>
        <p>
          Add the wrestlers you drafted in the game. Your{" "}
          <b>{retainedCount} retained</b> are already on the roster.
        </p>
      </header>

      <SeasonFilterTools
        search={filters.search}
        searchLabel="Search the draft pool"
        placeholder="Search the draft pool"
        chips={activeKeys.map((key) => ({
          key,
          label: filterLabels[key],
          value: filterOptionLabel(key, choice[key]),
        }))}
        extra={
          <label className="season-tools__select">
            <span className="season-tools__sr">Sort the draft pool</span>
            <select
              value={filters.sort}
              onChange={(event) => {
                const sort = sortOptions.find(
                  (option) => option.value === event.target.value,
                );
                if (sort) updateFilters({ sort: sort.value });
              }}
            >
              {sortOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            <ChevronDown size={16} aria-hidden="true" />
          </label>
        }
        onSearch={(search) => updateFilters({ search })}
        onOpenFilters={() => setFiltersOpen(true)}
        onRemove={(key) => updateFilters({ [key]: "all" })}
        onClear={() => updateFilters(emptyMarketFilters)}
      />

      <div ref={gridRef} className="season-step__results" aria-busy={isLoading}>
        {isLoading ? (
          <>
            <p className="season-step__count" aria-hidden="true">
              &nbsp;
            </p>
            <ul className="season-step__grid" aria-hidden="true">
              {Array.from({ length: 8 }, (_, index) => (
                <li key={index} className="season-step__skeleton" />
              ))}
            </ul>
            <p className="season-step__sr" role="status">
              {isSearching ? "Searching the draft pool…" : "Loading the draft pool…"}
            </p>
          </>
        ) : optionsError ? (
          <div className="season-step__state">
            <p role="alert">{optionsError}</p>
            <button type="button" onClick={retry}>
              Try again
            </button>
          </div>
        ) : options ? (
          <>
            <p className="season-step__count" role="status">
              {options.total_count}{" "}
              {isFiltered ? "match your filters" : "available in the draft pool"}
              {" · "}
              {selected.size} drafted
            </p>

            {options.items.length > 0 ? (
              <ul className="season-step__grid">
                {options.items.map((wrestler) => (
                  <li key={wrestler.draft_key}>
                    <SeasonPickCard
                      wrestler={wrestler}
                      action="Draft"
                      isSelected={selected.has(wrestler.draft_key)}
                      lastSeason={wrestler.was_on_previous_roster}
                      disabled={isSaving}
                      onToggle={() => toggle(wrestler.draft_key)}
                    />
                  </li>
                ))}
              </ul>
            ) : (
              <div className="season-step__state">
                <p>
                  {isFiltered
                    ? "Nobody in the draft pool matches these filters."
                    : "Nobody else is available for the draft."}
                </p>
                {isFiltered && (
                  <button type="button" onClick={resetFilters}>
                    Clear filters
                  </button>
                )}
              </div>
            )}

            {options.total_pages > 1 && (
              <nav className="season-step__pages" aria-label="Draft pool pages">
                <button
                  type="button"
                  aria-label="Previous page"
                  disabled={page <= 1}
                  onClick={() => changePage(page - 1)}
                >
                  <ChevronLeft size={20} aria-hidden="true" />
                </button>
                <b>
                  {page} / {options.total_pages}
                </b>
                <button
                  type="button"
                  aria-label="Next page"
                  disabled={page >= options.total_pages}
                  onClick={() => changePage(page + 1)}
                >
                  <ChevronRight size={20} aria-hidden="true" />
                </button>
              </nav>
            )}
          </>
        ) : null}
      </div>

      {errorMessage && (
        <p className="season-step__error" role="alert">
          {errorMessage}
        </p>
      )}

      <SeasonStepBar
        status={
          <>
            <b>{retainedCount + selected.size}</b> on the Season{" "}
            {data.transition.to_season} roster
          </>
        }
        retainedCount={retainedCount}
        draftedCount={selected.size}
        backLabel="Back to retain"
        nextLabel={hasBalances ? "Save and enter balances" : "Save and review"}
        dockLabel={hasBalances ? "Balances" : "Review"}
        busy={isSaving}
        onBack={() => void handleSave("back")}
        onNext={() => void handleSave("next")}
      />

      {filtersOpen && (
        <MarketFilterDialog
          value={choice}
          classes={availableClasses}
          onApply={(value) => {
            updateFilters(value);
            setFiltersOpen(false);
          }}
          onClose={() => setFiltersOpen(false)}
        />
      )}
    </section>
  );
}
