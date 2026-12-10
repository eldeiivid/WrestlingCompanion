// Short career period, as the redesign shows it: "S1 · W14" (50-week seasons, absolute tick)
export function formatShortTick(tick: number): string {
  const season = Math.floor((tick - 1) / 50) + 1;
  const week = ((tick - 1) % 50) + 1;

  return `S${season} · W${week}`;
}

export function plural(
  count: number,
  singular: string,
  pluralForm = `${singular}s`,
) {
  return `${count} ${count === 1 ? singular : pluralForm}`;
}
