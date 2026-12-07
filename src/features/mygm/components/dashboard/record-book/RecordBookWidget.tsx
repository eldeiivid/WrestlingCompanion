import { useId, useRef, useState } from "react";
import type { KeyboardEvent } from "react";
import { Link } from "react-router-dom";

import { useMyGmCareerPath } from "../../../hooks/useMyGmCareerPath";
import { useRecordBookSummary } from "../../../hooks/record-book/useRecordBookSummary";
import type { RecordBookReign } from "../../../types/record-book/recordBook.types";
import CareerSetupArtwork from "../../career-setup/CareerSetupArtwork";

import "./RecordBookWidget.scss";

interface RecordBookWidgetProps {
  careerId: string;
}

type RecordCategoryId =
  | "longest_reigns"
  | "most_defenses"
  | "high_rated_matches"
  | "wrestlemania_main_events";

interface RecordRow {
  id: string;
  rank: number;
  name: string;
  description: string | null;
  metric: { value: number; unit: string };
  photos: (string | null)[];
  belt: string | null;
}

interface RecordCategory {
  id: RecordCategoryId;
  tabLabel: string;
  title: string;
  emptyMessage: string;
  entries: RecordRow[];
  href: string;
}

// Podium: the first three of each ranking; the full list lives in the Record Book screen
const PODIUM_SIZE = 3;

function getMetric(
  value: number,
  singular: string,
  plural: string,
): RecordRow["metric"] {
  return { value, unit: value === 1 ? singular : plural };
}

function getReignRows(
  reigns: RecordBookReign[],
  metric: "duration" | "defenses",
): RecordRow[] {
  return reigns.map((reign) => ({
    id: reign.reign_id,
    rank: reign.rank,
    name:
      reign.holders.map((holder) => holder.name).join(" & ") ||
      "Holder unavailable",
    description: reign.title.name + (reign.is_active ? " · Ongoing reign" : ""),
    metric:
      metric === "duration"
        ? getMetric(reign.duration_weeks, "week", "weeks")
        : getMetric(reign.defenses, "defense", "defenses"),
    photos: reign.holders.slice(0, 2).map((holder) => holder.image_url),
    belt: reign.title.image_url,
  }));
}

