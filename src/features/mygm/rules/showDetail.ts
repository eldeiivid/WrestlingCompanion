// Show detail helpers (c-show-detail.html): sides of a match, its role on the card and the match of the night.
import type {
  ShowDetailMatch,
  ShowDetailMatchParticipant,
  ShowDetailRivalry,
} from "../types/show-history/showDetail.types";

export type MatchSide = ShowDetailMatchParticipant[];

export function matchSides(participants: ShowDetailMatchParticipant[]) {
  const bySide = new Map<number, MatchSide>();
  for (const participant of participants) {
    bySide.set(participant.side, [
      ...(bySide.get(participant.side) ?? []),
      participant,
    ]);
  }
  return [...bySide.entries()]
    .sort(([first], [second]) => first - second)
    .map(([, members]) => members);
}

export const sideNames = (side: { name: string }[]) =>
  side.map((member) => member.name).join(" & ");

export const isWinningSide = (side: MatchSide) =>
  side.length > 0 && side.every((member) => member.result === "winner");

export const isLosingSide = (side: MatchSide) =>
  side.length > 0 && side.every((member) => member.result === "loser");

// Opener and main event by position among the matches (the same rule as the record book)
export function matchRole(
  match: ShowDetailMatch,
  matches: ShowDetailMatch[],
): "Main event" | "Opener" | null {
  if (matches.length === 0) return null;
  if (match.id === matches[matches.length - 1].id) return "Main event";
  if (match.id === matches[0].id) return "Opener";
  return null;
}

// The best rated match; only when at least two matches were rated, the first one wins a tie
export function matchOfTheNight(matches: ShowDetailMatch[]) {
  const rated = matches.filter((match) => match.rating !== null);
  if (rated.length < 2) return null;
  return rated.reduce((best, match) =>
    (match.rating ?? 0) > (best.rating ?? 0) ? match : best,
  );
}

// "A vs B" for a match: the format name instead when there are three sides or more
export function matchTitle(match: ShowDetailMatch) {
  const sides = matchSides(match.participants);
  if (sides.length === 0) return match.label;
  return sides.length > 2 ? match.label : sides.map(sideNames).join(" vs ");
}

export function rivalryName(rivalry: ShowDetailRivalry) {
  const first = sideNames(rivalry.members.filter((m) => m.side === 1));
  const second = sideNames(rivalry.members.filter((m) => m.side === 2));
  return (
    rivalry.name?.trim() ||
    (first && second ? `${first} vs ${second}` : "Rivalry")
  );
}

// The rivalries a segment touched; older shows keep a single rivalry
export function segmentRivalries(segment: {
  rivalry: ShowDetailRivalry;
  rivalries: ShowDetailRivalry[];
}) {
  return segment.rivalries?.length ? segment.rivalries : [segment.rivalry];
}

export const moneyFormatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

export const moneyChangeFormatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
  signDisplay: "exceptZero",
});

export const countFormatter = new Intl.NumberFormat("en-US");

export const countChangeFormatter = new Intl.NumberFormat("en-US", {
  signDisplay: "exceptZero",
});

// Contract amounts are decimal strings: format them through BigInt, never Number
export function formatAmount(
  value: string | null,
  formatter: Intl.NumberFormat,
) {
  return value !== null && /^-?\d+$/.test(value)
    ? formatter.format(BigInt(value))
    : null;
}

export const isGain = (value: string | null) =>
  value !== null && /^\d+$/.test(value) && BigInt(value) > 0n;
