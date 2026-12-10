import { useState } from "react";
import { CalendarDays, Star, Trophy } from "lucide-react";

import { matchTitle } from "../../rules/showDetail";
import type {
  ShowDetailEvent,
  ShowDetailMatch,
  ShowDetailSummary,
} from "../../types/show-history/showDetail.types";
import type { ShowHistoryType } from "../../types/show-history/showHistory.types";
import { MatchFaces, RatingMeter } from "./ShowDetailParts";

import "./ShowDetailHero.scss";

interface ShowDetailHeroProps {
  headingId: string;
  event: ShowDetailEvent;
  summary: ShowDetailSummary;
  segmentCount: number;
  mainEvent: ShowDetailMatch | null;
  bestMatch: ShowDetailMatch | null;
  brandLogoUrl: string | null;
}

const showTypeLabels: Record<ShowHistoryType, string> = {
  weekly: "Weekly show",
  go_home: "Go-home show",
  ple: "PLE",
  special: "Special show",
};

const dateFormatter = new Intl.DateTimeFormat("en-US", { dateStyle: "medium" });

function plural(count: number, word: string, many = `${word}s`) {
  return `${count} ${count === 1 ? word : many}`;
}

function BrandMark({ src, isPle }: { src: string | null; isPle: boolean }) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  return (
    <span className="show-hero__brand" aria-hidden="true">
      {src && src !== failedUrl ? (
        <img
          src={src}
          alt=""
          decoding="async"
          onError={() => setFailedUrl(src)}
        />
      ) : isPle ? (
        <Trophy size={72} strokeWidth={1.2} />
      ) : (
        <CalendarDays size={64} strokeWidth={1.2} />
      )}
    </span>
  );
}

// Show detail hero (c-show-detail.html §1): the main event faces over the show colour, the show's
// name and size, the match of the night and the show rating. The shade only covers the copy.
export default function ShowDetailHero({
  headingId,
  event,
  summary,
  segmentCount,
  mainEvent,
  bestMatch,
  brandLogoUrl,
}: ShowDetailHeroProps) {
  const isPle = event.show_type === "ple";
  const completed = event.completed_at ? new Date(event.completed_at) : null;
  const faces = mainEvent ? (
    <MatchFaces match={mainEvent} className="show-hero__faces" />
  ) : null;

  return (
    <header className={`show-hero${faces ? " has-faces" : ""}`}>
      {faces ?? (
        <BrandMark src={event.logo_url ?? brandLogoUrl} isPle={isPle} />
      )}

      <div className="show-hero__copy">
        <div className="show-hero__tags">
          <span className={`show-hero__pill${isPle ? " is-hot" : ""}`}>
            {showTypeLabels[event.show_type]}
          </span>
          <span className="show-hero__kick">
            Season {event.season} · Week {event.week}
            {completed && !Number.isNaN(completed.getTime()) && (
              <>
                {" · "}
                <time dateTime={event.completed_at ?? undefined}>
                  {dateFormatter.format(completed)}
                </time>
              </>
            )}
          </span>
        </div>
        <h1 id={headingId}>{event.name}</h1>
        <span className="show-hero__size">
          {plural(summary.match_count, "match", "matches")} ·{" "}
          {plural(summary.promo_count, "promo")}
          <span> · {plural(segmentCount, "segment")}</span>
        </span>
        {bestMatch && bestMatch.rating !== null && (
          <span className="show-hero__best">
            <span className="show-hero__pill is-hot">
              <Star size={13} aria-hidden="true" />
              Match of the night
            </span>
            <span>
              <b>{matchTitle(bestMatch)}</b> · {bestMatch.rating} / 5
            </span>
          </span>
        )}
      </div>

      <div className="show-hero__score">
        <span className="show-hero__label">Show rating</span>
        {event.rating === null ? (
          <span className="show-hero__unrated">Not rated</span>
        ) : (
          <span className="show-hero__rating">
            {event.rating.toFixed(2)}
            <small> / 5</small>
          </span>
        )}
        <RatingMeter rating={event.rating} />
      </div>
    </header>
  );
}
