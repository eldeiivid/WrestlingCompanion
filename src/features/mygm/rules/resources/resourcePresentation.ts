import type {
  MyGmResource,
  ResourceChartWeek,
  ResourceMovement,
  ResourceOrigin,
} from "../../types/resources/resources.types";
import { formatResource } from "./resourceRules";

export const resourceOriginLabels: Record<ResourceOrigin, string> = {
  manual: "Manual adjustment",
  show_settlement: "Show settlement",
  season_opening: "Season opening",
  contract_signing: "Contract signing",
  contract_extension: "Contract extension",
  other: "Other movement",
};

// Descriptions written by mygm_show_income.sql (v3 and legacy) and mygm_resources.sql
const settlementDetails: Record<string, string> = {
  "Show card cost deducted when the show was closed.": "Card cost",
  "Show income before card costs, including reported promo income.":
    "Show income, promos included",
  "Adjustment to the final money balance reported after the show.":
    "Net result reported when the show closed",
  "Adjustment to the final fan total reported after the show.":
    "Fan change reported when the show closed",
};

export type MovementKind = "show" | "contract" | "other";

export interface MovementPresentation {
  kind: MovementKind;
  title: string;
  detail: string | null;
}

export function shortWeek(tick: number) {
  return `Week ${((tick - 1) % 50) + 1}`;
}

export function resourceLabels(resource: MyGmResource) {
  const money = resource === "money";
  return {
    title: money ? "Budget" : "Fans",
    current: money ? "Current budget" : "Current fans",
    increases: money ? "Income" : "Gained",
    decreases: money ? "Expenses" : "Lost",
    balance: money ? "Balance" : "Audience",
  };
}

// One history row: shows say which week, contracts say who, the rest keep their note
export function movementPresentation(
  movement: ResourceMovement,
): MovementPresentation {
  const description = movement.description?.trim() || null;

  if (movement.origin === "show_settlement") {
    return {
      kind: "show",
      title: `${shortWeek(movement.tick)} show`,
      detail: description
        ? (settlementDetails[description] ?? description)
        : null,
    };
  }

  if (
    movement.origin === "contract_signing" ||
    movement.origin === "contract_extension"
  ) {
    const name = description?.replace(/^(Signed|Extended)\s+/i, "") ?? "";
    return {
      kind: "contract",
      title: name || resourceOriginLabels[movement.origin],
      detail:
        movement.origin === "contract_signing"
          ? "Signing cost"
          : "Extension cost",
    };
  }

  return {
    kind: "other",
    title: resourceOriginLabels[movement.origin],
    detail: description,
  };
}

export interface MovementGroup {
  tick: number;
  week: ResourceChartWeek | null;
  movements: ResourceMovement[];
}

// History arrives newest first; keep that order and cut it by week
export function groupMovementsByWeek(
  movements: ResourceMovement[],
  weeks: ResourceChartWeek[],
): MovementGroup[] {
  const groups: MovementGroup[] = [];
  movements.forEach((movement) => {
    const last = groups[groups.length - 1];
    if (last?.tick === movement.tick) last.movements.push(movement);
    else
      groups.push({
        tick: movement.tick,
        week: weeks.find((week) => week.tick === movement.tick) ?? null,
        movements: [movement],
      });
  });
  return groups;
}

export function signOf(value: string): "up" | "down" | null {
  const amount = BigInt(value);
  return amount > 0n ? "up" : amount < 0n ? "down" : null;
}

// "+$1,000" / "−$6,000" with a real minus sign; zero stays unsigned
export function formatSignedResource(value: string, resource: MyGmResource) {
  const amount = BigInt(value);
  const magnitude = formatResource(
    (amount < 0n ? -amount : amount).toString(),
    resource,
  );
  if (amount > 0n) return `+${magnitude}`;
  if (amount < 0n) return `−${magnitude}`;
  return magnitude;
}
