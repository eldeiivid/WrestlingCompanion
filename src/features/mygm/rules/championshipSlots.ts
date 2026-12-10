import type {
  CatalogChampionship,
  ChampionshipSlot,
  ChampionshipsDraft,
} from "../types/career-setup/championships.types";
import type { RosterWrestler } from "../types/career-setup/roster.types";

// The six championship slots of a new MyGM career and the checks run before the summary.

export interface SlotDefinition {
  key: ChampionshipSlot;
  label: string;
  shortLabel: string;
  gender: "male" | "female";
  division: "singles" | "tag_team";
  category: "world" | "midcard" | "tag_team";
  holders: 1 | 2;
}

export const championshipSlots: SlotDefinition[] = [
  {
    key: "worldMale",
    label: "Men's World Championship",
    shortLabel: "Men's World",
    gender: "male",
    division: "singles",
    category: "world",
    holders: 1,
  },
  {
    key: "worldFemale",
    label: "Women's World Championship",
    shortLabel: "Women's World",
    gender: "female",
    division: "singles",
    category: "world",
    holders: 1,
  },
  {
    key: "midcardMale",
    label: "Men's Midcard Championship",
    shortLabel: "Men's Midcard",
    gender: "male",
    division: "singles",
    category: "midcard",
    holders: 1,
  },
  {
    key: "midcardFemale",
    label: "Women's Midcard Championship",
    shortLabel: "Women's Midcard",
    gender: "female",
    division: "singles",
    category: "midcard",
    holders: 1,
  },
  {
    key: "tagMale",
    label: "Men's Tag Team Championship",
    shortLabel: "Men's Tag Team",
    gender: "male",
    division: "tag_team",
    category: "tag_team",
    holders: 2,
  },
  {
    key: "tagFemale",
    label: "Women's Tag Team Championship",
    shortLabel: "Women's Tag Team",
    gender: "female",
    division: "tag_team",
    category: "tag_team",
    holders: 2,
  },
];

export function matchesSlot(title: CatalogChampionship, slot: SlotDefinition): boolean {
  return (
    title.gender === slot.gender &&
    title.division === slot.division &&
    title.category === slot.category
  );
}

// Both briefcases must exist in the catalogue before Money in the Bank can be enabled.
export function hasBothMitb(titles: CatalogChampionship[]): boolean {
  return (["male", "female"] as const).every((gender) =>
    titles.some(
      (title) =>
        title.category === "mitb" && title.division === "singles" && title.gender === gender,
    ),
  );
}

export interface ChampionshipsProblem {
  slot: ChampionshipSlot | null;
  message: string;
}

export function validateChampionships(
  draft: ChampionshipsDraft,
  titles: CatalogChampionship[],
  selectedWrestlers: RosterWrestler[],
): ChampionshipsProblem | null {
  const selectedTitles = new Set<string>();

  for (const slot of championshipSlots) {
    const selection = draft.selections[slot.key];

    if (!selection.titleId) {
      if (selection.championIds.length > 0) {
        return { slot: slot.key, message: "Please select a title before assigning champions." };
      }
      continue;
    }

    const title = titles.find((item) => item.id === selection.titleId);
    if (!title || !matchesSlot(title, slot)) {
      return { slot: slot.key, message: `Please review ${slot.label}.` };
    }

    if (selectedTitles.has(selection.titleId)) {
      return { slot: slot.key, message: "A championship can only be selected once." };
    }
    selectedTitles.add(selection.titleId);

    const holders = selection.championIds;
    if (holders.length !== 0 && holders.length !== slot.holders) {
      return {
        slot: slot.key,
        message: `Assign ${slot.holders} champion${slot.holders === 2 ? "s" : ""} to ${slot.label}, or leave it vacant.`,
      };
    }

    const validHolders = holders.every((id) =>
      selectedWrestlers.some((wrestler) => wrestler.id === id && wrestler.gender === slot.gender),
    );
    if (!validHolders || new Set(holders).size !== holders.length) {
      return {
        slot: slot.key,
        message: `Please select eligible, distinct roster members for ${slot.label}.`,
      };
    }
  }

  if (draft.mitbEnabled && !hasBothMitb(titles)) {
    return {
      slot: null,
      message: "Both men's and women's Money in the Bank entries must be available.",
    };
  }

  return null;
}

// The catalogue has no brand column, but belt names and artwork carry it ("smackdown-male-world.webp",
// "NXT Championship"). Used only to show the chosen show's belts first.
export function sortByBrand(titles: CatalogChampionship[], brandName: string | undefined) {
  const brand = brandName?.toLocaleLowerCase().replace(/[^a-z0-9]/g, "");
  if (!brand) return titles;
  const pattern = new RegExp(`(^|[^a-z0-9])${brand}([^a-z0-9]|$)`);
  const belongs = (title: CatalogChampionship) =>
    pattern.test(title.name.toLocaleLowerCase()) ||
    pattern.test(title.image_url?.split("/").pop()?.toLocaleLowerCase() ?? "");
  return [...titles].sort((a, b) => Number(belongs(b)) - Number(belongs(a)));
}
