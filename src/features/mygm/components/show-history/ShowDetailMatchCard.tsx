import { useId } from "react";
import { Coins, Hand, Star, Trophy } from "lucide-react";

import {
  formatAmount,
  isWinningSide,
  matchSides,
  moneyFormatter,
  segmentRivalries,
  sideNames,
} from "../../rules/showDetail";
import type {
  ShowDetailMatch,
  ShowDetailTitleResult,
} from "../../types/show-history/showDetail.types";
import { Fact, MatchFaces, RatingMeter, RivalryFact } from "./ShowDetailParts";

import "./ShowDetailMatchCard.scss";

interface ShowDetailMatchCardProps {
  match: ShowDetailMatch;
  role: "Main event" | "Opener" | null;
  isBest: boolean;
  financesRecorded: boolean;
}

const titleResultLabels: Record<ShowDetailTitleResult, string> = {
  retained: "Successful defense",
  changed: "New champion",
  awarded: "Vacant title awarded",
  unrecorded: "Result not recorded",
};

// A match of the running order (c-show-detail.html §3): names and result on the left, the faces with
// the brush VS on the right; the main event is taller and lit by a spotlight
export default function ShowDetailMatchCard({
  match,
  role,
  isBest,
  financesRecorded,
}: ShowDetailMatchCardProps) {
  const headingId = useId();
  const sides = matchSides(match.participants);
  const isMulti = sides.length > 2;
  const isMain = role === "Main event";
  const winners = sides.find(isWinningSide);
  const cost = financesRecorded
    ? formatAmount(match.cost, moneyFormatter)
    : null;

  const classes = [
    "show-match",
    isMain && "is-main",
    isMulti && "is-multi",
  ].filter(Boolean);

  return (
    <article className={classes.join(" ")} aria-labelledby={headingId}>
      <MatchFaces match={match} className="show-match__faces" />

      <div className="show-match__copy">
        {isMain && <span className="show-match__label">Main event</span>}
        <div className="show-match__tags">
          {role && !isMain && <span className="show-match__pill">{role}</span>}
          {isBest && (
            <span className="show-match__pill is-hot">
              <Star size={13} aria-hidden="true" />
              Match of the night
            </span>
          )}
          <span className="show-match__kick">
            {match.label}
            {match.stipulation_name && ` · ${match.stipulation_name}`}
          </span>
        </div>

        <h3 id={headingId}>
          {isMulti || sides.length === 0
            ? match.label
            : sides.map((side, index) => (
                <span key={index}>
                  {index > 0 && <span className="show-match__vs"> vs </span>}
                  {sideNames(side)}
                </span>
              ))}
        </h3>

        {isMulti && (
          <span className="show-match__note">
            {sides.map(sideNames).join(" vs ")}
          </span>
        )}
        {sides.length === 0 && (
          <span className="show-match__note">Participants not recorded</span>
        )}
        <span className="show-match__note">
          {match.outcome === "draw" ? (
            "Ended in a draw"
          ) : match.outcome === "no_contest" ? (
            "No contest"
          ) : winners ? (
            <>
              {winners.length > 1 ? "Winners" : "Winner"}:{" "}
              <b>{sideNames(winners)}</b>
            </>
          ) : (
            "Result not recorded"
          )}
        </span>

        <span className="show-match__rating">
          <span className="show-match__sr">Match rating: </span>
          {match.rating === null ? (
            <span className="show-match__unrated">Not rated</span>
          ) : (
            <>
              {match.rating}
              <small> / 5</small>
            </>
          )}
          <RatingMeter rating={match.rating} />
        </span>
      </div>

      <ul className="show-match__facts">
        {match.titles.map((title) => (
          <Fact
            key={title.id}
            isHot={title.result === "changed" || title.result === "awarded"}
            icon={
              title.image_url ? (
                <img src={title.image_url} alt="" loading="lazy" />
              ) : (
                <Trophy size={16} aria-hidden="true" />
              )
            }
          >
            <b>{title.name}</b> · {titleResultLabels[title.result]}
          </Fact>
        ))}
        {match.interference && (
          <Fact icon={<Hand size={16} aria-hidden="true" />}>
            <b>{match.interference.wrestler_name}</b> interfered on{" "}
            {match.interference.target_wrestler_name}
          </Fact>
        )}
        {segmentRivalries(match).map((rivalry, index) => (
          <RivalryFact key={rivalry.id ?? index} rivalry={rivalry} />
        ))}
        {cost && (
          <Fact icon={<Coins size={16} aria-hidden="true" />}>
            Cost <b>{cost}</b>
          </Fact>
        )}
      </ul>
    </article>
  );
}
