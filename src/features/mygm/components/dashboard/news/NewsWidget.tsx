import { useId, useState } from "react";
import { Link } from "react-router-dom";

import { useMyGmCareerPath } from "../../../hooks/useMyGmCareerPath";
import { useMyGmNews } from "../../../hooks/news/useMyGmNews";
import type { MyGmNewsItem } from "../../../types/news/news.types";
import NewsCarousel from "./NewsCarousel";

import "./NewsWidget.scss";

interface NewsWidgetProps {
  careerId: string;
}

type NewsFilter = "all" | "title" | "rivalry";

const filters: { value: NewsFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "title", label: "Titles" },
  { value: "rivalry", label: "Rivalries" },
];

function isRivalryNews(item: MyGmNewsItem) {
  return (
    item.event_type === "rivalry_started" || item.event_type === "rivalry_ended"
  );
}

// Dashboard · Career news (STYLE-GUIDE §7, §10 · c-dashboard.html)
export default function NewsWidget({ careerId }: NewsWidgetProps) {
  const careerPath = useMyGmCareerPath();
  const headingId = useId();
  const [filter, setFilter] = useState<NewsFilter>("all");

  const { data, isLoading, errorMessage, retry } = useMyGmNews(careerId);
  const items = data?.items ?? [];
  const hasBothKinds =
    items.some(isRivalryNews) && items.some((item) => !isRivalryNews(item));
  const activeFilter = hasBothKinds ? filter : "all";
  const visibleItems =
    activeFilter === "all"
      ? items
      : items.filter(
          (item) => isRivalryNews(item) === (activeFilter === "rivalry"),
        );

  return (
    <section
      className="news-widget"
      aria-labelledby={headingId}
      aria-busy={isLoading}
    >
      <header className="news-widget__head">
        <h2 id={headingId}>Career news</h2>

        {hasBothKinds && (
          <div
            className="news-widget__filters"
            role="group"
            aria-label="Filter news"
          >
            {filters.map((option) => (
              <button
                key={option.value}
                type="button"
                aria-pressed={activeFilter === option.value}
                onClick={() => setFilter(option.value)}
              >
                {option.label}
              </button>
            ))}
          </div>
        )}

        <Link className="news-widget__more" to={`${careerPath}/news`}>
          All news ›
        </Link>
      </header>

      {isLoading ? (
        <div className="news-widget__skeleton">
          <span />
          <span />
          <p className="news-widget__sr" role="status">
            Loading career news…
          </p>
        </div>
      ) : errorMessage ? (
        <div className="news-widget__error">
          <p role="alert">{errorMessage}</p>
          <button type="button" onClick={retry}>
            Try again
          </button>
        </div>
      ) : (
        <NewsCarousel careerId={careerId} items={visibleItems} />
      )}
    </section>
  );
}
