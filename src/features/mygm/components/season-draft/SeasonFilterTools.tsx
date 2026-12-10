import type { ReactNode } from "react";
import { Search, SlidersHorizontal, X } from "lucide-react";

import "./SeasonFilterTools.scss";

export interface SeasonFilterChip {
  key: string;
  label: string;
  value: string;
}

interface SeasonFilterToolsProps {
  search: string;
  searchLabel: string;
  placeholder: string;
  /** The tool between the search and the Filters button: sort, or a quick pick */
  extra: ReactNode;
  chips: SeasonFilterChip[];
  onSearch: (value: string) => void;
  onOpenFilters: () => void;
  onRemove: (key: string) => void;
  onClear: () => void;
}

// Search, one more tool and the Filters button as in the market (c-season.html); the applied
// filters stay under it as removable pills. On phones the search takes its own row.
export default function SeasonFilterTools({
  search,
  searchLabel,
  placeholder,
  extra,
  chips,
  onSearch,
  onOpenFilters,
  onRemove,
  onClear,
}: SeasonFilterToolsProps) {
  return (
    <div className="season-tools">
      <label className="season-tools__search">
        <span className="season-tools__sr">{searchLabel}</span>
        <Search size={18} aria-hidden="true" />
        <input
          type="search"
          placeholder={placeholder}
          autoComplete="off"
          maxLength={200}
          value={search}
          onChange={(event) => onSearch(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") event.preventDefault();
          }}
        />
      </label>

      {extra}

      <button
        className="season-tools__filters"
        type="button"
        aria-haspopup="dialog"
        onClick={onOpenFilters}
      >
        <SlidersHorizontal size={16} aria-hidden="true" />
        Filters
        {chips.length > 0 && (
          <b aria-label={`${chips.length} active`}>{chips.length}</b>
        )}
      </button>

      {chips.length > 0 && (
        <div className="season-tools__active" role="group" aria-label="Active filters">
          {chips.map((chip) => (
            <button
              key={chip.key}
              className="season-tools__chip"
              type="button"
              aria-label={`Remove filter ${chip.label}: ${chip.value}`}
              onClick={() => onRemove(chip.key)}
            >
              <small>{chip.label}</small>
              {chip.value}
              <X size={14} aria-hidden="true" />
            </button>
          ))}
          <button className="season-tools__clear" type="button" onClick={onClear}>
            Clear all
          </button>
        </div>
      )}
    </div>
  );
}
