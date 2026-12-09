import { Flame, Pencil, TriangleAlert } from "lucide-react";
import type { ReactNode } from "react";

import {
  getBookingFeudContexts,
  getBookingFeudResultsError,
  supportsBookingFeudResults,
} from "../../rules/booking/bookingFeudResultsRules";
import { getPromoAutomaticEffect } from "../../rules/booking/promoAutomaticEffectsRules";
import { getPromoEffectField } from "../../rules/booking/promoResultsRules";
import { getShowFinalBalance, getShowFinances } from "../../rules/booking/showResultsRules";
import type { BookingSegmentSummary, MyGmBookingData } from "../../types/booking/booking.types";
import type {
  BookingActiveFeud,
  BookingFeudActionDraft,
  BookingMatchRatingOption,
  BookingPromoRatingOption,
  BookingPromoWrestlerState,
  BookingResultsDraft,
} from "../../types/booking/bookingResults.types";
import CareerSetupArtwork from "../career-setup/CareerSetupArtwork";
import { MiniStars } from "./BookingResultForms";
import {
  formatCount,
  formatMoney,
  formatPeriod,
  matchSides,
  segmentPeople,
  sideNames,
  showTypeLabels,
} from "./bookingPresentation";

import "./BookingResultsReview.scss";

interface BookingResultsReviewProps {
  booking: MyGmBookingData;
  draft: BookingResultsDraft;
  showRating: number | null;
  matchRatings: BookingMatchRatingOption[];
  promoRatings: BookingPromoRatingOption[];
  feuds: BookingActiveFeud[];
  wrestlers: BookingPromoWrestlerState[];
  titleHolders: Map<string, string[]> | null;
  onEditSegment: (segmentId: string) => void;
}

function signed(value: bigint, money: boolean) {
  const abs = value < 0n ? -value : value;
  const text = money ? formatMoney(abs) : formatCount(abs);
  return value > 0n ? `+${text}` : value < 0n ? `−${text}` : text;
}

function feudSide(feud: BookingActiveFeud, side: 1 | 2) {
  return feud.members
    .filter((member) => member.side === side)
    .map((member) => member.name)
    .join(" & ");
}

function feudLabel(feud: BookingActiveFeud) {
  return feud.name?.trim() || `${feudSide(feud, 1)} vs ${feudSide(feud, 2)}`;
}

// What happened to the rivalries of one segment, as chips
function rivalryChips(
  segment: BookingSegmentSummary,
  actions: BookingFeudActionDraft[] | undefined,
  feuds: BookingActiveFeud[],
): ReactNode[] {
  if (!supportsBookingFeudResults(segment)) return [];

  const chips: ReactNode[] = [];
  const error = getBookingFeudResultsError(segment, actions, feuds);

  if (error) {
    chips.push(
      <span key="error" className="results-review__chip is-bad">
        <TriangleAlert size={13} aria-hidden="true" />
        {error}
      </span>,
    );
  }

  const names = new Map(segment.participants.map((p): [string, string] => [p.wrestler_id, p.name]));

  if (segment.kind === "match" && segment.interference) {
    names.set(segment.interference.wrestler_id, segment.interference.wrestler_name);
    names.set(segment.interference.target_wrestler_id, segment.interference.target_wrestler_name);
  }

  for (const action of actions ?? []) {
    if (action.action === "none") continue;

    if (action.action === "create") {
      const label = ([1, 2] as const)
        .map((side) =>
          action.members
            .filter((member) => member.side === side)
            .map((member) => names.get(member.wrestlerId) ?? "Unknown wrestler")
            .join(" & "),
        )
        .join(" vs ");
      chips.push(
        <span key={action.id} className="results-review__chip is-hot">
          <Flame size={13} aria-hidden="true" />
          New rivalry · {action.members.length ? label : "Participants pending"}
        </span>,
      );
      continue;
    }

    const feud = feuds.find((item) => item.id === action.feudId);
    const label = feud ? feudLabel(feud) : "Rivalry unavailable";

    chips.push(
      <span key={action.id} className="results-review__chip is-hot">
        <Flame size={13} aria-hidden="true" />
        {action.action === "increase"
          ? `${label} · level ${feud ? `${feud.level} → ${Math.min(feud.level + 1, 4)}` : "up"}`
          : `${label} ends · ${
              feud && action.winningSide !== null
                ? `${feudSide(feud, action.winningSide)} won it`
                : "no winner"
            }`}
      </span>,
    );
  }

  return chips;
}

