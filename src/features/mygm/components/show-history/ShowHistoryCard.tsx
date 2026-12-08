import { useId, useState } from "react";
import type { CSSProperties, ReactNode } from "react";
import { Link } from "react-router-dom";
import { CalendarPlus, ChevronRight, Trophy } from "lucide-react";

import type { ShowDetailMatchParticipant } from "../../types/show-history/showDetail.types";
import type {
  ShowHistoryItem,
  ShowHistoryType,
} from "../../types/show-history/showHistory.types";
import CareerSetupArtwork from "../career-setup/CareerSetupArtwork";

import "./ShowHistoryCard.scss";

const showTypeLabels: Record<ShowHistoryType, string> = {
  weekly: "Weekly show",
  go_home: "Go-home show",
  ple: "PLE",
  special: "Special show",
};

interface ShowHistoryCardProps {
  show: ShowHistoryItem;
  to: string;
  brandLogoUrl: string | null;
  // The newest show on page 1: the big recap card with its own buttons
  isLead?: boolean;
  bookingPath?: string;
}

function plural(count: number, word: string, many = `${word}s`) {
  return `${count} ${count === 1 ? word : many}`;
}

// Up to two sides of the main event: in a match of three or more sides, the winners and the next side
function mainEventSides(participants: ShowDetailMatchParticipant[]) {
  const bySide = new Map<number, ShowDetailMatchParticipant[]>();
  for (const participant of participants) {
    bySide.set(participant.side, [
      ...(bySide.get(participant.side) ?? []),
      participant,
    ]);
  }
  const sides = [...bySide.entries()]
    .sort(([first], [second]) => first - second)
    .map(([, members]) => members);
  if (sides.length <= 2) return { all: sides, shown: sides };
  const winner = sides.find((members) =>
    members.some((member) => member.result === "winner"),
  );
  const shown = winner
    ? [winner, sides.find((members) => members !== winner) ?? sides[0]]
    : sides.slice(0, 2);
  return { all: sides, shown };
}

// Five slanted slabs filled to the rating, like the rivalry level meter
function RatingMeter({ rating }: { rating: number | null }) {
  return (
    <span className="show-card__meter" aria-hidden="true">
      {[0, 1, 2, 3, 4].map((slab) => (
        <span
          key={slab}
          style={
            {
              "--fill": `${Math.max(0, Math.min(1, (rating ?? 0) - slab)) * 100}%`,
            } as CSSProperties
          }
        />
      ))}
    </span>
  );
}

function Score({ rating }: { rating: number | null }) {
  return (
    <span className="show-card__score">
      {rating === null ? (
        <span className="show-card__unrated">Not rated</span>
      ) : (
        <span className="show-card__rating">
          {rating.toFixed(2)}
          <small> / 5</small>
        </span>
      )}
      <RatingMeter rating={rating} />
    </span>
  );
}

function BrandMark({
  src,
  isPle,
  className,
}: {
  src: string | null;
  isPle: boolean;
  className: string;
}) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  return (
    <span className={className} aria-hidden="true">
      {src && src !== failedUrl ? (
        <img
          src={src}
          alt=""
          decoding="async"
          onError={() => setFailedUrl(src)}
        />
      ) : isPle ? (
        <Trophy size={40} strokeWidth={1.4} />
      ) : (
        <CalendarPlus size={36} strokeWidth={1.4} />
      )}
    </span>
  );
}

// Show history card (c-history.html): the main event faces behind the right half, the show's name,
// type and card size, and the rating. Without a main event (a show with no matches, or the history
// RPC before supabase/sql/mygm_show_history_main_event.sql) the brand logo takes the faces' place.
export default function ShowHistoryCard({
  show,
  to,
  brandLogoUrl,
  isLead = false,
  bookingPath,
}: ShowHistoryCardProps) {
  const headingId = useId();
  const isPle = show.show_type === "ple";
  const participants = show.main_event?.participants ?? [];
  const { all, shown } = mainEventSides(participants);
  const hasFaces = participants.some((person) => person.image_url);
  const decisive = show.main_event?.outcome === "decisive";
  const size = `${plural(show.match_count, "match", "matches")} · ${plural(show.promo_count, "promo")}`;
  const ratingLabel =
    show.rating === null ? "not rated" : `rated ${show.rating} of 5`;

  const mainLine: ReactNode =
    all.length > 1 ? (
      <span className="show-card__main">
        Main event:{" "}
        {all.map((members, index) => (
          <span key={index}>
            {index > 0 && " vs "}
            <b>{members.map((member) => member.name).join(" & ")}</b>
          </span>
        ))}
      </span>
    ) : null;

  const media = hasFaces ? (
    <>
      <span className="show-card__photos" aria-hidden="true">
        {shown.map((members, index) => (
          <span
            key={index}
            className={`show-card__side${decisive && members.every((member) => member.result === "loser") ? " is-grey" : ""}`}
          >
            {members.slice(0, 2).map((member) => (
              <CareerSetupArtwork
                key={member.wrestler_id}
                src={member.image_url}
                fallback={null}
              />
            ))}
          </span>
        ))}
      </span>
      {shown.length > 1 && (
        <span className="show-card__vs" aria-hidden="true" />
      )}
    </>
  ) : (
    <BrandMark
      src={show.logo_url ?? brandLogoUrl}
      isPle={isPle}
      className="show-card__brand"
    />
  );

  const className = [
    "show-card",
    isLead ? "is-lead" : "",
    isPle ? "is-ple" : "",
    hasFaces ? "has-faces" : "",
  ]
    .filter(Boolean)
    .join(" ");

  if (isLead) {
    return (
      <article className={className} aria-labelledby={headingId}>
        {media}
        <div className="show-card__copy">
          <div className="show-card__tags">
            <span className="show-card__label">Latest show</span>
            <span className={`show-card__pill${isPle ? " is-hot" : ""}`}>
              {showTypeLabels[show.show_type]}
            </span>
            <span className="show-card__kick">
              Season {show.season} · Week {show.week}
            </span>
          </div>
          <h2 id={headingId}>{show.name}</h2>
          <span className="show-card__size">{size}</span>
          {mainLine}
          <div className="show-card__actions">
            <Link className="show-card__button is-primary" to={to}>
              View results
              <ChevronRight size={17} aria-hidden="true" />
            </Link>
            {bookingPath && (
              <Link className="show-card__button" to={bookingPath}>
                Book next show
              </Link>
            )}
          </div>
        </div>
        <Score rating={show.rating} />
        <span className="show-card__sr">Show {ratingLabel}</span>
      </article>
    );
  }

  return (
    <Link
      className={className}
      to={to}
      aria-label={`View ${show.name}, ${showTypeLabels[show.show_type]}, ${ratingLabel}`}
    >
      {media}
      <span className="show-card__copy">
        <span className="show-card__tags">
          <span className={`show-card__pill${isPle ? " is-hot" : ""}`}>
            {showTypeLabels[show.show_type]}
          </span>
        </span>
        <h3>{show.name}</h3>
        <span className="show-card__size">{size}</span>
        {mainLine}
      </span>
      <Score rating={show.rating} />
      <ChevronRight className="show-card__go" size={20} aria-hidden="true" />
    </Link>
  );
}
