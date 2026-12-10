import { useId } from "react";
import type { CSSProperties } from "react";
import { Link } from "react-router-dom";
import { Trophy } from "lucide-react";

import { useMyGmCareerPath } from "../../../hooks/useMyGmCareerPath";
import type {
  WrestlerProfileMatch,
  WrestlerProfileMatchHistory,
} from "../../../types/roster/wrestlerProfile.types";
import type { ShowDetailMatchParticipant } from "../../../types/show-history/showDetail.types";
import CareerSetupArtwork from "../../career-setup/CareerSetupArtwork";

import "./WrestlerRecentMatches.scss";

interface WrestlerRecentMatchesProps {
  history: WrestlerProfileMatchHistory;
  wrestlerId: string;
}

// The form guide shows the latest results, oldest on the left
const FORM_SIZE = 5;

const resultLabels: Record<
  NonNullable<WrestlerProfileMatch["wrestler_result"]>,
  string
> = {
  winner: "Win",
  loser: "Loss",
  draw: "Draw",
  no_contest: "No contest",
};

const formLetters: Record<
  NonNullable<WrestlerProfileMatch["wrestler_result"]>,
  string
> = {
  winner: "W",
  loser: "L",
  draw: "D",
  no_contest: "NC",
};

function getInitials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0))
    .join("")
    .toUpperCase();
}

function formatRating(rating: number): string {
  return Number.isInteger(rating) ? String(rating) : rating.toFixed(1);
}

// Who stands across the ring: the winner when the profile wrestler lost, otherwise the first opponent
function getOpponents(match: WrestlerProfileMatch) {
  const opponents = match.participants.filter(
    (participant) => participant.side !== match.wrestler_side,
  );
  const sides = new Set(opponents.map((participant) => participant.side));
  const featured =
    opponents.find((participant) => participant.result === "winner") ??
    opponents[0] ??
    null;
  const label =
    sides.size > 1
      ? `${opponents.length} opponents`
      : opponents.map((participant) => participant.name).join(" & ");
  const winners = match.participants
    .filter((participant) => participant.result === "winner")
    .map((participant) => participant.name);

  return { opponents, featured, label, isMultiSide: sides.size > 1, winners };
}

function Face({
  participant,
  outcome,
}: {
  participant: ShowDetailMatchParticipant | null;
  outcome: "won" | "lost" | "";
}) {
  return (
    <span className={`wrestler-matches__ph ${outcome}`.trim()}>
      <span className="wrestler-matches__ini">
        {participant ? getInitials(participant.name) : "?"}
      </span>
      {participant && (
        <CareerSetupArtwork src={participant.image_url} fallback={null} />
      )}
    </span>
  );
}

// Wrestler profile · recent matches (c-wrestler-profile.html): form guide and face-off cards where
// the loser is dimmed, so the result reads at a glance.
export default function WrestlerRecentMatches({
  history,
  wrestlerId,
}: WrestlerRecentMatchesProps) {
  const careerPath = useMyGmCareerPath();
  const headingId = useId();
  const form = history.items
    .filter((match) => match.wrestler_result !== null)
    .slice(0, FORM_SIZE)
    .reverse();

  return (
    <section className="wrestler-matches" aria-labelledby={headingId}>
      <header className="wrestler-matches__head">
        <h2 id={headingId}>Recent matches</h2>
        {history.items.length > 0 && (
          <span>
            {history.items.length} of {history.total_count}
          </span>
        )}
        {form.length > 0 && (
          <span className="wrestler-matches__form">
            <small>Form</small>
            <span className="wrestler-matches__sr">
              Latest results, oldest first:{" "}
              {form
                .map((match) => resultLabels[match.wrestler_result!])
                .join(", ")}
            </span>
            {form.map((match) => (
              <span
                key={match.segment_id}
                className={`is-${match.wrestler_result}`}
                aria-hidden="true"
              >
                {formLetters[match.wrestler_result!]}
              </span>
            ))}
          </span>
        )}
      </header>

      {history.items.length === 0 ? (
        <p className="wrestler-matches__empty">No completed matches yet.</p>
      ) : (
        <ol
          className="wrestler-matches__list"
          aria-label="Recent matches, newest first"
        >
          {history.items.map((match) => {
            const self =
              match.participants.find(
                (participant) => participant.wrestler_id === wrestlerId,
              ) ?? null;
            const { opponents, featured, label, isMultiSide, winners } =
              getOpponents(match);
            const result = match.wrestler_result;
            const selfOutcome =
              result === "winner" ? "won" : result === "loser" ? "lost" : "";
            const rivalOutcome =
              result === "winner"
                ? "lost"
                : result === "loser" && featured?.result === "winner"
                  ? "won"
                  : "";
            const showLabel =
              match.event_kind === "weekly" ? "" : `${match.event_name} · `;

            return (
              <li key={match.segment_id}>
                <Link
                  className="wrestler-matches__bout"
                  to={`${careerPath}/history/${match.event_id}`}
                >
                  <span
                    className="wrestler-matches__faceoff"
                    aria-hidden="true"
                  >
                    <Face participant={self} outcome={selfOutcome} />
                    <Face participant={featured} outcome={rivalOutcome} />
                    <span className="wrestler-matches__vs" />
                    {opponents.length > 1 && (
                      <span className="wrestler-matches__more">
                        +{opponents.length - 1}
                      </span>
                    )}
                  </span>

                  <span className="wrestler-matches__body">
                    <span className="wrestler-matches__kick">
                      {showLabel}S{match.season} · W{match.week} · Segment{" "}
                      {match.position}
                    </span>
                    <h3>vs {label || "opponents not recorded"}</h3>
                    <span className="wrestler-matches__meta">
                      {match.format_name}
                      {match.stipulation_name
                        ? ` · ${match.stipulation_name}`
                        : ""}
                      {isMultiSide &&
                        winners.length > 0 &&
                        ` · Winner: ${winners.join(" & ")}`}
                      {match.is_title_match && (
                        <span className="wrestler-matches__title">
                          <Trophy size={11} aria-hidden="true" />
                          Title match
                        </span>
                      )}
                    </span>
                  </span>

                  <span className="wrestler-matches__verdict">
                    <span
                      className={`wrestler-matches__slab is-${result ?? "none"}`}
                    >
                      {result ? resultLabels[result] : "Not recorded"}
                    </span>
                    {match.rating === null ? (
                      <span className="wrestler-matches__unrated">
                        Not rated
                      </span>
                    ) : (
                      <span className="wrestler-matches__rating">
                        <span
                          className="wrestler-matches__stars"
                          style={
                            {
                              "--p": `${(match.rating / 5) * 100}%`,
                            } as CSSProperties
                          }
                          role="img"
                          aria-label={`${formatRating(match.rating)} of 5 stars`}
                        >
                          ★★★★★
                        </span>
                        <b aria-hidden="true">{formatRating(match.rating)}</b>
                      </span>
                    )}
                  </span>
                </Link>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
