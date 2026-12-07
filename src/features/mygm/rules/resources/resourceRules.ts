import type { MyGmResource } from "../../types/resources/resources.types";

export function formatResource(value: string, resource: MyGmResource, signed = false): string {
  const amount = BigInt(value);
  const formatted = new Intl.NumberFormat("en-US", resource === "money" ? {
    style: "currency", currency: "USD", maximumFractionDigits: 0,
  } : {}).format(amount);
  return signed && amount > 0n ? `+${formatted}` : formatted;
}

// Percentages arrive as decimal strings; round half away from zero to at most
// two decimals with integer math so large values never lose precision.
export function formatResourcePercentage(value: string): string {
  const match = /^(-?)(\d+)(?:\.(\d+))?$/.exec(value);
  if (!match) return value;
  const [, sign, whole, fraction = ""] = match;
  const hundredths = (BigInt(whole + (fraction + "000").slice(0, 3)) + 5n) / 10n;
  if (hundredths === 0n) return "0";
  const decimals = (hundredths % 100n).toString().padStart(2, "0").replace(/0+$/, "");
  const integer = new Intl.NumberFormat("en-US").format(hundredths / 100n);
  return `${sign}${integer}${decimals ? `.${decimals}` : ""}`;
}

export function formatResourceWeek(tick: number): string {
  return `Season ${Math.floor((tick - 1) / 50) + 1} · Week ${((tick - 1) % 50) + 1}`;
}

// Only normalized SVG coordinates become floating point, never real totals.
export function resourceChartRatio(value: string, minimum: string, maximum: string): number {
  const range = BigInt(maximum) - BigInt(minimum);
  return range === 0n ? 0.5 : Number((BigInt(value) - BigInt(minimum)) * 1000000n / range) / 1000000;
}

export function getResourceAdjustment(amount: string, direction: "add" | "subtract", total: string): { amount: string; total: string } | null {
  if (!/^\d+$/.test(amount) || amount.length > 19) return null;
  const magnitude = BigInt(amount);
  const signed = direction === "subtract" ? -magnitude : magnitude;
  const next = BigInt(total) + signed;
  if (magnitude === 0n || signed < -9223372036854775808n || signed > 9223372036854775807n || next < 0n || next > 9223372036854775807n) return null;
  return { amount: signed.toString(), total: next.toString() };
}
