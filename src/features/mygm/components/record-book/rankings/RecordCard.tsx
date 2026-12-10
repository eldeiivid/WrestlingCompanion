import type { CSSProperties, ReactNode } from "react";
import { Link } from "react-router-dom";

import {
  formatRecordValue,
  type RecordEntry,
  type RecordPresentation,
} from "../../../rules/recordBook";
import CareerSetupArtwork from "../../career-setup/CareerSetupArtwork";
import { RatingMeter } from "../../show-history/ShowDetailParts";

import "./RecordCard.scss";

interface RecordCardProps {
  entry: RecordEntry;
  unit: RecordPresentation["unit"];
  variant: "lead" | "podium" | "row";
  // Highest value of the ranking, for the bar of counted records
  leaderValue: number | null;
  brandLogoUrl: string | null;
}

function Shell({
  to,
  className,
  label,
  children,
}: {
  to: string | null;
  className: string;
  label: string;
  children: ReactNode;
}) {
  return to ? (
    <Link className={className} to={to} aria-label={label}>
      {children}
    </Link>
  ) : (
    <article className={className} aria-label={label}>
      {children}
    </article>
  );
}

// One ranking entry as a scene card (c-record-book.html §4 and §5): the faces (or the brand logo)
// on the record's texture, the rank, the name and the value. Podium cards stack the copy under the
// photo; rows keep the copy on the left half and the photo on the right half.
export default function RecordCard({
  entry,
  unit,
  variant,
  leaderValue,
  brandLogoUrl,
}: RecordCardProps) {
  const value = formatRecordValue(entry, unit);
  const hasFaces = entry.sides.some((side) =>
    side.faces.some((face) => face.src),
  );
  const label = `Rank ${entry.rank}${entry.isTied ? ", tied" : ""}: ${entry.name}, ${value.number} ${value.unit}`;
  const classes = [
    "record-card",
    `is-${variant}`,
    `is-${entry.texture}`,
  ].filter(Boolean);

  return (
    <Shell to={entry.to} className={classes.join(" ")} label={label}>
      {hasFaces ? (
        <span className="record-card__faces" aria-hidden="true">
          {entry.sides.map((side) => (
            <span
              key={side.key}
              className={`record-card__side${side.isLost ? " is-lost" : ""}`}
            >
              {side.faces.map((face) => (
                <CareerSetupArtwork
                  key={face.key}
                  src={face.src}
                  fallback={null}
                />
              ))}
            </span>
          ))}
        </span>
      ) : (
        entry.texture === "show" &&
        brandLogoUrl && (
          <span className="record-card__brand" aria-hidden="true">
            <CareerSetupArtwork src={brandLogoUrl} fallback={null} />
          </span>
        )
      )}
      {hasFaces && entry.hasVs && (
        <span className="record-card__vs" aria-hidden="true" />
      )}
      {entry.beltUrl && (
        <span className="record-card__belt" aria-hidden="true">
          <CareerSetupArtwork src={entry.beltUrl} fallback={null} />
        </span>
      )}

      <span className="record-card__rank" aria-hidden="true">
        {variant === "row" ? "" : "#"}
        {entry.rank}
        {entry.isTied && <small>Tied</small>}
      </span>

      <span className="record-card__copy">
        {(entry.pill || entry.context) && (
          <span className="record-card__tags">
            {entry.pill && (
              <span className="record-card__pill">{entry.pill}</span>
            )}
            {entry.context && (
              <span className="record-card__kick">{entry.context}</span>
            )}
          </span>
        )}
        <span className="record-card__name">{entry.name}</span>
        {entry.detail && (
          <span className="record-card__detail">{entry.detail}</span>
        )}
        <span className="record-card__value">
          <span className="record-card__number">
            <b>{value.number}</b>
            <small>{value.unit}</small>
          </span>
          {entry.isRating ? (
            <RatingMeter rating={entry.value} />
          ) : (
            variant === "row" &&
            leaderValue !== null &&
            leaderValue > 0 && (
              <span className="record-card__bar">
                <i
                  style={
                    {
                      "--w": `${Math.min(100, (entry.value / leaderValue) * 100)}%`,
                    } as CSSProperties
                  }
                />
              </span>
            )
          )}
        </span>
      </span>
    </Shell>
  );
}
