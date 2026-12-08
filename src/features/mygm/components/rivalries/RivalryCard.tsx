import { useId } from "react";

import type {
  RivalryListItem,
  RivalrySide,
} from "../../types/rivalries/rivalries.types";
import CareerSetupArtwork from "../career-setup/CareerSetupArtwork";
import RivalryLevelMeter from "../dashboard/rivalries/RivalryLevelMeter";
import { formatShortTick, plural } from "../roster/profile/profileFormat";
import RivalryActionsMenu from "./RivalryActionsMenu";
import {
  rivalryKindLabels,
  rivalryName,
  rivalrySide,
  sideNames,
} from "./rivalryFormat";

import "./RivalryCard.scss";

interface RivalryCardProps {
  rivalry: RivalryListItem;
  currentTick: number;
  isLead?: boolean;
  onOpen: () => void;
  onEdit: () => void;
  onFinish: () => void;
  onDelete: () => void;
}

// Rivalry card (c-rivalries.html §3): two faces with the brush VS, the level meter, and the menu
// on the corner. The name opens the rivalry detail.
export default function RivalryCard({
  rivalry,
  currentTick,
  isLead = false,
  onOpen,
  onEdit,
  onFinish,
  onDelete,
}: RivalryCardProps) {
  const headingId = useId();
  const name = rivalryName(rivalry);
  const resolved = rivalry.status === "resolved";
  const quiet = rivalry.status === "stale";
  const max = rivalry.level === 4;
  const kind = rivalryKindLabels[rivalry.kind];
  // "0 weeks" reads like a bug on a rivalry that started this week
  const weeks =
    rivalry.weeks_active > 0
      ? plural(rivalry.weeks_active, "week")
      : resolved
        ? "under a week"
        : "first week";
  const winner =
    resolved && rivalry.winning_side
      ? sideNames(rivalrySide(rivalry, rivalry.winning_side))
      : "";

  // Resolved: the winner keeps the colour, the other side (or both, with no winner) goes grey
  const isGrey = (side: RivalrySide) =>
    resolved && rivalry.winning_side !== side;

  const classes = [
    "rivalry-card",
    isLead ? "is-lead" : "",
    quiet ? "is-quiet" : "",
    resolved ? "is-resolved" : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <article className={classes} aria-labelledby={headingId}>
      <span className="rivalry-card__sides" aria-hidden="true">
        {([1, 2] as const).map((side) => (
          <span
            key={side}
            className={`rivalry-card__side${isGrey(side) ? " is-grey" : ""}`}
          >
            {rivalrySide(rivalry, side)
              .slice(0, 2)
              .map((member) => (
                <CareerSetupArtwork
                  key={member.wrestler_id}
                  src={member.image_url}
                  fallback={null}
                />
              ))}
          </span>
        ))}
      </span>
      <span className="rivalry-card__vs" aria-hidden="true" />
      {resolved && rivalry.winning_side && (
        <span
          className={`rivalry-card__winner is-side-${rivalry.winning_side}`}
          aria-hidden="true"
        >
          <span>Winner</span>
        </span>
      )}

      <RivalryActionsMenu
        rivalry={rivalry}
        name={name}
        onEdit={onEdit}
        onFinish={onFinish}
        onDelete={onDelete}
      />

      <span className="rivalry-card__badges">
        {resolved ? (
          <span className="rivalry-card__pill is-dim">
            Resolved
            {rivalry.ended_tick !== null
              ? ` · ${formatShortTick(rivalry.ended_tick)}`
              : ""}
          </span>
        ) : quiet ? (
          <span className="rivalry-card__pill is-dim">
            Inactive since {formatShortTick(rivalry.last_activity_tick)}
          </span>
        ) : (
          max && (
            <span className="rivalry-card__pill is-hot">
              Max level · ready for a finale
            </span>
          )
        )}
        <span className="rivalry-card__pill">{kind}</span>
      </span>

      <h3 id={headingId}>
        <button type="button" aria-haspopup="dialog" onClick={onOpen}>
          {name}
        </button>
      </h3>

      <span className="rivalry-card__row">
        {!resolved && <RivalryLevelMeter level={rivalry.level} />}
        <span className="rivalry-card__meta">
          {resolved ? (
            winner ? (
              <>
                <b>{winner}</b> won · {weeks}
              </>
            ) : (
              `No winner · ${weeks}`
            )
          ) : quiet ? (
            `Level ${rivalry.level} / 4 · ${plural(Math.max(0, currentTick - rivalry.last_activity_tick), "week")} without activity`
          ) : (
            `Level ${rivalry.level} / 4 · ${weeks} · since ${formatShortTick(rivalry.started_tick)}`
          )}
        </span>
      </span>
    </article>
  );
}
