import type {
  ResourceOverview,
  ResourceHistory,
  ResourceMovement,
  ResourceAdjustment,
} from "../../types/resources/resources.types";

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
const integer = (value: unknown): value is number =>
  typeof value === "number" && Number.isSafeInteger(value) && value > 0;
const decimal = (value: unknown): value is string =>
  typeof value === "string" && /^-?(0|[1-9]\d*)$/.test(value);
const unsigned = (value: unknown): value is string =>
  decimal(value) && BigInt(value) >= 0n;
const percentage = (value: unknown) =>
  value === null ||
  (typeof value === "string" && /^-?\d+(\.\d+)?$/.test(value));
const nullableString = (value: unknown) =>
  value === null || typeof value === "string";
function scope(value: Record<string, unknown>) {
  return (
    typeof value.career_id === "string" &&
    ["money", "fans"].includes(String(value.resource)) &&
    integer(value.current_tick)
  );
}
function week(
  value: unknown,
): value is Record<string, unknown> & { tick: number; closing_total: string } {
  return (
    record(value) &&
    integer(value.tick) &&
    integer(value.season) &&
    integer(value.week) &&
    value.season === Math.floor((value.tick - 1) / 50) + 1 &&
    value.week === ((value.tick - 1) % 50) + 1 &&
    decimal(value.opening_total) &&
    unsigned(value.increases) &&
    unsigned(value.decreases) &&
    decimal(value.net_change) &&
    decimal(value.closing_total) &&
    BigInt(value.increases) - BigInt(value.decreases) ===
      BigInt(value.net_change) &&
    BigInt(value.opening_total) + BigInt(value.net_change) ===
      BigInt(value.closing_total)
  );
}
export function isResourceMovement(value: unknown): value is ResourceMovement {
  return (
    record(value) &&
    typeof value.id === "string" &&
    integer(value.tick) &&
    integer(value.season) &&
    integer(value.week) &&
    value.season === Math.floor((value.tick - 1) / 50) + 1 &&
    value.week === ((value.tick - 1) % 50) + 1 &&
    decimal(value.amount) &&
    BigInt(value.amount) !== 0n &&
    nullableString(value.description) &&
    nullableString(value.category) &&
    [
      "manual",
      "show_settlement",
      "season_opening",
      "contract_signing",
      "contract_extension",
      "other",
    ].includes(String(value.origin)) &&
    [
      value.event_id,
      value.segment_id,
      value.roster_membership_id,
      value.request_id,
    ].every(nullableString) &&
    movementWrestler(value.wrestler)
  );
}
// Optional until supabase/sql/mygm_resource_history_wrestler.sql runs
function movementWrestler(value: unknown) {
  return (
    value === undefined ||
    value === null ||
    (record(value) &&
      typeof value.id === "string" &&
      typeof value.name === "string" &&
      typeof value.slug === "string" &&
      nullableString(value.image_url))
  );
}
export function isResourceOverview(value: unknown): value is ResourceOverview {
  if (
    !record(value) ||
    !scope(value) ||
    !integer(value.start_tick) ||
    !integer(value.from_tick) ||
    !integer(value.to_tick) ||
    typeof value.enabled !== "boolean" ||
    !decimal(value.initial_total) ||
    !decimal(value.current_total) ||
    !Array.isArray(value.weeks) ||
    value.weeks.length !== value.to_tick - value.from_tick + 1 ||
    value.weeks.length > 500 ||
    value.from_tick < value.start_tick ||
    value.to_tick > (value.current_tick as number) ||
    !week(value.current_week) ||
    value.current_week.tick !== value.current_tick ||
    value.current_week.status !== "in_progress" ||
    value.current_week.closing_total !== value.current_total ||
    !decimal(value.current_week.provisional_absolute_change) ||
    !percentage(value.current_week.provisional_percentage_change) ||
    !(
      value.last_completed_week === null ||
      (week(value.last_completed_week) &&
        value.last_completed_week.tick === (value.current_tick as number) - 1)
    ) ||
    typeof value.manual_adjustment_available !== "boolean" ||
    ![null, "resource_disabled", "pending_show", "season_transition"].includes(
      value.manual_adjustment_blocked_reason as string | null,
    ) ||
    value.manual_adjustment_available !==
      (value.enabled && value.manual_adjustment_blocked_reason === null)
  )
    return false;
  const comparison = value.completed_comparison;
  if (
    comparison !== null &&
    (!record(comparison) ||
      !integer(comparison.previous_tick) ||
      !integer(comparison.current_tick) ||
      comparison.previous_tick !== comparison.current_tick - 1 ||
      comparison.current_tick !== (value.current_tick as number) - 1 ||
      !decimal(comparison.previous_total) ||
      !decimal(comparison.current_total) ||
      !decimal(comparison.absolute_change) ||
      BigInt(comparison.current_total) - BigInt(comparison.previous_total) !==
        BigInt(comparison.absolute_change) ||
      !percentage(comparison.percentage_change))
  )
    return false;
  return value.weeks.every(
    (item, index) =>
      week(item) &&
      item.tick === (value.from_tick as number) + index &&
      item.is_current === (item.tick === value.current_tick) &&
      item.status === (item.is_current ? "in_progress" : "completed") &&
      (item.absolute_change === null || decimal(item.absolute_change)) &&
      percentage(item.percentage_change),
  );
}
export function isResourceHistory(value: unknown): value is ResourceHistory {
  return (
    record(value) &&
    scope(value) &&
    typeof value.enabled === "boolean" &&
    integer(value.start_tick) &&
    integer(value.from_tick) &&
    integer(value.to_tick) &&
    integer(value.page) &&
    value.page <= 10000 &&
    integer(value.page_size) &&
    value.page_size <= 100 &&
    unsigned(value.total_count) &&
    typeof value.has_next === "boolean" &&
    value.has_next ===
      BigInt(value.page) * BigInt(value.page_size) <
        BigInt(value.total_count) &&
    Array.isArray(value.movements) &&
    value.movements.length <= value.page_size &&
    BigInt(value.movements.length) <= BigInt(value.total_count) &&
    value.movements.every(
      (item) =>
        isResourceMovement(item) &&
        item.tick >= (value.from_tick as number) &&
        item.tick <= (value.to_tick as number),
    ) &&
    new Set(value.movements.map((item) => item.id)).size ===
      value.movements.length
  );
}
export function isResourceAdjustment(
  value: unknown,
): value is ResourceAdjustment {
  return (
    record(value) &&
    scope(value) &&
    typeof value.request_id === "string" &&
    unsigned(value.current_total) &&
    isResourceMovement(value.movement) &&
    value.movement.request_id === value.request_id &&
    value.movement.origin === "manual" &&
    value.movement.tick === value.current_tick
  );
}
