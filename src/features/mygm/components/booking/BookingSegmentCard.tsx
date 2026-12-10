import { useId } from "react";
import {
  ChevronDown,
  ChevronUp,
  Coins,
  Hand,
  LoaderCircle,
  Mic2,
  Pencil,
  Swords,
  Trash2,
  Trophy,
} from "lucide-react";

import type { BookingSegmentSummary } from "../../types/booking/booking.types";
import CareerSetupArtwork from "../career-setup/CareerSetupArtwork";
import { Fact } from "../show-history/ShowDetailParts";
import {
  formatMoney,
  matchSides,
  segmentTitle,
  sideNames,
} from "./bookingPresentation";

import "./BookingSegmentCard.scss";

interface BookingSegmentCardProps {
  segment: BookingSegmentSummary;
  role: "Opener" | "Main event" | null;
  financesEnabled: boolean;
  editable: boolean;
  isBusy: boolean;
  isFirst: boolean;
  isLast: boolean;
  movingDirection: "up" | "down" | null;
  onMove: (direction: "up" | "down") => void;
  onEdit: () => void;
  onDelete: () => void;
}

// One segment of the running order (c-booking.html §3): the same scene card as the show detail,
// with the facts of what was booked and, on a draft, the tools to move, edit or delete it
export default function BookingSegmentCard({
  segment,
  role,
  financesEnabled,
  editable,
  isBusy,
  isFirst,
  isLast,
  movingDirection,
  onMove,
  onEdit,
  onDelete,
}: BookingSegmentCardProps) {
  const headingId = useId();
  const title = segmentTitle(segment);
  const isMain = role === "Main event";
  const cost =
    financesEnabled &&
    (BigInt(segment.cost) === 0n ? "Free" : formatMoney(segment.cost));

  const tools = editable && (
    <div
      className="booking-card__tools"
      role="group"
      aria-label={`Segment ${segment.position} actions`}
    >
      <button
        type="button"
        disabled={isBusy || isFirst}
        aria-label={`Move segment ${segment.position} up: ${title}`}
        onClick={() => onMove("up")}
      >
        {movingDirection === "up" ? (
          <LoaderCircle className="booking-card__spin" size={18} aria-hidden="true" />
        ) : (
          <ChevronUp size={18} aria-hidden="true" />
        )}
      </button>
      <button
        type="button"
        disabled={isBusy || isLast}
        aria-label={`Move segment ${segment.position} down: ${title}`}
        onClick={() => onMove("down")}
      >
        {movingDirection === "down" ? (
          <LoaderCircle className="booking-card__spin" size={18} aria-hidden="true" />
        ) : (
          <ChevronDown size={18} aria-hidden="true" />
        )}
      </button>
      <button
        type="button"
        disabled={isBusy}
        aria-label={`Edit segment ${segment.position}: ${title}`}
        onClick={onEdit}
      >
        <Pencil size={17} aria-hidden="true" />
      </button>
      <button
        type="button"
        disabled={isBusy}
        aria-label={`Delete segment ${segment.position}: ${title}`}
        onClick={onDelete}
      >
        <Trash2 size={17} aria-hidden="true" />
      </button>
    </div>
  );

  if (segment.kind === "promo") {
    const speakers = segment.participants.filter((p) => p.role !== "target");
    const targets = segment.participants.filter((p) => p.role === "target");
    const shown = [...speakers, ...targets]
      .filter((person) => person.image_url)
      .slice(0, 2);

    return (
      <article
        className={`booking-card is-promo${shown.length ? " has-faces" : ""}`}
        aria-labelledby={headingId}
        aria-busy={movingDirection !== null}
      >
        {shown.length > 0 && (
          <span
            className={`booking-card__promo-faces${shown.length > 1 ? " is-duo" : ""}`}
            aria-hidden="true"
          >
            {shown.map((person) => (
              <CareerSetupArtwork
                key={person.wrestler_id}
                src={person.image_url}
                fallback={null}
              />
            ))}
          </span>
        )}

        <div className="booking-card__copy">
          <span className="booking-card__kick">
            <Mic2 size={14} aria-hidden="true" />
            {segment.label}
          </span>
          <h3 id={headingId}>
            {speakers.length ? sideNames(speakers) : "Participants unavailable"}
            {targets.length > 0 && (
              <span className="booking-card__target"> → {sideNames(targets)}</span>
            )}
          </h3>
        </div>

        {cost && (
          <ul className="booking-card__facts">
            <Fact icon={<Coins size={16} aria-hidden="true" />}>
              <b>{cost}</b>
            </Fact>
          </ul>
        )}

        {tools}
      </article>
    );
  }

  const sides = matchSides(segment.participants);
  const isMulti = sides.length > 2;
  const hasFaces = segment.participants.some((person) => person.image_url);
  const classes = [
    "booking-card",
    "is-match",
    isMain && "is-main",
    isMulti && "is-multi",
    hasFaces && "has-faces",
  ].filter(Boolean);

  return (
    <article
      className={classes.join(" ")}
      aria-labelledby={headingId}
      aria-busy={movingDirection !== null}
    >
      {hasFaces && (
        <>
          <span
            className={`show-part-faces booking-card__faces${isMulti ? " is-multi" : ""}`}
            aria-hidden="true"
          >
            {sides.map((side, index) => (
              <span key={index} className="show-part-faces__side">
                {side.slice(0, 2).map((person) => (
                  <CareerSetupArtwork
                    key={person.wrestler_id}
                    src={person.image_url}
                    fallback={null}
                  />
                ))}
              </span>
            ))}
          </span>
          {sides.length === 2 && (
            <span className="show-part-vs booking-card__vs" aria-hidden="true" />
          )}
        </>
      )}

      <div className="booking-card__copy">
        {isMain && <span className="booking-card__label">Main event</span>}
        <div className="booking-card__tags">
          {role === "Opener" && <span className="booking-card__pill">Opener</span>}
          <span className="booking-card__kick">
            <Swords size={14} aria-hidden="true" />
            {segment.label}
            {segment.stipulation_name && ` · ${segment.stipulation_name}`}
          </span>
        </div>
        <h3 id={headingId}>
          {sides.length === 0 || isMulti
            ? sides.length === 0
              ? "Participants unavailable"
              : segment.label
            : sides.map((side, index) => (
                <span key={index}>
                  {index > 0 && <span className="booking-card__vs-word"> vs </span>}
                  {sideNames(side)}
                </span>
              ))}
        </h3>
        {isMulti && (
          <span className="booking-card__note">
            {sides.map(sideNames).join(" vs ")}
          </span>
        )}
      </div>

      <ul className="booking-card__facts">
        {segment.title && (
          <Fact
            isHot
            icon={
              segment.title.image_url ? (
                <img src={segment.title.image_url} alt="" loading="lazy" />
              ) : (
                <Trophy size={16} aria-hidden="true" />
              )
            }
          >
            <b>{segment.title.name}</b> on the line
          </Fact>
        )}
        {segment.interference && (
          <Fact icon={<Hand size={16} aria-hidden="true" />}>
            <b>{segment.interference.wrestler_name}</b> interferes on{" "}
            {segment.interference.target_wrestler_name}
          </Fact>
        )}
        {cost && (
          <Fact icon={<Coins size={16} aria-hidden="true" />}>
            <b>{cost}</b>
          </Fact>
        )}
      </ul>

      {tools}
    </article>
  );
}
