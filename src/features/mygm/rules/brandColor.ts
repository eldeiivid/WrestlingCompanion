// Show colour helpers shared by the career shell and the career library (STYLE-GUIDE §2.2).

export const fallbackBrandColor = "#E2231A";

export function validBrandColor(color: string | null | undefined, fallback = fallbackBrandColor) {
  return color && /^#[0-9a-f]{6}$/i.test(color) ? color : fallback;
}

// Text on top of the show colour must stay legible (NXT yellow, WCW orange need dark ink).
export function readableInk(hex: string) {
  const channel = (offset: number) => {
    const value = Number.parseInt(hex.slice(offset, offset + 2), 16) / 255;
    return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  };
  const luminance = 0.2126 * channel(1) + 0.7152 * channel(3) + 0.0722 * channel(5);
  return luminance > 0.36 ? "#111111" : "#ffffff";
}

// MyGM calendar: 50-week seasons on an absolute tick.
export function seasonWeek(tick: number) {
  return { season: Math.floor((tick - 1) / 50) + 1, week: ((tick - 1) % 50) + 1 };
}
