import type { ChampionshipListItem } from "../../types/championships/championships.types";

// Holders of the current reign; a title without a reign is vacant (or an unclaimed briefcase)
export function titleHolders(title: ChampionshipListItem) {
  return title.reign_id ? title.holders : [];
}

export function reignWeeks(title: ChampionshipListItem) {
  return title.reign_id ? (title.duration_weeks ?? 0) : 0;
}

// The one title whose current reign is the longest. No badge on a tie or when nobody has a week yet.
export function longestReignId(titles: ChampionshipListItem[]) {
  const held = titles.filter(
    (title) => title.category !== "mitb" && titleHolders(title).length > 0,
  );
  const top = Math.max(0, ...held.map(reignWeeks));
  const leaders = held.filter((title) => reignWeeks(title) === top);

  return top > 0 && leaders.length === 1 ? leaders[0].id : null;
}
