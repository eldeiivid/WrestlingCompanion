import { useId, useRef, useState } from "react";
import { Link, useOutletContext } from "react-router-dom";
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  RotateCw,
  Search,
  SlidersHorizontal,
  Trophy,
  UsersRound,
  X,
} from "lucide-react";

import MarketFilterDialog from "../../components/market/MarketFilterDialog";
import {
  categoryOptions,
  emptyMarketFilters,
  genderOptions,
  roleOptions,
} from "../../components/market/marketOptions";
import type { MarketFilterChoice } from "../../components/market/marketOptions";
import RosterWrestlerCard from "../../components/roster/RosterWrestlerCard";

import { useCareerRoster } from "../../hooks/roster/useCareerRoster";
import { useMyGmCareerPath } from "../../hooks/useMyGmCareerPath";
import { useMyGmDashboard } from "../../hooks/useMyGmDashboard";

import type { MyGmOutletContext } from "../../types/mygm.types";
import type { CareerRosterFilters } from "../../types/roster/careerRoster.types";

import "./RosterScreen.scss";

interface FilterOption<T extends string> {
  value: T;
  label: string;
}

// Full pages fill the grid at every width (2, 3, 4 or 6 columns)
const PAGE_SIZE = 24;
const SKELETON_CARDS = 8;

const sortOptions: FilterOption<CareerRosterFilters["sort"]>[] = [
  { value: "name_asc", label: "A–Z" },
  { value: "name_desc", label: "Z–A" },
  { value: "mic_skill_desc", label: "Mic skill" },
  { value: "in_ring_skill_desc", label: "Ring level" },
];

const filterLabels: Record<keyof MarketFilterChoice, string> = {
  gender: "Gender",
  role: "Role",
  category: "Category",
  primaryClass: "Class",
};

function optionLabel(key: keyof MarketFilterChoice, value: string) {
  const options =
    key === "gender"
      ? genderOptions
      : key === "role"
        ? roleOptions
        : key === "category"
          ? categoryOptions
          : [];
  return options.find((option) => option.value === value)?.label ?? value;
}

function pickOption<T extends string>(
  options: FilterOption<T>[],
  value: string,
): T | null {
  return options.find((option) => option.value === value)?.value ?? null;
}

