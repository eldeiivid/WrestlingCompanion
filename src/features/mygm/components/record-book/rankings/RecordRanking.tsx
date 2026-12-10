import { useId, useState } from "react";
import type { ReactNode } from "react";
import { ChevronLeft, ChevronRight, Medal, RefreshCw } from "lucide-react";

import type {
  RecordEntry,
  RecordPresentation,
} from "../../../rules/recordBook";
import RecordCard from "./RecordCard";

import "./RecordRanking.scss";

interface RecordRankingProps {
  presentation: RecordPresentation;
  isLoading: boolean;
  errorMessage: string;
  page: number;
  totalPages: number;
  totalCount: number;
  entries: RecordEntry[];
  brandLogoUrl: string | null;
  // Replaces the default empty state (WrestleMania before its first edition)
  empty?: ReactNode;
  onRetry: () => void;
  onPageChange: (page: number) => void;
}

// One ranking (c-record-book.html §3–§5): its head, then the top three as a podium on the first
// page and every other entry as a row card, then the pages
export default function RecordRanking({
  presentation,
  isLoading,
  errorMessage,
  page,
  totalPages,
  totalCount,
  entries,
  brandLogoUrl,
  empty,
  onRetry,
  onPageChange,
}: RecordRankingProps) {
  const headingId = useId();
  // The bars measure every row against the leader, also on later pages
  const [leaderValue, setLeaderValue] = useState<number | null>(null);
  const firstValue = page === 1 ? (entries[0]?.value ?? null) : null;
  if (firstValue !== null && firstValue !== leaderValue) {
    setLeaderValue(firstValue);
  }

  const podium = page === 1 ? entries.slice(0, 3) : [];
  const rows = page === 1 ? entries.slice(3) : entries;

  return (
    <section
      className="record-ranking"
      aria-labelledby={headingId}
      aria-busy={isLoading}
    >
      <header className="record-ranking__head">
        <h2 id={headingId}>{presentation.title}</h2>
        {!isLoading && !errorMessage && totalCount > 0 && (
          <span className="record-ranking__count" role="status">
            <b>{totalCount.toLocaleString("en-US")}</b>{" "}
            {totalCount === 1 ? "record" : "records"} · tied records share a
            rank
          </span>
        )}
        <button
          className="record-ranking__refresh"
          type="button"
          aria-label={`Refresh ${presentation.title.toLowerCase()}`}
          disabled={isLoading}
          onClick={onRetry}
        >
          <RefreshCw size={18} aria-hidden="true" />
        </button>
        <p>{presentation.description}</p>
      </header>

      {isLoading ? (
        <div className="record-ranking__loading" role="status">
          <span className="record-ranking__sr">Loading ranking</span>
          <div className="record-ranking__podium">
            <span className="record-ranking__skeleton is-lead" />
            <span className="record-ranking__skeleton" />
            <span className="record-ranking__skeleton" />
          </div>
        </div>
      ) : errorMessage ? (
        <div className="record-ranking__empty">
          <h3>The ranking could not be loaded</h3>
          <p role="alert">{errorMessage}</p>
          <button
            className="record-ranking__button"
            type="button"
            onClick={onRetry}
          >
            Try again
          </button>
        </div>
      ) : totalCount === 0 ? (
        (empty ?? (
          <div className="record-ranking__empty">
            <Medal size={34} aria-hidden="true" />
            <h3>A place in the record books awaits</h3>
            <p>{presentation.emptyMessage}</p>
          </div>
        ))
      ) : (
        <>
          {podium.length > 0 && (
            <ol className="record-ranking__podium">
              {podium.map((entry, index) => (
                <li key={entry.key} className={index === 0 ? "is-lead" : ""}>
                  <RecordCard
                    entry={entry}
                    unit={presentation.unit}
                    variant={index === 0 ? "lead" : "podium"}
                    leaderValue={leaderValue}
                    brandLogoUrl={brandLogoUrl}
                  />
                </li>
              ))}
            </ol>
          )}

          {rows.length > 0 && (
            <ol className="record-ranking__rows" start={rows[0].rank}>
              {rows.map((entry) => (
                <li key={entry.key}>
                  <RecordCard
                    entry={entry}
                    unit={presentation.unit}
                    variant="row"
                    leaderValue={leaderValue}
                    brandLogoUrl={brandLogoUrl}
                  />
                </li>
              ))}
            </ol>
          )}

          {totalPages > 1 && (
            <nav
              className="record-ranking__pages"
              aria-label={`${presentation.title} pages`}
            >
              <button
                type="button"
                aria-label="Previous page"
                disabled={page <= 1}
                onClick={() => onPageChange(page - 1)}
              >
                <ChevronLeft size={18} aria-hidden="true" />
              </button>
              <span>
                Page <b>{page}</b> of {totalPages}
              </span>
              <button
                type="button"
                aria-label="Next page"
                disabled={page >= totalPages}
                onClick={() => onPageChange(page + 1)}
              >
                <ChevronRight size={18} aria-hidden="true" />
              </button>
            </nav>
          )}
        </>
      )}
    </section>
  );
}
