import {
  Clapperboard,
  Dumbbell,
  Flag,
  HeartHandshake,
  Megaphone,
  Mic2,
  Repeat2,
  Shuffle,
  Users,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

import type {
  BookingPromoTypeId,
  BookingSegmentSummary,
  BookingShowType,
} from "../../types/booking/booking.types";
import type {
  BookingPromoRatingId,
  BookingPromoRatingOption,
} from "../../types/booking/bookingResults.types";

export const promoPresentation: Record<
  BookingPromoTypeId,
  { icon: LucideIcon; description: string }
> = {
  ad_break: { icon: Clapperboard, description: "Schedule an advertising segment." },
  call_out: { icon: Megaphone, description: "Challenge another wrestler." },
  charity: { icon: HeartHandshake, description: "Book a charity appearance." },
  class_change: { icon: Repeat2, description: "Swap a wrestler’s primary and secondary classes." },
  invasion: { icon: Flag, description: "Book a brand invasion." },
  self_promo: { icon: Mic2, description: "Give a wrestler the microphone." },
  tag_call_out: { icon: Users, description: "Set up a confrontation between teams." },
  training: { icon: Dumbbell, description: "Schedule a training segment." },
  turn: { icon: Shuffle, description: "Change a wrestler’s role." },
};

// Display helpers shared by the booking board, editors and results (c-booking*.html)

export const showTypeLabels: Record<BookingShowType, string> = {
  weekly: "Weekly show",
  go_home: "Go Home show",
  ple: "PLE",
};

const moneyFormatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

const countFormatter = new Intl.NumberFormat("en-US");

// Amounts arrive as decimal strings; BigInt keeps them exact (Intl formats bigint natively)
export function formatMoney(value: string | bigint): string {
  return moneyFormatter.format(typeof value === "bigint" ? value : BigInt(value));
}

export function formatCount(value: string | bigint): string {
  return countFormatter.format(typeof value === "bigint" ? value : BigInt(value));
}

export function formatPeriod(tick: number): { season: number; week: number } {
  return {
    season: Math.floor((tick - 1) / 50) + 1,
    week: ((tick - 1) % 50) + 1,
  };
}

interface NamedPerson {
  wrestler_id: string;
  name: string;
  image_url: string | null;
}

// Participants of a match grouped by side, sides in order
export function matchSides<T extends NamedPerson & { side: number }>(
  participants: T[],
): T[][] {
  const sides = new Map<number, T[]>();

  for (const participant of participants) {
    const side = sides.get(participant.side) ?? [];
    side.push(participant);
    sides.set(participant.side, side);
  }

  return [...sides.entries()]
    .sort(([first], [second]) => first - second)
    .map(([, members]) => members);
}

export function sideNames(side: { name: string }[]): string {
  return side.map((person) => person.name).join(" & ");
}

export function segmentPeople(segment: BookingSegmentSummary): {
  lead: NamedPerson[];
  others: NamedPerson[][];
} {
  if (segment.kind === "match") {
    const [lead = [], ...others] = matchSides(segment.participants);
    return { lead, others };
  }

  const targets = segment.participants.filter((p) => p.role === "target");

  return {
    lead: segment.participants.filter((p) => p.role !== "target"),
    others: targets.length ? [targets] : [],
  };
}

// "Jade Cargill vs Becky Lynch" / "Bayley → Alexa Bliss"
export function segmentTitle(segment: BookingSegmentSummary): string {
  if (segment.participants.length === 0) return "Participants unavailable";

  if (segment.kind === "match") {
    return matchSides(segment.participants).map(sideNames).join(" vs ");
  }

  const { lead, others } = segmentPeople(segment);
  return [sideNames(lead), ...others.map(sideNames)]
    .filter(Boolean)
    .join(" → ");
}

// The main event is the last match of a card with at least two segments
export function mainEventId(segments: BookingSegmentSummary[]): string | null {
  if (segments.length < 2) return null;

  const last = segments[segments.length - 1];
  return last?.kind === "match" ? last.id : null;
}

// Worst to best, as the game lists them
const promoRatingOrder: BookingPromoRatingId[] = [
  "embarrassing",
  "weak",
  "okay",
  "good",
  "excellent",
];

export function sortPromoRatings(ratings: BookingPromoRatingOption[]) {
  return [...ratings].sort(
    (first, second) =>
      promoRatingOrder.indexOf(first.id) - promoRatingOrder.indexOf(second.id),
  );
}

// After a pick, the picker moves on to the next empty slot (or closes when full)
export function nextEmptySlot(ids: string[], fromIndex: number): number | null {
  const after = ids.findIndex((id, index) => index > fromIndex && !id);
  if (after >= 0) return after;
  const before = ids.findIndex((id) => !id);
  return before >= 0 ? before : null;
}
