import type {
  ChampionshipCategory,
  ChampionshipGender,
  ChampionshipHolder,
} from "../../../types/championships/championships.types";
import type { ChampionshipReign } from "../../../types/championships/championshipDetail.types";

const categoryLabels: Record<ChampionshipCategory, string> = {
  world: "World title",
  midcard: "Midcard title",
  tag_team: "Tag team title",
  mitb: "Money in the Bank",
  other: "Championship",
};

const genderLabels: Record<ChampionshipGender, string> = {
  male: "Men",
  female: "Women",
  mixed: "Mixed",
  open: "Open",
};

export function titleKick(
  category: ChampionshipCategory,
  gender: ChampionshipGender,
) {
  return `${categoryLabels[category]} · ${genderLabels[gender]}`;
}

export function holderNames(holders: ChampionshipHolder[]) {
  return holders.map((holder) => holder.name).join(" & ");
}

export interface TitleRecord {
  label: string;
  reign: ChampionshipReign;
  value: string;
  unit: string;
}

// The one reign that leads on a figure; none on a tie or when the figure is zero
function leader(
  reigns: ChampionshipReign[],
  figure: (reign: ChampionshipReign) => number,
) {
  const top = Math.max(0, ...reigns.map(figure));
  const leaders = reigns.filter((reign) => figure(reign) === top);
  return top > 0 && leaders.length === 1 ? { reign: leaders[0], top } : null;
}

// Title records derived from every reign (c-title-detail.html §2)
export function titleRecords(
  reigns: ChampionshipReign[],
  isBriefcase: boolean,
): TitleRecord[] {
  if (reigns.length === 0) return [];
  const records: TitleRecord[] = [];

  const longest = leader(reigns, (reign) => reign.duration_weeks);
  if (longest) {
    records.push({
      label: isBriefcase ? "Longest hold" : "Longest reign",
      reign: longest.reign,
      value: String(longest.top),
      unit: `${longest.top === 1 ? "week" : "weeks"}${longest.reign.is_current ? " and counting" : ""}`,
    });
  }

  if (!isBriefcase) {
    const most = leader(reigns, (reign) => reign.defenses);
    if (most) {
      records.push({
        label: "Most defenses in a reign",
        reign: most.reign,
        value: String(most.top),
        unit: most.top === 1 ? "defense" : "defenses",
      });
    }
  }

  // Most reigns: the same holders (one wrestler or the same team) counted across reigns
  const teamKey = (reign: ChampionshipReign) =>
    reign.holders
      .map((holder) => holder.id)
      .sort()
      .join("|");
  const counts = new Map<string, number>();
  reigns.forEach((reign) =>
    counts.set(teamKey(reign), (counts.get(teamKey(reign)) ?? 0) + 1),
  );
  const topCount = Math.max(...counts.values());
  const topTeams = [...counts.entries()].filter(
    ([, count]) => count === topCount,
  );

  if (topCount > 1 && topTeams.length === 1) {
    records.push({
      label: isBriefcase ? "Most holds" : "Most reigns",
      reign:
        reigns.find((reign) => teamKey(reign) === topTeams[0][0]) ?? reigns[0],
      value: String(topCount),
      unit: isBriefcase ? "holds" : "reigns",
    });
  } else {
    const first = reigns[reigns.length - 1];
    const season = Math.floor((first.won_tick - 1) / 50) + 1;
    const week = ((first.won_tick - 1) % 50) + 1;
    records.push({
      label: isBriefcase ? "First holder" : "First champion",
      reign: first,
      value: `W${week}`,
      unit: `Season ${season}`,
    });
  }

  return records;
}
