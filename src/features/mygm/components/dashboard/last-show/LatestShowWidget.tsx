import { useId } from "react";
import type { CSSProperties } from "react";
import { Link } from "react-router-dom";
import { CalendarPlus } from "lucide-react";

import { useMyGmCareerPath } from "../../../hooks/useMyGmCareerPath";
import { useLatestShow } from "../../../hooks/dashboard/useLatestShow";
import type {
  ShowDetailMatch,
  ShowDetailMatchParticipant,
  ShowDetailTitle,
} from "../../../types/show-history/showDetail.types";
import type { ShowHistoryType } from "../../../types/show-history/showHistory.types";
import CareerSetupArtwork from "../../career-setup/CareerSetupArtwork";

import "./LatestShowWidget.scss";

interface LatestShowWidgetProps {
  careerId: string;
}

const showTypeLabels: Record<ShowHistoryType, string> = {
  weekly: "Weekly show",
  go_home: "Go-home show",
  ple: "PLE",
  special: "Special show",
};

const titleResultLabels: Record<ShowDetailTitle["result"], string> = {
  retained: "retains",
  changed: "new champion",
  awarded: "awarded",
  unrecorded: "result not recorded",
};

function getSides(match: ShowDetailMatch) {
  const sides = new Map<number, ShowDetailMatchParticipant[]>();
  for (const participant of match.participants) {
    sides.set(participant.side, [
      ...(sides.get(participant.side) ?? []),
      participant,
    ]);
  }
  return [...sides.entries()]
    .sort(([a], [b]) => a - b)
    .map(([, members]) => members);
}

// Stars filled to the rating (0–5, halves allowed), drawn as a clipped overlay
function Stars({ rating }: { rating: number | null }) {
  if (rating === null)
    return <span className="latest-show__stars is-empty">Not rated</span>;
  return (
    <span
      className="latest-show__stars"
      role="img"
      aria-label={`${rating} of 5 stars`}
    >
      <span className="latest-show__stars-track" aria-hidden="true">
        ★★★★★
        <span style={{ "--fill": `${(rating / 5) * 100}%` } as CSSProperties}>
          ★★★★★
        </span>
      </span>
      <b>{rating} / 5</b>
    </span>
  );
}

function MatchCard({
  match,
  role,
  to,
}: {
  match: ShowDetailMatch;
  role: string;
  to: string;
}) {
  const sides = getSides(match);
  const names = sides
    .map((members) => members.map((member) => member.name).join(" & "))
    .join(" vs ");
  const decided = match.outcome !== "draw" && match.outcome !== "no_contest";
  const kick = [role, match.titles.length > 0 ? "Title match" : null]
    .filter(Boolean)
    .join(" · ");

  return (
    <Link
      className={`latest-show__match${sides.length > 1 ? " is-vs" : ""}`}
      to={to}
    >
      <span className="latest-show__photos" aria-hidden="true">
        {sides.slice(0, 3).map((members, index) => {
          const face = members.find((member) => member.image_url) ?? members[0];
          const won =
            decided && members.some((member) => member.result === "winner");
          return (
            <span
              key={index}
              className={`latest-show__ph${decided ? (won ? " is-winner" : " is-loser") : ""}`}
            >
              {face && (
                <CareerSetupArtwork src={face.image_url} fallback={null} />
              )}
              {won && <span className="latest-show__win">Winner</span>}
            </span>
          );
        })}
      </span>

      <span className="latest-show__kick">{kick}</span>
      <h3>{names || "Participants not recorded"}</h3>
      <span className="latest-show__meta">
        {match.label}
        {match.stipulation_name ? ` · ${match.stipulation_name}` : ""}
        {!decided && ` · ${match.outcome === "draw" ? "Draw" : "No contest"}`}
        {match.titles.map((title) => (
          <span key={title.id} className="latest-show__title">
            {title.name} · {titleResultLabels[title.result]}
          </span>
        ))}
      </span>
      <Stars rating={match.rating} />
    </Link>
  );
}

// Dashboard · Latest show (STYLE-GUIDE §7 · c-dashboard.html): show banner + opener and main event.
export default function LatestShowWidget({ careerId }: LatestShowWidgetProps) {
  const careerPath = useMyGmCareerPath();
  const headingId = useId();
  const { data, isLoading, errorMessage, retry } = useLatestShow(careerId);

  const matches = data
    ? data.segments
        .filter(
          (segment): segment is ShowDetailMatch => segment.kind === "match",
        )
        .sort((first, second) => first.position - second.position)
    : [];
  const opener = matches[0];
  const mainEvent =
    matches.length > 1 ? matches[matches.length - 1] : undefined;
  const showPath = data ? `${careerPath}/history/${data.event.id}` : "";

  return (
    <section
      className="latest-show"
      aria-labelledby={headingId}
      aria-busy={isLoading}
    >
      <header className="latest-show__head">
        <h2 id={headingId}>Latest show</h2>
        <span>The results. The moments. The fallout.</span>
        <Link className="latest-show__more" to={`${careerPath}/history`}>
          Show history ›
        </Link>
      </header>

      {isLoading ? (
        <div className="latest-show__skeleton">
          <span />
          <span />
          <span />
          <p className="latest-show__sr" role="status">
            Loading the latest show…
          </p>
        </div>
      ) : errorMessage ? (
        <div className="latest-show__state">
          <p role="alert">{errorMessage}</p>
          <button type="button" onClick={retry}>
            Try again
          </button>
        </div>
      ) : !data ? (
        <div className="latest-show__empty">
          <CalendarPlus size={28} aria-hidden="true" />
          <div>
            <h3>Your first show is waiting.</h3>
            <p>
              Complete a show to see its rating, opening match and main event
              here.
            </p>
          </div>
          <Link to={`${careerPath}/booking`}>Open booking ›</Link>
        </div>
      ) : (
        <div className="latest-show__body">
          <Link className="latest-show__banner" to={showPath}>
            {data.event.logo_url && (
              <span className="latest-show__logo" aria-hidden="true">
                <CareerSetupArtwork src={data.event.logo_url} fallback={null} />
              </span>
            )}
            <span className="latest-show__event">
              <span className="latest-show__kick">
                Season {data.event.season} · Week {data.event.week}
              </span>
              <h3>{data.event.name}</h3>
              <span className="latest-show__meta">
                {showTypeLabels[data.event.show_type]} ·{" "}
                {data.summary.match_count}{" "}
                {data.summary.match_count === 1 ? "match" : "matches"} ·{" "}
                {data.summary.promo_count}{" "}
                {data.summary.promo_count === 1 ? "promo" : "promos"}
              </span>
            </span>
            <span className="latest-show__rating">
              <span className="latest-show__kick">Show rating</span>
              {data.event.rating === null ? (
                <b className="is-empty">Not recorded</b>
              ) : (
                <b>
                  {data.event.rating.toFixed(2)}
                  <small> / 5</small>
                </b>
              )}
            </span>
          </Link>

          {opener ? (
            <div className="latest-show__matches">
              <MatchCard
                match={opener}
                role={matches.length === 1 ? "Opener & main event" : "Opener"}
                to={showPath}
              />
              {mainEvent && (
                <MatchCard match={mainEvent} role="Main event" to={showPath} />
              )}
            </div>
          ) : (
            <p className="latest-show__note">
              No matches were recorded for this show.
            </p>
          )}
        </div>
      )}
    </section>
  );
}
