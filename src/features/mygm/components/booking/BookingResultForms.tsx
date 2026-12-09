import { useId } from "react";
import type { CSSProperties, ReactNode } from "react";
import { Check, Repeat2, Shuffle, Trophy, UserRound } from "lucide-react";

import {
  getPromoEffectField,
  isValidPromoEffectAmount,
} from "../../rules/booking/promoResultsRules";
import { getPromoAutomaticEffect } from "../../rules/booking/promoAutomaticEffectsRules";
import type { BookingSegmentSummary } from "../../types/booking/booking.types";
import type {
  BookingMatchRatingOption,
  BookingMatchResultDraft,
  BookingPromoRatingOption,
  BookingPromoResultDraft,
  BookingPromoWrestlerState,
} from "../../types/booking/bookingResults.types";
import CareerSetupArtwork from "../career-setup/CareerSetupArtwork";
import { matchSides, segmentPeople, sideNames } from "./bookingPresentation";

// Results of one segment (c-booking-results.html §1): the scene head and the forms

type MatchSegment = Extract<BookingSegmentSummary, { kind: "match" }>;
type PromoSegment = Extract<BookingSegmentSummary, { kind: "promo" }>;

const STAR_PATH =
  "M12 2l3.1 6.3 6.9 1-5 4.8 1.2 6.9L12 17.8 5.8 21 7 14.1 2 9.3l6.9-1z";

function cutFor(value: number, index: number) {
  return value >= index ? 0 : value >= index - 0.5 ? 50 : 100;
}