// Dashboard · Record Book (STYLE-GUIDE §7 · c-dashboard.html)
export default function RecordBookWidget({ careerId }: RecordBookWidgetProps) {
  const careerPath = useMyGmCareerPath();
  const headingId = useId();
  const tabsId = useId();
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const [activeCategory, setActiveCategory] =
    useState<RecordCategoryId>("longest_reigns");
  const { data, isLoading, errorMessage, retry } =
    useRecordBookSummary(careerId);
  const recordBookPath = `${careerPath}/record-book`;

  const categories: RecordCategory[] = [
    {
      id: "longest_reigns",
      tabLabel: "Reigns",
      title: "Longest reigns",
      emptyMessage: "No reigns with a completed week yet.",
      entries: data ? getReignRows(data.longest_reigns, "duration") : [],
      href: `${recordBookPath}?section=championships&record=longest_reigns`,
    },
    {
      id: "most_defenses",
      tabLabel: "Defenses",
      title: "Most successful defenses",
      emptyMessage: "No successful title defenses recorded yet.",
      entries: data ? getReignRows(data.most_defenses, "defenses") : [],
      href: `${recordBookPath}?section=championships&record=most_defenses`,
    },
    {
      id: "high_rated_matches",
      tabLabel: "4.5+ stars",
      title: "4.5+ star matches",
      emptyMessage: "No matches rated 4.5 stars or higher yet.",
      entries:
        data?.high_rated_wrestlers.map((entry) => ({
          id: entry.wrestler.id,
          rank: entry.rank,
          name: entry.wrestler.name,
          description: null,
          metric: getMetric(entry.match_count, "match", "matches"),
          photos: [entry.wrestler.image_url],
          belt: null,
        })) ?? [],
      href: `${recordBookPath}?section=matches&record=high_rated_matches`,
    },
    {
      id: "wrestlemania_main_events",
      tabLabel: "WrestleMania",
      title: "WrestleMania main events",
      emptyMessage: "No WrestleMania main event appearances recorded yet.",
      entries:
        data?.wrestlemania_main_eventers.map((entry) => ({
          id: entry.wrestler.id,
          rank: entry.rank,
          name: entry.wrestler.name,
          description: null,
          metric: getMetric(
            entry.appearance_count,
            "appearance",
            "appearances",
          ),
          photos: [entry.wrestler.image_url],
          belt: null,
        })) ?? [],
      href: `${recordBookPath}?section=wrestlemania&record=wrestlemania_main_events`,
    },
  ];

  function handleTabKeyDown(
    event: KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const last = categories.length - 1;
    const next =
      event.key === "ArrowRight"
        ? (index + 1) % categories.length
        : event.key === "ArrowLeft"
          ? (index - 1 + categories.length) % categories.length
          : event.key === "Home"
            ? 0
            : event.key === "End"
              ? last
              : null;
    if (next === null) return;
    event.preventDefault();
    setActiveCategory(categories[next].id);
    tabRefs.current[next]?.focus();
  }

  return (
    <section
      className="record-book-widget"
      aria-labelledby={headingId}
      aria-busy={isLoading}
    >
      <header className="record-book-widget__head">
        <h2 id={headingId}>Record Book</h2>
        <span>Milestones that define your career</span>
        <Link className="record-book-widget__more" to={recordBookPath}>
          Full record book ›
        </Link>
      </header>

      {isLoading ? (
        <div className="record-book-widget__podium">
          <span className="record-book-widget__skeleton" />
          <span className="record-book-widget__skeleton" />
          <span className="record-book-widget__skeleton" />
          <p className="record-book-widget__sr" role="status">
            Loading career records…
          </p>
        </div>
      ) : errorMessage ? (
        <div className="record-book-widget__state">
          <p role="alert">{errorMessage}</p>
          <button type="button" onClick={retry}>
            Try again
          </button>
        </div>
      ) : data ? (
        <>
          <div
            className="record-book-widget__tabs"
            role="tablist"
            aria-label="Career record categories"
          >
            {categories.map((category, index) => (
              <button
                ref={(element) => {
                  tabRefs.current[index] = element;
                }}
                key={category.id}
                id={`${tabsId}-tab-${category.id}`}
                type="button"
                role="tab"
                aria-selected={activeCategory === category.id}
                aria-controls={`${tabsId}-panel-${category.id}`}
                tabIndex={activeCategory === category.id ? 0 : -1}
                title={category.title}
                onClick={() => setActiveCategory(category.id)}
                onKeyDown={(event) => handleTabKeyDown(event, index)}
              >
                {category.tabLabel}
              </button>
            ))}
          </div>

          {categories.map((category) => (
            <div
              key={category.id}
              id={`${tabsId}-panel-${category.id}`}
              className="record-book-widget__panel"
              role="tabpanel"
              aria-labelledby={`${tabsId}-tab-${category.id}`}
              hidden={activeCategory !== category.id}
            >
              {category.entries.length === 0 ? (
                <p className="record-book-widget__empty">
                  {category.emptyMessage}
                </p>
              ) : (
                <ol
                  className="record-book-widget__podium"
                  aria-label={category.title}
                >
                  {category.entries.slice(0, PODIUM_SIZE).map((entry) => (
                    <li key={entry.id} value={entry.rank}>
                      <Link
                        className="record-book-widget__card"
                        to={category.href}
                      >
                        <span
                          className="record-book-widget__photos"
                          aria-hidden="true"
                        >
                          {entry.photos.map((photo, index) => (
                            <span
                              key={index}
                              className="record-book-widget__ph"
                            >
                              <CareerSetupArtwork src={photo} fallback={null} />
                            </span>
                          ))}
                        </span>
                        <span
                          className="record-book-widget__rank"
                          aria-hidden="true"
                        >
                          #{entry.rank}
                        </span>
                        {entry.belt && (
                          <span
                            className="record-book-widget__belt"
                            aria-hidden="true"
                          >
                            <CareerSetupArtwork
                              src={entry.belt}
                              fallback={null}
                            />
                          </span>
                        )}
                        <h3>
                          <span className="record-book-widget__sr">
                            Rank {entry.rank}:{" "}
                          </span>
                          {entry.name}
                        </h3>
                        {entry.description && (
                          <span className="record-book-widget__meta">
                            {entry.description}
                          </span>
                        )}
                        <span className="record-book-widget__metric">
                          <b>{entry.metric.value.toLocaleString("en-US")}</b>{" "}
                          {entry.metric.unit}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ol>
              )}
              <Link className="record-book-widget__ranking" to={category.href}>
                View full ranking: {category.title} ›
              </Link>
            </div>
          ))}
        </>
      ) : null}
    </section>
  );
}
