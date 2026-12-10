import { useId, useState } from "react";
import { Link, useOutletContext } from "react-router-dom";
import {
  ChevronLeft,
  ChevronRight,
  Newspaper,
  RotateCw,
  Search,
  Tv,
} from "lucide-react";

import RivalryDetailModal from "../../components/dashboard/rivalries/RivalryDetailModal";
import NewsStoryCard from "../../components/news/NewsStoryCard";
import { useNewsHistory } from "../../hooks/news/useNewsHistory";
import { useMyGmCareerPath } from "../../hooks/useMyGmCareerPath";
import type { MyGmOutletContext } from "../../types/mygm.types";
import type { MyGmNewsItem } from "../../types/news/news.types";
import type { NewsEventType } from "../../types/news/newsHistory.types";

import "./NewsScreen.scss";

const typeTabs: { value: NewsEventType | "all"; label: string }[] = [
  { value: "all", label: "All news" },
  { value: "championship_won", label: "New champions" },
  { value: "championship_defended", label: "Defenses" },
  { value: "rivalry_started", label: "New rivalries" },
  { value: "rivalry_ended", label: "Ended rivalries" },
];

interface Week {
  key: string;
  season: number;
  week: number;
  // The show of the week, when every story on it came from the same one
  eventId: string | null;
  items: MyGmNewsItem[];
}

function plural(count: number, word: string, many = `${word}s`) {
  return `${count} ${count === 1 ? word : many}`;
}

// The API sorts by tick (newest first), so stories of a week are already together
function groupByWeek(items: MyGmNewsItem[]): Week[] {
  const weeks: Week[] = [];
  for (const item of items) {
    const key = `${item.season}:${item.week}`;
    const last = weeks.at(-1);
    if (last?.key === key) {
      last.items.push(item);
    } else {
      weeks.push({
        key,
        season: item.season,
        week: item.week,
        eventId: item.event_id,
        items: [item],
      });
    }
  }
  for (const week of weeks) {
    if (week.items.some((item) => item.event_id !== week.eventId)) {
      week.eventId = null;
    }
  }
  return weeks;
}

