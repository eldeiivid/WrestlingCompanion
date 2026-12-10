import { useId, useRef, useState } from "react";
import { Link, useOutletContext } from "react-router-dom";
import {
  ChevronDown,
  RotateCw,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";

import MarketBestAvailable from "../../components/market/MarketBestAvailable";
import MarketFilterDialog from "../../components/market/MarketFilterDialog";
import MarketWrestlerCard from "../../components/market/MarketWrestlerCard";
import SignWrestlerModal from "../../components/market/SignWrestlerModal";
import {
  categoryOptions,
  emptyMarketFilters,
  genderOptions,
  roleOptions,
  sortOptions,
} from "../../components/market/marketOptions";
import type { MarketFilterChoice } from "../../components/market/marketOptions";
import { useMarket } from "../../hooks/market/useMarket";
import { useMarketBestAvailable } from "../../hooks/market/useMarketBestAvailable";
import { useMyGmCareerPath } from "../../hooks/useMyGmCareerPath";
import { myGmWrestlerPath } from "../../routes/mygmPaths";
import type { MarketWrestler } from "../../types/market/market.types";
import type { SignWrestlerResult } from "../../types/market/marketContracts.types";
import type { MyGmOutletContext } from "../../types/mygm.types";

import "./MarketScreen.scss";

const PAGE_SIZE = 24;
const BEST_SIZE = 3;

const currencyFormatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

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

// Market (c-market.html): free agency header with the budget, the best available free agents,
// search + sort + a filter dialog, then free agent cards that sign straight from the list.
export default function MarketScreen() {
  const careerPath = useMyGmCareerPath();
  const { career, refreshCareer } = useOutletContext<MyGmOutletContext>();
  const headingId = useId();
  const resultsHeadingId = useId();
  const bodyRef = useRef<HTMLElement>(null);

  const [filtersOpen, setFiltersOpen] = useState(false);
  const [signing, setSigning] = useState<MarketWrestler | null>(null);
  const [signed, setSigned] = useState<{
    name: string;
    wrestlerId: string;
  } | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const {
    data,
    filters,
    availableClasses,
    page,
    isLoading,
    isSearching,
    errorMessage,
    updateFilters,
    resetFilters,
    goToPage,
    retry,
  } = useMarket(career.id, PAGE_SIZE);
  const best = useMarketBestAvailable(career.id, BEST_SIZE, reloadKey);

  const choice: MarketFilterChoice = {
    gender: filters.gender,
    role: filters.role,
    category: filters.category,
    primaryClass: filters.primaryClass,
  };
  const activeFilters = (
    Object.keys(choice) as (keyof MarketFilterChoice)[]
  ).filter((key) => choice[key] !== "all");
  const isFiltered = activeFilters.length > 0 || filters.search.trim() !== "";

  const firstResult =
    data && data.total_count > 0 ? (data.page - 1) * data.page_size + 1 : 0;
  const lastResult =
    data && data.items.length > 0 ? firstResult + data.items.length - 1 : 0;

  function reload() {
    retry();
    setReloadKey((previous) => previous + 1);
  }

  function handleSigned(result: SignWrestlerResult) {
    if (signing)
      setSigned({ name: signing.name, wrestlerId: result.wrestler_id });
    setSigning(null);
    refreshCareer();
    reload();
  }

  function handlePageChange(nextPage: number) {
    goToPage(nextPage);
    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    bodyRef.current?.scrollIntoView({
      block: "start",
      behavior: reduceMotion ? "instant" : "smooth",
    });
  }

  return (
    <section className="market-screen" aria-labelledby={headingId}>
      {/* 1. Free agency header: the budget is what limits every signing */}
      <header className="market-floor">
        <span className="market-floor__crowd" aria-hidden="true">
          {best?.map(
            (wrestler) =>
              wrestler.image_url && (
                <img
                  key={wrestler.market_key}
                  src={wrestler.image_url}
                  alt=""
                />
              ),
          )}
        </span>
        <div>
          <span className="market-floor__kick">Free agency</span>
          <h1 id={headingId}>Market</h1>
          <p>
            Scout the wrestlers who are not on any roster. When you sign one in
            your game, record the contract here.
          </p>
        </div>
        <dl className="market-floor__ledger">
          {career.finances_enabled && (
            <div className="is-money">
              <dt>Budget</dt>
              <dd>{currencyFormatter.format(BigInt(career.budget_total))}</dd>
            </div>
          )}
          <div>
            <dt>Free agents</dt>
            <dd>{data ? data.available_count : "—"}</dd>
          </div>
        </dl>
        <div className="market-floor__actions">
          <Link className="market-floor__more" to={`${careerPath}/roster`}>
            Your roster ›
          </Link>
          <button
            className="market-screen__icon"
            type="button"
            disabled={isLoading}
            onClick={reload}
            aria-label="Refresh market"
            title="Refresh market"
          >
            <RotateCw size={17} aria-hidden="true" />
          </button>
        </div>
      </header>

      {signed && (
        <p className="market-screen__signed" role="status">
          <span>
            <b>{signed.name}</b> joined your roster.
          </span>
          <Link to={myGmWrestlerPath(careerPath, signed.wrestlerId)}>
            View profile ›
          </Link>
          <button
            type="button"
            aria-label="Dismiss"
            onClick={() => setSigned(null)}
          >
            <X size={16} aria-hidden="true" />
          </button>
        </p>
      )}

      {/* 2. Best available */}
      <MarketBestAvailable items={best} onSign={setSigning} />

      {/* 3. Search, sort and filters */}
      <div className="market-screen__tools">
        <label className="market-screen__search">
          <span className="market-screen__sr">Search free agents</span>
          <Search size={18} aria-hidden="true" />
          <input
            type="search"
            placeholder="Search by name"
            autoComplete="off"
            maxLength={200}
            value={filters.search}
            onChange={(event) => updateFilters({ search: event.target.value })}
          />
        </label>

        <label className="market-screen__select">
          <span className="market-screen__sr">Sort free agents</span>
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

        <button
          className={`market-screen__filters${activeFilters.length > 0 ? " is-on" : ""}`}
          type="button"
          aria-haspopup="dialog"
          onClick={() => setFiltersOpen(true)}
        >
          <SlidersHorizontal size={16} aria-hidden="true" />
          Filters
          {activeFilters.length > 0 && (
            <b aria-label={`${activeFilters.length} active`}>
              {activeFilters.length}
            </b>
          )}
        </button>

        {activeFilters.length > 0 && (
          <div
            className="market-screen__active"
            role="group"
            aria-label="Active filters"
          >
            {activeFilters.map((key) => (
              <button
                key={key}
                className="market-screen__chip"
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
              className="market-screen__clear"
              type="button"
              onClick={() => updateFilters(emptyMarketFilters)}
            >
              Clear all
            </button>
          </div>
        )}
      </div>

      {/* 4. Free agents */}
      <section
        ref={bodyRef}
        className="market-screen__body"
        aria-labelledby={resultsHeadingId}
        aria-busy={isLoading || isSearching}
      >
        <header className="market-screen__results">
          <h2 id={resultsHeadingId}>Free agents</h2>
          {data && data.total_count > 0 && (
            <span role="status">
              {isFiltered
                ? `${data.total_count} ${data.total_count === 1 ? "matches" : "match"} your filters`
                : `Showing ${firstResult}–${lastResult} of ${data.total_count}`}
            </span>
          )}
        </header>

        {isLoading ? (
          <>
            <ul className="market-screen__grid" aria-hidden="true">
              {Array.from({ length: 12 }, (_, index) => (
                <li key={index} className="market-screen__skeleton" />
              ))}
            </ul>
            <p className="market-screen__sr" role="status">
              {isSearching ? "Searching free agents…" : "Loading free agents…"}
            </p>
          </>
        ) : errorMessage ? (
          <div className="market-screen__state">
            <p role="alert">{errorMessage}</p>
            <button type="button" onClick={retry}>
              Try again
            </button>
          </div>
        ) : data && data.items.length === 0 ? (
          <div className="market-screen__empty">
            <Search size={28} aria-hidden="true" />
            <div>
              <h3>
                {isFiltered ? "No free agents match" : "The market is empty"}
              </h3>
              <p>
                {isFiltered
                  ? "Try another name or clear some filters."
                  : "No wrestlers are available to sign right now."}
              </p>
            </div>
            {isFiltered && (
              <button type="button" onClick={resetFilters}>
                Clear filters
              </button>
            )}
          </div>
        ) : data ? (
          <>
            <ul className="market-screen__grid">
              {data.items.map((wrestler) => (
                <li key={wrestler.market_key}>
                  <MarketWrestlerCard wrestler={wrestler} onSign={setSigning} />
                </li>
              ))}
            </ul>

            {data.total_pages > 1 && (
              <nav
                className="market-screen__pages"
                aria-label="Free agent pages"
              >
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => handlePageChange(page - 1)}
                >
                  ‹ Previous
                </button>
                <span>
                  Page {page} of {data.total_pages}
                </span>
                <button
                  type="button"
                  disabled={page >= data.total_pages}
                  onClick={() => handlePageChange(page + 1)}
                >
                  Next ›
                </button>
              </nav>
            )}
          </>
        ) : null}
      </section>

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

      {signing && (
        <SignWrestlerModal
          key={signing.market_key}
          careerId={career.id}
          wrestler={
            signing.career_wrestler_id
              ? { source: "career", wrestlerId: signing.career_wrestler_id }
              : {
                  source: "catalog",
                  catalogWrestlerId: signing.catalog_wrestler_id!,
                }
          }
          wrestlerName={signing.name}
          wrestlerImage={signing.image_url}
          currentTick={career.current_tick}
          financesEnabled={career.finances_enabled}
          budgetAvailable={career.budget_total}
          onClose={() => setSigning(null)}
          onSigned={handleSigned}
        />
      )}
    </section>
  );
}
