// Record Book (c-record-book.html): what each record is called and how every ranking item becomes
// one card entry, whatever its family (reigns, wrestlers, shows, matches).
import type {
  MatchRatingRecordItem,
  RecordBookMatchParticipant,
  RecordBookRecord,
  RecordBookSection,
  ReignRecordItem,
  ReignRecordKind,
  ShowRatingRecordItem,
  WrestlerRecordItem,
  WrestlerRecordKind,
} from "../types/record-book/recordBookPage.types";
import { seasonWeek } from "./brandColor";

export interface RecordPresentation {
  chip: string;
  title: string;
  description: string;
  emptyMessage: string;
  // Singular and plural of the value; null for star ratings
  unit: [string, string] | null;
}

export const recordPresentation: Record<RecordBookRecord, RecordPresentation> =
  {
    longest_reigns: {
      chip: "Longest reigns",
      title: "Longest reigns",
      description:
        "The longest championship reigns, including current reigns. Briefcases are excluded.",
      emptyMessage: "No championship reigns have reached one elapsed week yet.",
      unit: ["week", "weeks"],
    },
    most_defenses: {
      chip: "Most defenses",
      title: "Most successful defenses",
      description:
        "Individual reigns with the most successful defenses in completed shows.",
      emptyMessage:
        "No successful championship defenses have been recorded yet.",
      unit: ["defense", "defenses"],
    },
    most_reigns: {
      chip: "Most reigns",
      title: "Most championship reigns",
      description:
        "Individual championship reigns, including initial champions and shared titles. Briefcases are excluded.",
      emptyMessage: "No championship holders have been recorded yet.",
      unit: ["reign", "reigns"],
    },
    most_wins: {
      chip: "Most wins",
      title: "Most wins",
      description:
        "Wins in completed shows. Each member of a winning team receives one win.",
      emptyMessage: "No match wins have been recorded yet.",
      unit: ["win", "wins"],
    },
    most_matches: {
      chip: "Most matches",
      title: "Most match appearances",
      description:
        "Match appearances in completed shows, regardless of the result.",
      emptyMessage: "No completed match appearances have been recorded yet.",
      unit: ["match", "matches"],
    },
    high_rated_matches: {
      chip: "4.5+ star matches",
      title: "Most 4.5+ star matches",
      description:
        "Appearances in completed matches rated at least 4.5 stars. Both winners and losers count.",
      emptyMessage:
        "No matches rated at least 4.5 stars have been recorded yet.",
      unit: ["match", "matches"],
    },
    wrestlemania_main_events: {
      chip: "Main events",
      title: "Most WrestleMania main events",
      description:
        "Appearances in the final match of the season-ending PLE in Week 50.",
      emptyMessage:
        "No WrestleMania main-event appearances have been recorded yet.",
      unit: ["appearance", "appearances"],
    },
    best_shows: {
      chip: "Best shows",
      title: "Highest-rated shows",
      description: "Completed shows ranked by their average match rating.",
      emptyMessage: "No completed shows with a rating have been recorded yet.",
      unit: null,
    },
    best_matches: {
      chip: "Best matches",
      title: "Highest-rated matches",
      description: "Individual matches ranked by their recorded star rating.",
      emptyMessage:
        "No completed matches with a rating have been recorded yet.",
      unit: null,
    },
  };

export const sectionRecords: Record<RecordBookSection, RecordBookRecord[]> = {
  championships: ["longest_reigns", "most_defenses", "most_reigns"],
  matches: ["most_wins", "most_matches", "high_rated_matches"],
  shows: ["best_shows", "best_matches"],
  wrestlemania: ["wrestlemania_main_events"],
};

export type RecordTexture = "mask" | "champ" | "show" | "match";

export interface RecordFace {
  key: string;
  src: string | null;
}

export interface RecordFaceSide {
  key: string;
  isLost: boolean;
  faces: RecordFace[];
}

export interface RecordEntry {
  key: string;
  rank: number;
  isTied: boolean;
  value: number;
  // Star rating (shows and matches) instead of a counted value
  isRating: boolean;
  name: string;
  context: string | null;
  detail: string | null;
  pill: "Current champion" | "PLE" | null;
  sides: RecordFaceSide[];
  hasVs: boolean;
  beltUrl: string | null;
  texture: RecordTexture;
  to: string | null;
}

const weekLabel = (tick: number) => `Week ${seasonWeek(tick).week}`;
const plural = (count: number, [one, many]: [string, string]) =>
  `${count} ${count === 1 ? one : many}`;
const names = (side: { name: string }[]) =>
  side.map((member) => member.name).join(" & ");

// Ties share a rank: mark every item whose rank is repeated on the page
function tiedRanks(items: { rank: number }[]) {
  const counts = new Map<number, number>();
  for (const item of items) {
    counts.set(item.rank, (counts.get(item.rank) ?? 0) + 1);
  }
  return (rank: number) => (counts.get(rank) ?? 0) > 1;
}