// Review & close (c-booking-results.html §3): the recap of the night and the card, row by row
export default function BookingResultsReview({
  booking,
  draft,
  showRating,
  matchRatings,
  promoRatings,
  feuds,
  wrestlers,
  titleHolders,
  onEditSegment,
}: BookingResultsReviewProps) {
  const segments = [...booking.segments].sort((first, second) => first.position - second.position);
  const { season, week } = formatPeriod(booking.event.tick);
  const feudContexts = getBookingFeudContexts(segments, draft.feuds, feuds, booking.current_tick);
  const finances = getShowFinances(booking.budget_available, booking.total_cost, draft.show.moneyIncome);
  const finalFans = getShowFinalBalance(booking.fans_available, draft.show.fansChange);
  const fansChange = /^-?\d+$/.test(draft.show.fansChange) ? BigInt(draft.show.fansChange) : 0n;
  const rounded = showRating === null ? null : Math.round(showRating * 2) / 2;
  const roundedName = matchRatings.find((rating) => rating.stars === rounded)?.name;

  return (
    <section className="results-review" aria-label="Review and close">
      <section className="results-review__recap" aria-label="Show summary">
        <div>
          <span className="results-review__kick">
            Season {season} · Week {week} · {showTypeLabels[booking.show_type]}
          </span>
          <h2>{booking.event.name}</h2>
        </div>
        {rounded !== null && <MiniStars value={rounded} />}
        <dl className="results-review__tiles">
          <div>
            <dt>Show rating</dt>
            <dd>{showRating === null ? "—" : showRating.toFixed(2)}</dd>
            {roundedName && <small>{roundedName}</small>}
          </div>
          {booking.finances_enabled && (
            <div>
              <dt>Final budget</dt>
              <dd>{finances ? formatMoney(finances.finalMoney) : "—"}</dd>
              {finances && (
                <small className={BigInt(finances.netChange) >= 0n ? "is-up" : "is-bad"}>
                  {signed(BigInt(finances.netChange), true)} this week
                </small>
              )}
            </div>
          )}
          {booking.fans_enabled && (
            <div>
              <dt>Fans</dt>
              <dd>{finalFans === null ? "—" : formatCount(finalFans)}</dd>
              <small className={fansChange >= 0n ? "is-up" : "is-bad"}>{signed(fansChange, false)}</small>
            </div>
          )}
        </dl>
      </section>

      <ol className="results-review__rows" aria-label="Recorded results in running order">
        {segments.map((segment) => {
          const chips: ReactNode[] = [];
          let title: ReactNode;
          let thumb: string | null;

          if (segment.kind === "match") {
            const result = draft.matches[segment.id];
            const sides = matchSides(segment.participants);
            const winners = segment.participants.filter((p) => p.side === result?.winningSide);
            const losers = sides.filter((side) => side[0]?.side !== result?.winningSide);
            const rating = matchRatings.find((item) => item.stars === result?.ratingStars);
            thumb = winners[0]?.image_url ?? null;
            title = winners.length ? (
              <>
                {sideNames(winners)} <span className="results-review__muted">def.</span>{" "}
                {losers.map(sideNames).join(", ")}
              </>
            ) : (
              sides.map(sideNames).join(" vs ")
            );

            if (rating) {
              chips.push(
                <span key="rating" className="results-review__chip">
                  <MiniStars value={rating.stars} /> {rating.name}
                </span>,
              );
            }

            if (segment.title && winners.length) {
              const holders = titleHolders?.get(segment.title.id);
              const kept = holders?.length ? winners.some((p) => holders.includes(p.wrestler_id)) : null;
              chips.push(
                <span key="title" className="results-review__chip is-hot">
                  {segment.title.image_url && <img src={segment.title.image_url} alt="" />}
                  {kept === null
                    ? segment.title.name
                    : kept
                      ? "Retained"
                      : `New ${winners.length > 1 ? "champions" : "champion"}`}
                </span>,
              );
            }
          } else {
            const result = draft.promos[segment.id];
            const { lead, others } = segmentPeople(segment);
            const rating = promoRatings.find((item) => item.id === result?.ratingId);
            const effectField = getPromoEffectField(
              segment.promo_type_id,
              booking.finances_enabled,
              booking.fans_enabled,
            );
            const amount = effectField ? (result?.effects?.[effectField] ?? "") : "";
            const automatic = getPromoAutomaticEffect(segment, wrestlers);
            thumb = lead[0]?.image_url ?? null;
            title = (
              <>
                {sideNames(lead)}
                {others.map((side, index) => (
                  <span key={index}>
                    {" "}
                    <span className="results-review__muted">→</span> {sideNames(side)}
                  </span>
                ))}
              </>
            );
            chips.push(
              <span key="rating" className="results-review__chip">
                {segment.label} · {rating?.name ?? "Not rated"}
              </span>,
            );

            if (effectField && /^-?\d+$/.test(amount)) {
              chips.push(
                <span key="amount" className="results-review__chip">
                  {signed(BigInt(amount), effectField === "moneyChange")}{" "}
                  {effectField === "moneyChange" ? "from the ad" : "fans"}
                </span>,
              );
            }

            if (automatic.status === "ready") {
              for (const change of automatic.changes) {
                chips.push(
                  <span key={change.label} className="results-review__chip is-hot">
                    {change.before} → {change.after}
                  </span>,
                );
              }
            }
          }

          chips.push(
            ...rivalryChips(segment, draft.feuds[segment.id], feudContexts.get(segment.id) ?? feuds),
          );

          return (
            <li key={segment.id}>
              <span className="results-review__pos" aria-hidden="true">
                {segment.position}
              </span>
              <span className="results-review__thumb" aria-hidden="true">
                <CareerSetupArtwork src={thumb} fallback={null} />
              </span>
              <span className="results-review__line">
                <b>{title}</b>
                <span className="results-review__chips">{chips}</span>
              </span>
              <button
                className="results-review__edit"
                type="button"
                aria-label={`Edit results for segment ${segment.position}`}
                onClick={() => onEditSegment(segment.id)}
              >
                <Pencil size={14} aria-hidden="true" />
                Edit
              </button>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
