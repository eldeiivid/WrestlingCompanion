import type {
  RivalryKind,
  RivalryListItem,
  RivalryMember,
  RivalrySide,
} from "../../types/rivalries/rivalries.types";

export const rivalryKindLabels: Record<RivalryKind, string> = {
  singles: "Singles",
  tag_team: "Tag team",
  stable: "Stable",
};

export function rivalrySide(
  rivalry: Pick<RivalryListItem, "members">,
  side: RivalrySide,
): RivalryMember[] {
  return rivalry.members.filter((member) => member.side === side);
}

export function sideNames(members: RivalryMember[]) {
  return members.map((member) => member.name).join(" & ");
}

// The custom name, else "Side 1 vs Side 2"
export function rivalryName(
  rivalry: Pick<RivalryListItem, "name" | "members">,
) {
  const custom = rivalry.name?.trim();
  if (custom) return custom;
  const first = sideNames(rivalrySide(rivalry, 1));
  const second = sideNames(rivalrySide(rivalry, 2));
  return first && second ? `${first} vs ${second}` : "Rivalry";
}