// Two sides face to face with the VS; with more sides, the winner and the next one
export function matchFaces(
  participants: RecordBookMatchParticipant[],
  outcome: "decisive" | "draw" | "no_contest" | null = "decisive",
) {
  const bySide = new Map<number, RecordBookMatchParticipant[]>();
  for (const person of participants) {
    bySide.set(person.side, [...(bySide.get(person.side) ?? []), person]);
  }
  const sides = [...bySide.entries()]
    .sort(([first], [second]) => first - second)
    .map(([, members]) => members);
  const isMulti = sides.length > 2;
  const winner = sides.find(
    (side) => side.length > 0 && side.every((p) => p.result === "winner"),
  );
  const shown = isMulti
    ? [winner, ...sides.filter((side) => side !== winner)]
        .filter((side) => side !== undefined)
        .slice(0, 2)
    : sides;
  const decisive = outcome === "decisive" || outcome === null;

  return {
    title: isMulti
      ? `${sides.length}-way match`
      : sides.map(names).join(" vs ") || "Participants not recorded",
    winner: winner ? names(winner) : null,
    hasVs: sides.length === 2,
    sides: shown.map((side) => ({
      key: side.map((p) => p.wrestler_id).join(":"),
      isLost: decisive && side.every((p) => p.result === "loser"),
      faces: side
        .slice(0, 2)
        .map((p) => ({ key: p.wrestler_id, src: p.image_url })),
    })),
  };
}

export function reignEntries(
  items: ReignRecordItem[],
  record: ReignRecordKind,
  titlePath: (slug: string) => string,
  wrestlerPath: (id: string) => string,
): RecordEntry[] {
  const isTied = tiedRanks(items);
  return items.map((item) => {
    const span = `${weekLabel(item.won_tick)} – ${
      item.lost_tick === null ? "now" : weekLabel(item.lost_tick)
    }`;
    const extra =
      record === "longest_reigns"
        ? plural(item.defenses, ["defense", "defenses"])
        : plural(item.duration_weeks, ["week", "weeks"]);
    return {
      key: item.reign_id,
      rank: item.rank,
      isTied: isTied(item.rank),
      value: item.record_value,
      isRating: false,
      name: names(item.holders) || "Holder not recorded",
      context: item.title.name,
      detail: `${span} · ${extra}`,
      pill: item.is_current ? "Current champion" : null,
      sides: [
        {
          key: item.reign_id,
          isLost: false,
          faces: item.holders
            .slice(0, 2)
            .map((holder) => ({ key: holder.id, src: holder.image_url })),
        },
      ],
      hasVs: false,
      beltUrl: item.title.image_url,
      texture: "champ",
      to: item.title.slug
        ? titlePath(item.title.slug)
        : item.holders[0]
          ? wrestlerPath(item.holders[0].id)
          : null,
    };
  });
}

export function wrestlerEntries(
  items: WrestlerRecordItem[],
  record: WrestlerRecordKind,
  wrestlerPath: (id: string) => string,
): RecordEntry[] {
  const isTied = tiedRanks(items);
  return items.map((item) => ({
    key: `${record}:${item.wrestler.id}`,
    rank: item.rank,
    isTied: isTied(item.rank),
    value: item.record_value,
    isRating: false,
    name: item.wrestler.name,
    context: null,
    detail: null,
    pill: null,
    sides: [
      {
        key: item.wrestler.id,
        isLost: false,
        faces: [{ key: item.wrestler.id, src: item.wrestler.image_url }],
      },
    ],
    hasVs: false,
    beltUrl: null,
    texture: "mask",
    to: wrestlerPath(item.wrestler.id),
  }));
}

const eventKindLabels = {
  weekly: "Weekly show",
  ple: "PLE",
  special: "Special show",
};

export function showEntries(
  items: ShowRatingRecordItem[],
  showPath: (eventId: string) => string,
): RecordEntry[] {
  const isTied = tiedRanks(items);
  return items.map((item) => {
    const main = item.main_event
      ? matchFaces(item.main_event.participants, item.main_event.outcome)
      : null;
    return {
      key: item.id,
      rank: item.rank,
      isTied: isTied(item.rank),
      value: item.record_value,
      isRating: true,
      name: item.event.name,
      context: `Season ${item.event.season} · ${eventKindLabels[item.event.kind]}`,
      detail: main ? `Main event: ${main.title}` : null,
      pill: item.event.kind === "ple" ? "PLE" : null,
      sides: main?.sides ?? [],
      hasVs: main?.hasVs ?? false,
      beltUrl: null,
      texture: "show",
      to: showPath(item.event.id),
    };
  });
}

export function matchEntries(
  items: MatchRatingRecordItem[],
  showPath: (eventId: string) => string,
): RecordEntry[] {
  const isTied = tiedRanks(items);
  return items.map((item) => {
    const faces = matchFaces(item.match.participants);
    const stipulation = item.match.stipulation_name;
    return {
      key: item.id,
      rank: item.rank,
      isTied: isTied(item.rank),
      value: item.record_value,
      isRating: true,
      name:
        faces.hasVs || faces.sides.length === 0
          ? faces.title
          : item.match.format_name,
      context: `${item.event.name} · ${item.match.format_name}${
        stipulation && stipulation !== "Normal" ? ` · ${stipulation}` : ""
      }`,
      detail: faces.winner ? `Winner: ${faces.winner}` : null,
      pill: null,
      sides: faces.sides,
      hasVs: faces.hasVs,
      beltUrl: null,
      texture: "match",
      to: showPath(item.event.id),
    };
  });
}

// "7 weeks", "3 wins"; ratings keep two decimals for shows and one for matches
export function formatRecordValue(
  entry: RecordEntry,
  unit: RecordPresentation["unit"],
) {
  if (entry.isRating || !unit) {
    return {
      number:
        entry.texture === "show" ? entry.value.toFixed(2) : String(entry.value),
      unit: "/ 5",
    };
  }
  return {
    number: entry.value.toLocaleString("en-US"),
    unit: entry.value === 1 ? unit[0] : unit[1],
  };
}
