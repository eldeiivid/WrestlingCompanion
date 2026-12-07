import { useRef, useState } from "react";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Plus,
  Search,
  SlidersHorizontal,
  UserRound,
  X,
} from "lucide-react";

import { useRosterCatalog } from "../../hooks/career-setup/useRosterCatalog";
import { ROSTER_PAGE_SIZE } from "../../services/career-setup/rosterService";
import type {
  RosterFilters,
  RosterSort,
  RosterWrestler,
} from "../../types/career-setup/roster.types";
import CareerSetupArtwork from "./CareerSetupArtwork";

import "./RosterStep.scss";

interface RosterStepProps {
  selectedWrestlers: RosterWrestler[];
  onSelectionChange: (wrestlers: RosterWrestler[]) => void;
}

const sortOptions: { value: RosterSort; label: string }[] = [
  { value: "name", label: "Name" },
  { value: "mic_skill", label: "Mic" },
  { value: "in_ring_skill", label: "Ring" },
];

type FilterKey = "gender" | "role" | "category" | "primaryClass";

interface FilterGroupProps<K extends FilterKey> {
  label: string;
  field: K;
  value: RosterFilters[K];
  options: { value: RosterFilters[K]; label: string }[];
  onChange: (field: K, value: RosterFilters[K]) => void;
}