// Read-only stars with halves, for recaps
export function MiniStars({ value }: { value: number }) {
  return (
    <span className="result-stars" role="img" aria-label={`${value} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((index) => (
        <span key={index}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d={STAR_PATH} />
          </svg>
          <svg
            className="is-on"
            viewBox="0 0 24 24"
            aria-hidden="true"
            style={{ "--cut": `${cutFor(value, index)}%` } as CSSProperties}
          >
            <path d={STAR_PATH} />
          </svg>
        </span>
      ))}
    </span>
  );
}

// The segment as it aired: faces, position, names and what was on it
export function ResultSceneHead({
  segment,
  isMain,
  isComplete,
  headingId,
}: {
  segment: BookingSegmentSummary;
  isMain: boolean;
  isComplete: boolean;
  headingId: string;
}) {
  const sides =
    segment.kind === "match"
      ? matchSides(segment.participants)
      : [segmentPeople(segment).lead, ...segmentPeople(segment).others];
  const promoFaces = sides.flat().filter((person) => person.image_url).slice(0, 2);
  const meta = [
    isMain ? "Main event" : "",
    segment.label,
    segment.kind === "match" ? segment.stipulation_name : "",
    segment.kind === "match" ? segment.title?.name : "",
    segment.kind === "match" && segment.interference
      ? `${segment.interference.wrestler_name} on ${segment.interference.target_wrestler_name}`
      : "",
  ].filter(Boolean);

  return (
    <div className={`result-scene is-${segment.kind}`}>
      {segment.kind === "match" ? (
        <>
          <span className="result-scene__faces" aria-hidden="true">
            {sides.map((side, index) => (
              <span key={index}>
                {side
                  .filter((person) => person.image_url)
                  .slice(0, 2)
                  .map((person) => (
                    <CareerSetupArtwork key={person.wrestler_id} src={person.image_url} fallback={null} />
                  ))}
              </span>
            ))}
          </span>
          {sides.length === 2 && <span className="result-scene__vs" aria-hidden="true" />}
        </>
      ) : (
        promoFaces.length > 0 && (
          <span
            className={`result-scene__speakers${promoFaces.length > 1 ? " is-duo" : ""}`}
            aria-hidden="true"
          >
            {promoFaces.map((person) => (
              <CareerSetupArtwork key={person.wrestler_id} src={person.image_url} fallback={null} />
            ))}
          </span>
        )
      )}

      <span className={`result-scene__state${isComplete ? " is-done" : ""}`}>
        {isComplete && <Check size={13} aria-hidden="true" />}
        {isComplete ? "Recorded" : "To record"}
      </span>
      <span className="result-scene__line">
        <span className="result-scene__pos" aria-hidden="true">
          {String(segment.position).padStart(2, "0")}
        </span>
        <span className="result-scene__kick">
          {segment.kind === "match" ? (isMain ? "Main event" : "Match") : "Promo"}
        </span>
      </span>
      <h3 id={headingId}>
        <span className="result-scene__sr">Segment {segment.position}: </span>
        {segment.participants.length === 0
          ? "Participants unavailable"
          : segment.kind === "match"
            ? sides.map((side, index) => (
                <span key={index}>
                  {index > 0 && <span className="result-scene__muted"> vs </span>}
                  {sideNames(side)}
                </span>
              ))
            : sides.map((side, index) => (
                <span key={index}>
                  {index > 0 && <span className="result-scene__muted"> → </span>}
                  {sideNames(side)}
                </span>
              ))}
      </h3>
      <span className="result-scene__meta">{meta.join(" · ")}</span>
    </div>
  );
}

export function ResultQuestion({
  label,
  note,
  children,
  as = "div",
}: {
  label: string;
  note?: string;
  children: ReactNode;
  as?: "div" | "fieldset";
}) {
  const labelId = useId();
  const Tag = as;

  return (
    <Tag className="result-q" {...(as === "div" ? { role: "group", "aria-labelledby": labelId } : {})}>
      {as === "fieldset" ? (
        <legend className="result-q__label">
          {label} {note && <small>{note}</small>}
        </legend>
      ) : (
        <span className="result-q__label" id={labelId}>
          {label} {note && <small>{note}</small>}
        </span>
      )}
      {children}
    </Tag>
  );
}

// ── Match: who won, the title outcome and the half-star rating ──
export function MatchResultForm({
  segment,
  ratings,
  result,
  titleHolderIds,
  onChange,
}: {
  segment: MatchSegment;
  ratings: BookingMatchRatingOption[];
  result: BookingMatchResultDraft;
  // Current holders of the title on the line; null while unknown
  titleHolderIds: string[] | null;
  onChange: (changes: Partial<BookingMatchResultDraft>) => void;
}) {
  const sides = matchSides(segment.participants);
  const sideNumbers = [...new Set(segment.participants.map((p) => p.side))].sort((a, b) => a - b);
  const winnerIndex = sideNumbers.indexOf(result.winningSide ?? -1);
  const winners = winnerIndex >= 0 ? sides[winnerIndex] : undefined;
  const selectedRating = ratings.find((rating) => rating.stars === result.ratingStars);
  const value = selectedRating?.stars ?? 0;
  const ratingByStars = new Map(ratings.map((rating) => [rating.stars, rating]));

  let outcome: ReactNode = null;

  if (segment.title && winners) {
    const isRetained =
      titleHolderIds !== null &&
      titleHolderIds.length > 0 &&
      winners.some((person) => titleHolderIds.includes(person.wrestler_id));
    const plural = winners.length > 1;

    outcome = (
      <div className="result-outcome" role="status">
        {segment.title.image_url ? (
          <img src={segment.title.image_url} alt="" />
        ) : (
          <Trophy size={22} aria-hidden="true" />
        )}
        <span>
          {titleHolderIds === null ? (
            <>
              <b>{segment.title.name}</b> · {sideNames(winners)} {plural ? "win" : "wins"} the match
            </>
          ) : isRetained ? (
            <>
              <b>Retained</b> · {segment.title.name} stays with {sideNames(winners)}
            </>
          ) : (
            <>
              <b>New {plural ? "champions" : "champion"}</b> · {segment.title.name} goes to{" "}
              {sideNames(winners)}
            </>
          )}
        </span>
      </div>
    );
  }

  return (
    <>
      <ResultQuestion label="Who won?" as="fieldset">
        <div className={`result-winners${sides.length > 2 ? " is-many" : ""}`}>
          {sides.map((side, index) => {
            const sideNumber = sideNumbers[index];
            const isWinner = result.winningSide === sideNumber;

            return (
              <button
                key={sideNumber}
                type="button"
                className={`result-winner${winners && !isWinner ? " is-lost" : ""}`}
                aria-pressed={isWinner}
                onClick={() => onChange({ winningSide: isWinner ? null : sideNumber })}
              >
                <span className="result-winner__faces" aria-hidden="true">
                  {side.slice(0, 3).map((person) => (
                    <span key={person.wrestler_id}>
                      <CareerSetupArtwork
                        src={person.image_url}
                        fallback={<UserRound size={24} strokeWidth={1.3} />}
                      />
                    </span>
                  ))}
                </span>
                <b>{sideNames(side)}</b>
                <span className="result-winner__mark" aria-hidden="true">
                  {isWinner && <Check size={16} />}
                </span>
              </button>
            );
          })}
        </div>
        {outcome}
      </ResultQuestion>

      <ResultQuestion label="Match rating">
        {ratings.length === 0 ? (
          <p className="result-note is-bad">No match ratings are available.</p>
        ) : (
          <div className="result-rating">
            <div className="result-rating__stars" role="radiogroup" aria-label="Match rating">
              {[1, 2, 3, 4, 5].map((index) => (
                <span key={index} className="result-rating__star">
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d={STAR_PATH} />
                  </svg>
                  <svg
                    className="is-on"
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                    style={{ "--cut": `${cutFor(value, index)}%` } as CSSProperties}
                  >
                    <path d={STAR_PATH} />
                  </svg>
                  {[index - 0.5, index].map((stars) => {
                    const rating = ratingByStars.get(stars);
                    return (
                      <button
                        key={stars}
                        type="button"
                        role="radio"
                        disabled={!rating}
                        aria-checked={value === stars}
                        aria-label={`${stars} ${stars === 1 ? "star" : "stars"}${rating ? `, ${rating.name}` : ""}`}
                        onClick={() => rating && onChange({ ratingStars: stars })}
                      />
                    );
                  })}
                </span>
              ))}
            </div>
            <span className="result-rating__name" aria-live="polite">
              {selectedRating ? (
                <>
                  <b>
                    {selectedRating.stars} · {selectedRating.name}
                  </b>
                  <small>As the game rated it</small>
                </>
              ) : (
                <>
                  <b className="is-empty">Not rated</b>
                  <small>Tap a star; its left half is a half star</small>
                </>
              )}
            </span>
          </div>
        )}
        {result.ratingStars !== null && !selectedRating && ratings.length > 0 && (
          <p className="result-note is-bad">The saved rating is no longer available. Choose another.</p>
        )}
      </ResultQuestion>
    </>
  );
}

// ── Promo: the five-step scale, the amount where it applies, and the automatic change ──
export function PromoResultForm({
  segment,
  ratings,
  result,
  wrestlers,
  financesEnabled,
  fansEnabled,
  onChange,
}: {
  segment: PromoSegment;
  ratings: BookingPromoRatingOption[];
  result: BookingPromoResultDraft | undefined;
  wrestlers: BookingPromoWrestlerState[];
  financesEnabled: boolean;
  fansEnabled: boolean;
  onChange: (changes: Partial<BookingPromoResultDraft>) => void;
}) {
  const amountId = useId();
  const helpId = useId();
  const effectField = getPromoEffectField(segment.promo_type_id, financesEnabled, fansEnabled);
  const allowNegative = segment.promo_type_id !== "invasion";
  const effectValue = effectField ? (result?.effects?.[effectField] ?? "") : "";
  const hasInvalidAmount =
    effectField !== null &&
    effectValue !== "" &&
    !isValidPromoEffectAmount(effectValue, allowNegative);
  const automatic = getPromoAutomaticEffect(segment, wrestlers);
  const selected = ratings.find((rating) => rating.id === result?.ratingId);
  const isMoney = effectField === "moneyChange";

  return (
    <>
      <ResultQuestion label="Promo rating">
        {ratings.length === 0 ? (
          <p className="result-note is-bad">No promo ratings are available.</p>
        ) : (
          <div className="result-scale" role="radiogroup" aria-label="Promo rating">
            {ratings.map((rating) => (
              <button
                key={rating.id}
                type="button"
                role="radio"
                aria-checked={result?.ratingId === rating.id}
                onClick={() =>
                  onChange({ ratingId: result?.ratingId === rating.id ? null : rating.id })
                }
              >
                <span>{rating.name}</span>
              </button>
            ))}
          </div>
        )}
        {result?.ratingId != null && !selected && (
          <p className="result-note is-bad" role="status">
            The saved rating is unavailable. Choose another.
          </p>
        )}

        {automatic.status === "ready" && (
          <div className="result-effect">
            {segment.promo_type_id === "class_change" ? (
              <Repeat2 size={20} aria-hidden="true" />
            ) : (
              <Shuffle size={20} aria-hidden="true" />
            )}
            <span>
              When the show closes <b>{automatic.wrestlerName}</b>{" "}
              {automatic.changes.map((change, index) => (
                <span key={change.label}>
                  {index > 0 && ", "}
                  {automatic.changes.length > 1 && `${change.label.toLowerCase()} `}
                  <b>
                    {change.before} → {change.after}
                  </b>
                </span>
              ))}
              .
            </span>
          </div>
        )}
        {automatic.status === "invalid" && (
          <p className="result-note is-bad" role="alert">
            {automatic.message}
          </p>
        )}
      </ResultQuestion>

      {effectField && (
        <ResultQuestion
          label={isMoney ? "Money from the ad" : allowNegative ? "Fans from the promo" : "Fans gained"}
          note={
            isMoney
              ? "What the game paid for this Ad Break. Zero is fine. It's already part of the show income."
              : allowNegative
                ? "Use a minus sign for a loss. Zero is fine."
                : "The fans this promo brought in. Zero is fine."
          }
        >
          <label className="result-amount" htmlFor={amountId}>
            <span aria-hidden="true">{isMoney ? "$" : "#"}</span>
            <span className="result-scene__sr">
              {isMoney ? "Money from the ad" : "Fan change from the promo"}
            </span>
            <input
              id={amountId}
              type="text"
              inputMode={allowNegative && !isMoney ? "text" : "numeric"}
              autoComplete="off"
              placeholder="0"
              value={effectValue}
              aria-invalid={hasInvalidAmount}
              aria-describedby={hasInvalidAmount ? helpId : undefined}
              onChange={(event) => {
                const next = event.target.value;
                if (!(allowNegative ? /^-?\d*$/ : /^\d*$/).test(next)) return;
                onChange({
                  effects: {
                    moneyChange: result?.effects?.moneyChange ?? "",
                    fansChange: result?.effects?.fansChange ?? "",
                    [effectField]: next,
                  },
                });
              }}
            />
          </label>
          {hasInvalidAmount && (
            <p className="result-note is-bad" id={helpId} role="alert">
              Enter a whole number within the supported range.
            </p>
          )}
        </ResultQuestion>
      )}
    </>
  );
}
