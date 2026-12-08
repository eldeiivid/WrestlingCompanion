import { useId, useState } from "react";
import { Link, useOutletContext, useParams } from "react-router-dom";
import { ChevronLeft, ListOrdered } from "lucide-react";

import ShowDetailHero from "../../components/show-history/ShowDetailHero";
import ShowDetailMatchCard from "../../components/show-history/ShowDetailMatchCard";
import ShowDetailPromoCard from "../../components/show-history/ShowDetailPromoCard";
import ShowDetailResults from "../../components/show-history/ShowDetailResults";
import { useMyGmCareerPath } from "../../hooks/useMyGmCareerPath";
import { useShowDetail } from "../../hooks/show-history/useShowDetail";
import { matchOfTheNight, matchRole } from "../../rules/showDetail";
import type { ShowDetailMatch } from "../../types/show-history/showDetail.types";
import type { MyGmOutletContext } from "../../types/mygm.types";

import "./ShowDetailScreen.scss";

type SegmentFilter = "all" | "match" | "promo";

const filters: { id: SegmentFilter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "match", label: "Matches" },
  { id: "promo", label: "Promos" },
];

// Show detail (c-show-detail.html): the hero, what the show did to the budget and the fans,
// then the running order with every match and promo in position
export default function ShowDetailScreen() {
  const careerPath = useMyGmCareerPath();
  const { career } = useOutletContext<MyGmOutletContext>();
  const { eventId } = useParams<{ eventId: string }>();
  const headingId = useId();
  const orderHeadingId = useId();
  const [filter, setFilter] = useState<SegmentFilter>("all");

  const { data, isLoading, errorMessage, retry } = useShowDetail(
    career.id,
    eventId,
  );

  const segments = [...(data?.segments ?? [])].sort(
    (first, second) => first.position - second.position,
  );
  const matches = segments.filter(
    (segment): segment is ShowDetailMatch => segment.kind === "match",
  );
  const mainEvent = matches.length ? matches[matches.length - 1] : null;
  const bestMatch = matchOfTheNight(matches);
  const shown = segments.filter(
    (segment) => filter === "all" || segment.kind === filter,
  );

  return (
    <section
      className="show-detail"
      aria-labelledby={headingId}
      aria-busy={isLoading}
    >
      <Link className="show-detail__back" to={`${careerPath}/history`}>
        <ChevronLeft size={18} aria-hidden="true" />
        Show history
      </Link>

      {isLoading ? (
        <div className="show-detail__loading" role="status">
          <span className="show-detail__sr" id={headingId}>
            Loading show details
          </span>
          <span className="show-detail__skeleton is-hero" />
          <span className="show-detail__skeleton is-results" />
          <span className="show-detail__skeleton" />
          <span className="show-detail__skeleton" />
        </div>
      ) : errorMessage || !data ? (
        <div className="show-detail__empty">
          <h1 id={headingId}>Show details could not be loaded</h1>
          <p role="alert">{errorMessage ?? "This show was not found."}</p>
          {eventId && (
            <button
              className="show-detail__button"
              type="button"
              onClick={retry}
            >
              Try again
            </button>
          )}
        </div>
      ) : (
        <>
          <ShowDetailHero
            headingId={headingId}
            event={data.event}
            summary={data.summary}
            segmentCount={segments.length}
            mainEvent={mainEvent}
            bestMatch={bestMatch}
            brandLogoUrl={career.brand_logo_url}
          />

          <ShowDetailResults summary={data.summary} />

          <section
            className="show-detail__order"
            aria-labelledby={orderHeadingId}
          >
            <div className="show-detail__shelf">
              <h2 id={orderHeadingId}>Running order</h2>
              <span>
                {segments.length}{" "}
                {segments.length === 1 ? "segment" : "segments"}
              </span>
              {segments.length > 0 && (
                <div
                  className="show-detail__filter"
                  role="group"
                  aria-label="Segments"
                >
                  {filters.map((option) => (
                    <button
                      key={option.id}
                      type="button"
                      aria-pressed={filter === option.id}
                      onClick={() => setFilter(option.id)}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {segments.length === 0 ? (
              <div className="show-detail__empty">
                <ListOrdered size={30} aria-hidden="true" />
                <h2>No segments recorded</h2>
                <p>This show was closed without matches or promos.</p>
              </div>
            ) : (
              <ol className="show-detail__list">
                {shown.map((segment) => (
                  <li key={segment.id}>
                    <span className="show-detail__pos" aria-hidden="true">
                      {String(segment.position).padStart(2, "0")}
                      <small>
                        {segment.kind === "match" ? "Match" : "Promo"}
                      </small>
                    </span>
                    {segment.kind === "match" ? (
                      <ShowDetailMatchCard
                        match={segment}
                        role={matchRole(segment, matches)}
                        isBest={segment.id === bestMatch?.id}
                        financesRecorded={data.summary.finances_recorded}
                      />
                    ) : (
                      <ShowDetailPromoCard
                        promo={segment}
                        financesRecorded={data.summary.finances_recorded}
                      />
                    )}
                  </li>
                ))}
              </ol>
            )}
          </section>
        </>
      )}
    </section>
  );
}