function FilterGroup<K extends FilterKey>({
  label,
  field,
  value,
  options,
  onChange,
}: FilterGroupProps<K>) {
  return (
    <div className="roster-step__filter" role="group" aria-label={label}>
      <span className="roster-step__sub" aria-hidden="true">
        {label}
      </span>
      <div className="roster-step__pills">
        {options.map((option) => (
          <button
            key={option.value || "all"}
            type="button"
            aria-pressed={value === option.value}
            onClick={() => onChange(field, option.value)}
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  );
}

interface WrestlerCardProps {
  wrestler: RosterWrestler;
  selected: boolean;
  onToggle: () => void;
}

function WrestlerCard({ wrestler, selected, onToggle }: WrestlerCardProps) {
  const role = wrestler.default_role === "face" ? "Face" : "Heel";
  const primaryClass = wrestler.primary_class?.trim() || "Unclassified";

  return (
    <li>
      <button
        className="roster-card"
        type="button"
        aria-pressed={selected}
        aria-label={`${wrestler.name}, ${primaryClass}, ${role}`}
        onClick={onToggle}
      >
        <span className="roster-card__photo" aria-hidden="true">
          <CareerSetupArtwork
            src={wrestler.image_url}
            fallback={<UserRound size={64} strokeWidth={1.1} />}
          />
        </span>
        <span className="roster-card__toggle" aria-hidden="true">
          {selected ? <Check size={16} strokeWidth={3} /> : <Plus size={16} strokeWidth={2.5} />}
        </span>
        <span className="roster-card__name">{wrestler.name}</span>
        <span className="roster-card__meta" aria-hidden="true">
          <span>{primaryClass}</span>
          <span className={`roster-card__role is-${wrestler.default_role}`}>{role}</span>
        </span>
        <span className="roster-card__stats">
          <span>
            Mic<b>{wrestler.mic_skill ?? "—"}</b>
          </span>
          <span>
            Ring<b>{wrestler.in_ring_skill ?? "—"}</b>
          </span>
        </span>
      </button>
    </li>
  );
}

// Step 02 · Roster (STYLE-GUIDE §7). Back, Next and the selection count live in the setup action bar.
export default function RosterStep({ selectedWrestlers, onSelectionChange }: RosterStepProps) {
  const {
    filters,
    page,
    wrestlers,
    primaryClasses,
    total,
    totalPages,
    isLoading,
    errorMessage,
    updateFilter,
    changePage,
    retry,
  } = useRosterCatalog();

  const [filtersOpen, setFiltersOpen] = useState(false);
  const resultsRef = useRef<HTMLParagraphElement>(null);

  const selectedIds = new Set(selectedWrestlers.map((wrestler) => wrestler.id));

  const activeFilterCount = [
    filters.gender,
    filters.primaryClass,
    filters.role,
    filters.category,
  ].filter(Boolean).length;

  function toggleWrestler(wrestler: RosterWrestler) {
    onSelectionChange(
      selectedIds.has(wrestler.id)
        ? selectedWrestlers.filter((selected) => selected.id !== wrestler.id)
        : [...selectedWrestlers, wrestler],
    );
  }

  function goToPage(nextPage: number) {
    changePage(nextPage);
    const results = resultsRef.current;
    if (results && results.getBoundingClientRect().top < 0) {
      results.scrollIntoView({ block: "start" });
    }
  }

  function clearFilters() {
    updateFilter("gender", "");
    updateFilter("role", "");
    updateFilter("category", "");
    updateFilter("primaryClass", "");
  }

  return (
    <section className="roster-step" aria-labelledby="roster-step-title">
      <header className="roster-step__heading">
        <h2 id="roster-step-title">Build your starting roster.</h2>
        <p>Pick the wrestlers on your brand in your save. You need at least one.</p>
      </header>

      <div className="roster-step__tools">
        <label className="roster-step__search">
          <Search size={18} aria-hidden="true" />
          <span className="roster-step__sr">Find a wrestler</span>
          <input
            type="search"
            placeholder="Find a wrestler"
            autoComplete="off"
            maxLength={100}
            value={filters.search}
            onChange={(event) => updateFilter("search", event.target.value)}
          />
          {filters.search && (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => updateFilter("search", "")}
            >
              <X size={16} aria-hidden="true" />
            </button>
          )}
        </label>

        <div className="roster-step__pills" role="group" aria-label="Sort wrestlers">
          {sortOptions.map((option) => (
            <button
              key={option.value}
              type="button"
              aria-pressed={filters.sort === option.value}
              onClick={() => updateFilter("sort", option.value)}
            >
              {option.label}
            </button>
          ))}
        </div>

        <div className="roster-step__pills">
          <button
            type="button"
            aria-expanded={filtersOpen}
            aria-controls="roster-filters"
            aria-pressed={filtersOpen || activeFilterCount > 0}
            onClick={() => setFiltersOpen((open) => !open)}
          >
            <SlidersHorizontal size={15} aria-hidden="true" />
            Filters{activeFilterCount > 0 && ` · ${activeFilterCount}`}
          </button>
        </div>
      </div>

      <div className="roster-step__filters" id="roster-filters" hidden={!filtersOpen}>
        <FilterGroup
          label="Gender"
          field="gender"
          value={filters.gender}
          options={[
            { value: "", label: "All" },
            { value: "male", label: "Men" },
            { value: "female", label: "Women" },
          ]}
          onChange={updateFilter}
        />
        <FilterGroup
          label="Role"
          field="role"
          value={filters.role}
          options={[
            { value: "", label: "All" },
            { value: "face", label: "Face" },
            { value: "heel", label: "Heel" },
          ]}
          onChange={updateFilter}
        />
        <FilterGroup
          label="Category"
          field="category"
          value={filters.category}
          options={[
            { value: "", label: "All" },
            { value: "active", label: "Active" },
            { value: "legend", label: "Legend" },
            { value: "local", label: "Local" },
          ]}
          onChange={updateFilter}
        />
        {primaryClasses.length > 0 && (
          <FilterGroup
            label="Class"
            field="primaryClass"
            value={filters.primaryClass}
            options={[
              { value: "", label: "All" },
              ...primaryClasses.map((item) => ({ value: item, label: item })),
            ]}
            onChange={updateFilter}
          />
        )}
        {activeFilterCount > 0 && (
          <button className="roster-step__link" type="button" onClick={clearFilters}>
            Clear filters
          </button>
        )}
      </div>

      {selectedWrestlers.length > 0 && (
        <details className="roster-step__picks">
          <summary>
            Your roster <b>{selectedWrestlers.length}</b>
            <span className="roster-step__picks-hint">Review ›</span>
          </summary>
          <ul aria-label="Selected wrestlers">
            {selectedWrestlers.map((wrestler) => (
              <li key={wrestler.id}>
                <span className="roster-step__pick-photo" aria-hidden="true">
                  <CareerSetupArtwork src={wrestler.image_url} fallback={<UserRound size={18} />} />
                </span>
                <span>{wrestler.name}</span>
                <button
                  type="button"
                  aria-label={`Remove ${wrestler.name}`}
                  onClick={() => toggleWrestler(wrestler)}
                >
                  <X size={15} aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        </details>
      )}

      <div className="roster-step__catalog" aria-busy={isLoading}>
        {errorMessage ? (
          <div className="roster-step__state">
            <p role="alert">{errorMessage}</p>
            <button className="roster-step__retry cut-s" type="button" onClick={retry}>
              Try again
            </button>
          </div>
        ) : isLoading && wrestlers.length === 0 ? (
          <ul className="roster-step__grid" aria-label="Loading wrestlers">
            {Array.from({ length: ROSTER_PAGE_SIZE }, (_, index) => (
              <li key={index} className="roster-step__skeleton" />
            ))}
          </ul>
        ) : wrestlers.length === 0 ? (
          <div className="roster-step__state">
            <Search size={28} aria-hidden="true" />
            <h3>No wrestlers found.</h3>
            <p>Try another name or adjust your filters.</p>
          </div>
        ) : (
          <>
            <p className="roster-step__results" ref={resultsRef} role="status">
              <b>{total}</b> {total === 1 ? "wrestler" : "wrestlers"}
              {totalPages > 1 && ` · page ${page} of ${totalPages}`}
            </p>
            <ul className={`roster-step__grid${isLoading ? " is-loading" : ""}`}>
              {wrestlers.map((wrestler) => (
                <WrestlerCard
                  key={wrestler.id}
                  wrestler={wrestler}
                  selected={selectedIds.has(wrestler.id)}
                  onToggle={() => toggleWrestler(wrestler)}
                />
              ))}
            </ul>
          </>
        )}
      </div>

      {!errorMessage && totalPages > 1 && (
        <nav className="roster-step__pager" aria-label="Roster pages">
          <button
            type="button"
            disabled={isLoading || page <= 1}
            onClick={() => goToPage(page - 1)}
            aria-label="Previous page"
          >
            <ChevronLeft size={20} aria-hidden="true" />
          </button>
          <span>
            {page} / {totalPages}
          </span>
          <button
            type="button"
            disabled={isLoading || page >= totalPages}
            onClick={() => goToPage(page + 1)}
            aria-label="Next page"
          >
            <ChevronRight size={20} aria-hidden="true" />
          </button>
        </nav>
      )}
    </section>
  );
}
