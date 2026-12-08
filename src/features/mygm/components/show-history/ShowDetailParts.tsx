import type { CSSProperties, ReactNode } from "react";
import { Swords } from "lucide-react";

import {
  isLosingSide,
  matchSides,
  rivalryName,
  sideNames,
} from "../../rules/showDetail";
import type {
  ShowDetailMatch,
  ShowDetailRivalry,
} from "../../types/show-history/showDetail.types";
import CareerSetupArtwork from "../career-setup/CareerSetupArtwork";

import "./ShowDetailParts.scss";

// Pieces shared by the show detail cards (c-show-detail.html)

// Five slanted slabs filled to the rating, as on the show history cards
export function RatingMeter({ rating }: { rating: number | null }) {
  return (
    <span className="show-part-meter" aria-hidden="true">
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

// Four slabs, as on the rivalry cards
export function LevelMeter({ level }: { level: number }) {
  return (
    <span className="show-part-level" aria-hidden="true">
      {[1, 2, 3, 4].map((slab) => (
        <span key={slab} className={slab <= level ? "is-on" : undefined} />
      ))}
    </span>
  );
}

// The faces of a match, side by side, the losers in grey; the brush VS between exactly two sides
export function MatchFaces({
  match,
  className,
}: {
  match: ShowDetailMatch;
  className: string;
}) {
  const sides = matchSides(match.participants);
  if (!match.participants.some((person) => person.image_url)) return null;
  const decisive = match.outcome === "decisive";
  return (
    <>
      <span
        className={`show-part-faces ${className}${sides.length > 2 ? " is-multi" : ""}`}
        aria-hidden="true"
      >
        {sides.map((side, index) => (
          <span
            key={index}
            className={`show-part-faces__side${decisive && isLosingSide(side) ? " is-grey" : ""}`}
          >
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
        <span className={`show-part-vs ${className}-vs`} aria-hidden="true" />
      )}
    </>
  );
}

// One thing the segment changed: a title, an interference, a rivalry, the cost
export function Fact({
  icon,
  isHot = false,
  children,
}: {
  icon?: ReactNode;
  isHot?: boolean;
  children: ReactNode;
}) {
  return (
    <li className={`show-part-fact${isHot ? " is-hot" : ""}`}>
      {icon}
      <span>{children}</span>
    </li>
  );
}

export function RivalryFact({ rivalry }: { rivalry: ShowDetailRivalry }) {
  if (rivalry.action === null || rivalry.action === "none") return null;
  const icon = <Swords size={16} aria-hidden="true" />;

  if (rivalry.action === "resolve") {
    const winners =
      rivalry.winning_side === null
        ? ""
        : sideNames(
            rivalry.members.filter(
              (member) => member.side === rivalry.winning_side,
            ),
          );
    return (
      <Fact icon={icon}>
        Rivalry ended · <b>{rivalryName(rivalry)}</b> ·{" "}
        {winners ? (
          <>
            <b>{winners}</b> wins it
          </>
        ) : (
          "no winner"
        )}
      </Fact>
    );
  }

  return (
    <Fact icon={icon} isHot={rivalry.action === "create"}>
      {rivalry.action === "create" ? "Rivalry started" : "Rivalry heats up"} ·{" "}
      <b>{rivalryName(rivalry)}</b>
      {rivalry.level_after !== null && (
        <>
          <span className="show-part-sr">
            {" "}
            · level {rivalry.level_after} of 4
          </span>
          <LevelMeter level={rivalry.level_after} />
        </>
      )}
    </Fact>
  );
}