// Roster (STYLE-GUIDE §13): search and filters over a grid of wrestler scene cards.
export default function RosterScreen() {
  const careerPath = useMyGmCareerPath();
  const { career } = useOutletContext<MyGmOutletContext>();

  const headingId = useId();
  const bodyRef = useRef<HTMLDivElement>(null);

  const [filtersOpen, setFiltersOpen] = useState(false);
  const titles = useMyGmDashboard(career.id);
  const titlesByHolder = new Map<
    string,
    NonNullable<typeof titles.data>["championships"]
  >();
  for (const title of titles.data?.championships ?? []) {
    if (!title.reign_id) continue;
    for (const holder of title.holders) {
      const held = titlesByHolder.get(holder.id) ?? [];
      held.push(title);
      titlesByHolder.set(holder.id, held);
    }
  }

  const {
    data,
    filters,
    availableClasses,
    isLoading,
    isSearching,
    errorMessage,
    updateFilters,
    resetFilters,
    goToPage,
    retry,
  } = useCareerRoster(career.id, PAGE_SIZE);

  // Gender, role, category and class are chosen in the filter dialog shared with the market
  const choice: MarketFilterChoice = {
    gender: filters.gender,
    role: filters.role,
    category: filters.category,
    primaryClass: filters.primaryClass,
  };
  const activeFilters = (
    Object.keys(choice) as (keyof MarketFilterChoice)[]
  ).filter((key) => choice[key] !== "all");
  const activeFilterCount = activeFilters.length;

  const hasFilterChanges =
    activeFilterCount > 0 ||
    filters.championsOnly ||
    filters.search !== "" ||
    filters.sort !== "name_asc";

  const firstResult =
    data && data.total_count > 0 ? (data.page - 1) * data.page_size + 1 : 0;

  const lastResult =
    data && data.items.length > 0 ? firstResult + data.items.length - 1 : 0;

  function handlePageChange(page: number) {
    goToPage(page);

    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    bodyRef.current?.scrollIntoView({
      block: "start",
      behavior: reduceMotion ? "instant" : "smooth",
    });
  }

  return (
    <section className="career-roster" aria-labelledby={headingId}>
      <header className="career-roster__head">
        <h1 id={headingId}>Roster</h1>
        {data && (
          <span>
            {data.roster_count}{" "}
            {data.roster_count === 1 ? "wrestler" : "wrestlers"} on your brand
          </span>
        )}

        <div className="career-roster__actions">
          <Link className="career-roster__more" to={`${careerPath}/market`}>
            Market ›
          </Link>
          <button
            className="career-roster__icon"
            type="button"
            disabled={isLoading}
            onClick={() => {
              retry();
              titles.retry();
            }}
            aria-label="Refresh roster"
            title="Refresh roster"
          >
            <RotateCw size={17} aria-hidden="true" />
          </button>
        </div>
      </header>

      <div className="career-roster__tools">
        <label className="career-roster__search">
          <span className="career-roster__sr">Search wrestlers</span>
          <Search size={18} aria-hidden="true" />
          <input
            type="search"
            placeholder="Search your roster"
            autoComplete="off"
            maxLength={200}
            value={filters.search}
            onChange={(event) => updateFilters({ search: event.target.value })}
          />
        </label>

        <div className="career-roster__toolbar">
          <button
            type="button"
            className="career-roster__pill"
            aria-pressed={filters.championsOnly}
            onClick={() =>
              updateFilters({ championsOnly: !filters.championsOnly })
            }
            title="Show current champions, including tag team champions"
          >
            <Trophy size={16} aria-hidden="true" />
            Champions
          </button>

          <button
            className={`career-roster__pill${activeFilterCount > 0 ? " is-on" : ""}`}
            type="button"
            aria-haspopup="dialog"
            onClick={() => setFiltersOpen(true)}
          >
            <SlidersHorizontal size={16} aria-hidden="true" />
            Filters
            {activeFilterCount > 0 && (
              <b aria-label={`${activeFilterCount} active`}>
                {activeFilterCount}
              </b>
            )}
          </button>

          <label className="career-roster__select is-sort">
            <span className="career-roster__sr">Sort roster</span>
            <select
              value={filters.sort}
              onChange={(event) => {
                const sort = pickOption(sortOptions, event.target.value);
                if (sort) updateFilters({ sort });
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
        </div>

        {activeFilterCount > 0 && (
          <div
            className="career-roster__active"
            role="group"
            aria-label="Active filters"
          >
            {activeFilters.map((key) => (
              <button
                key={key}
                className="career-roster__chip"
                type="button"
                aria-label={`Remove filter ${filterLabels[key]}: ${optionLabel(key, choice[key])}`}
                onClick={() => updateFilters({ [key]: "all" })}
              >
                <small>{filterLabels[key]}</small>
                {optionLabel(key, choice[key])}
                <X size={14} aria-hidden="true" />
              </button>
            ))}
            <button
              className="career-roster__clear"
              type="button"
              onClick={() => updateFilters(emptyMarketFilters)}
            >
              Clear all
            </button>
          </div>
        )}
      </div>

      <div
        ref={bodyRef}
        className="career-roster__body"
        aria-busy={isLoading || isSearching}
      >
        {titles.errorMessage && (
          <p className="career-roster__notice">
            Championship holders could not be loaded.{" "}
            <button type="button" onClick={titles.retry}>
              Retry titles
            </button>
          </p>
        )}

        {(hasFilterChanges || (!isLoading && !errorMessage && data)) && (
          <div className="career-roster__results">
            <p role="status">
              {!isLoading && !errorMessage && data
                ? data.total_count > 0
                  ? `Showing ${firstResult}–${lastResult} of ${data.total_count}`
                  : "No results"
                : isSearching
                  ? "Searching…"
                  : "Updating roster…"}
            </p>

            {hasFilterChanges && (
              <button
                type="button"
                onClick={resetFilters}
                aria-label="Reset roster search, filters and sort"
              >
                Reset
              </button>
            )}
          </div>
        )}

        {isLoading && (
          <ul className="career-roster__grid" aria-hidden="true">
            {Array.from({ length: SKELETON_CARDS }, (_, index) => (
              <li key={index} className="career-roster__skeleton" />
            ))}
          </ul>
        )}

        {!isLoading && errorMessage && (
          <div className="career-roster__state">
            <h2>The roster could not be loaded.</h2>
            <p role="alert">{errorMessage}</p>
            <button
              className="career-roster__button"
              type="button"
              onClick={retry}
            >
              Try again
            </button>
          </div>
        )}

        {!isLoading && !errorMessage && data && data.items.length === 0 && (
          <div className="career-roster__state">
            <UsersRound size={30} aria-hidden="true" />
            <h2>
              {data.roster_count === 0
                ? "Your next signing starts here."
                : "No matching wrestlers."}
            </h2>
            <p>
              {data.roster_count === 0
                ? "Visit the market to add wrestlers to your brand."
                : "Try another name or adjust your filters."}
            </p>
            {data.roster_count === 0 ? (
              <Link
                className="career-roster__button"
                to={`${careerPath}/market`}
              >
                Explore market
              </Link>
            ) : hasFilterChanges ? (
              <button
                className="career-roster__button"
                type="button"
                onClick={resetFilters}
              >
                Reset filters
              </button>
            ) : null}
          </div>
        )}

        {!isLoading && !errorMessage && data && data.items.length > 0 && (
          <>
            <ul className="career-roster__grid" aria-label="Wrestlers">
              {data.items.map((wrestler) => (
                <li key={wrestler.id}>
                  <RosterWrestlerCard
                    championships={titlesByHolder.get(wrestler.id) ?? []}
                    wrestler={wrestler}
                    currentTick={data.current_tick}
                  />
                </li>
              ))}
            </ul>

            {data.total_pages > 1 && (
              <nav
                className="career-roster__pagination"
                aria-label="Roster pagination"
              >
                <button
                  type="button"
                  disabled={data.page <= 1}
                  onClick={() => handlePageChange(data.page - 1)}
                  aria-label="Previous roster page"
                >
                  <ChevronLeft size={20} aria-hidden="true" />
                </button>
                <span>
                  Page <b>{data.page}</b> of {data.total_pages}
                </span>
                <button
                  type="button"
                  disabled={data.page >= data.total_pages}
                  onClick={() => handlePageChange(data.page + 1)}
                  aria-label="Next roster page"
                >
                  <ChevronRight size={20} aria-hidden="true" />
                </button>
              </nav>
            )}
          </>
        )}
      </div>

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