// News (c-news.html): story type tabs and search, the top story, then the feed week by week
export default function NewsScreen() {
  const careerPath = useMyGmCareerPath();
  const { career } = useOutletContext<MyGmOutletContext>();
  const headingId = useId();

  const [selectedRivalry, setSelectedRivalry] = useState<{
    careerId: string;
    feudId: string;
  } | null>(null);

  const {
    data,
    filters,
    page,
    isLoading,
    isSearching,
    errorMessage,
    updateFilters,
    resetFilters,
    goToPage,
    retry,
  } = useNewsHistory(career.id);

  const hasFilters = filters.eventType !== "all" || filters.search !== "";
  const selectedFeudId =
    selectedRivalry?.careerId === career.id ? selectedRivalry.feudId : null;

  // Page 1 of the whole feed opens with the newest story; filtered views are a plain list
  const items = data?.items ?? [];
  const lead = !hasFilters && page === 1 ? (items[0] ?? null) : null;
  const weeks = groupByWeek(lead ? items.slice(1) : items);

  const viewRivalry = (feudId: string) =>
    setSelectedRivalry({ careerId: career.id, feudId });
  const titleSlug = (item: MyGmNewsItem) =>
    "title" in item.data ? data?.titleSlugs.get(item.data.title.id) : undefined;

  function changePage(next: number) {
    goToPage(next);
    document.getElementById(headingId)?.scrollIntoView({
      block: "start",
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "instant"
        : "smooth",
    });
  }

  return (
    <section className="news-screen" aria-labelledby={headingId}>
      <header className="news-screen__head">
        <h1 id={headingId}>News</h1>
        <span className="news-screen__sub">
          {data && !isLoading ? (
            data.available_count > 0 ? (
              <>
                <b>{plural(data.available_count, "story", "stories")}</b>
                {lead && ` · latest Season ${lead.season} · Week ${lead.week}`}
              </>
            ) : (
              "Your career headlines"
            )
          ) : (
            " "
          )}
        </span>
        <button
          className="news-screen__icon"
          type="button"
          disabled={isLoading}
          aria-label="Refresh news"
          title="Refresh news"
          onClick={retry}
        >
          <RotateCw size={17} aria-hidden="true" />
        </button>
      </header>

      <div className="news-screen__tabs" role="group" aria-label="News type">
        {typeTabs.map((option) => (
          <button
            key={option.value}
            type="button"
            aria-pressed={filters.eventType === option.value}
            onClick={() => updateFilters({ eventType: option.value })}
          >
            {option.label}
          </button>
        ))}
      </div>

      <div className="news-screen__tools">
        <label className="news-screen__search">
          <span className="news-screen__sr">
            Search stories, wrestlers or titles
          </span>
          <Search size={18} aria-hidden="true" />
          <input
            type="search"
            placeholder="Search stories, wrestlers or titles"
            autoComplete="off"
            maxLength={200}
            value={filters.search}
            onChange={(event) => updateFilters({ search: event.target.value })}
          />
        </label>
        {hasFilters && data && !isLoading && (
          <>
            <span className="news-screen__count" role="status">
              <b>{plural(data.total_count, "story", "stories")}</b> of{" "}
              {data.available_count}
            </span>
            <button
              className="news-screen__clear"
              type="button"
              onClick={resetFilters}
            >
              Clear
            </button>
          </>
        )}
      </div>

      <div className="news-screen__body" aria-busy={isLoading}>
        {isLoading ? (
          <>
            {!hasFilters && page === 1 && (
              <span className="news-screen__skeleton is-lead" />
            )}
            <div className="news-screen__stories">
              <span className="news-screen__skeleton" />
              <span className="news-screen__skeleton" />
            </div>
            <p className="news-screen__sr" role="status">
              {isSearching ? "Searching news…" : "Loading news…"}
            </p>
          </>
        ) : errorMessage ? (
          <div className="news-screen__empty">
            <h2>News could not be loaded</h2>
            <p role="alert">{errorMessage}</p>
            <button
              className="news-screen__button"
              type="button"
              onClick={retry}
            >
              Try again
            </button>
          </div>
        ) : !data || items.length === 0 ? (
          <div className="news-screen__empty">
            {hasFilters ? (
              <Search size={30} aria-hidden="true" />
            ) : (
              <Newspaper size={30} aria-hidden="true" />
            )}
            <h2>
              {hasFilters
                ? "No matching stories"
                : "Your story is still being written"}
            </h2>
            <p>
              {hasFilters
                ? "Try another type or search for a wrestler or championship."
                : "Titles changing hands, successful defenses and rivalries starting or ending show up here when you close a show."}
            </p>
            {hasFilters ? (
              <button
                className="news-screen__button"
                type="button"
                onClick={resetFilters}
              >
                Show all news
              </button>
            ) : (
              <Link
                className="news-screen__button is-primary"
                to={`${careerPath}/booking`}
              >
                Book a show
              </Link>
            )}
          </div>
        ) : (
          <>
            {lead && (
              <NewsStoryCard
                item={lead}
                titleSlug={titleSlug(lead)}
                isLead
                onViewRivalry={viewRivalry}
              />
            )}

            {weeks.map((week) => (
              <section
                key={week.key}
                className="news-screen__week"
                aria-label={`Season ${week.season}, week ${week.week}`}
              >
                <div className="news-screen__week-head">
                  <span className="news-screen__when">
                    Week {week.week}
                    <small>Season {week.season}</small>
                  </span>
                  {week.eventId && (
                    <Link to={`${careerPath}/history/${week.eventId}`}>
                      <Tv size={16} aria-hidden="true" />
                      View show
                    </Link>
                  )}
                </div>
                <ul className="news-screen__stories">
                  {week.items.map((item) => (
                    <li key={item.id}>
                      <NewsStoryCard
                        item={item}
                        titleSlug={titleSlug(item)}
                        showShowLink={!week.eventId}
                        onViewRivalry={viewRivalry}
                      />
                    </li>
                  ))}
                </ul>
              </section>
            ))}

            {data.total_pages > 1 && (
              <nav className="news-screen__pages" aria-label="News pagination">
                <button
                  type="button"
                  disabled={page <= 1}
                  aria-label="Previous page"
                  onClick={() => changePage(page - 1)}
                >
                  <ChevronLeft size={20} aria-hidden="true" />
                </button>
                <span>
                  Page <b>{page}</b> of {data.total_pages}
                </span>
                <button
                  type="button"
                  disabled={page >= data.total_pages}
                  aria-label="Next page"
                  onClick={() => changePage(page + 1)}
                >
                  <ChevronRight size={20} aria-hidden="true" />
                </button>
              </nav>
            )}
          </>
        )}
      </div>

      {selectedFeudId && (
        <RivalryDetailModal
          key={`news-rivalry:${career.id}:${selectedFeudId}`}
          careerId={career.id}
          feudId={selectedFeudId}
          onClose={() => setSelectedRivalry(null)}
        />
      )}
    </section>
  );
}
