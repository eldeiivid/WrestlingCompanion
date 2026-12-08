import {
  countChangeFormatter,
  countFormatter,
  formatAmount,
  isGain,
  moneyChangeFormatter,
  moneyFormatter,
} from "../../rules/showDetail";
import type { ShowDetailSummary } from "../../types/show-history/showDetail.types";

import "./ShowDetailResults.scss";

function plural(count: number, word: string, many = `${word}s`) {
  return `${count} ${count === 1 ? word : many}`;
}

// The budget before the show: the final balance minus the recorded change
function openingBudget(summary: ShowDetailSummary) {
  const { final_money: final, money_change: change } = summary;
  if (final === null || change === null) return null;
  if (!/^-?\d+$/.test(final) || !/^-?\d+$/.test(change)) return null;
  return (BigInt(final) - BigInt(change)).toString();
}

function Stat({
  label,
  value,
  note,
  isUp = false,
  isTotal = false,
}: {
  label: string;
  value: string | null;
  note?: string | null;
  isUp?: boolean;
  isTotal?: boolean;
}) {
  return (
    <div className={`show-results__stat${isTotal ? " is-total" : ""}`}>
      <dt>{label}</dt>
      <dd>
        <b className={isUp ? "is-up" : undefined}>{value ?? "Not recorded"}</b>
        {note && <small>{note}</small>}
      </dd>
    </div>
  );
}

// Show results (c-show-detail.html §2): what the show did to the budget and the fan base
export default function ShowDetailResults({
  summary,
}: {
  summary: ShowDetailSummary;
}) {
  if (!summary.finances_recorded && !summary.fans_recorded) return null;
  const opening = openingBudget(summary);

  return (
    <section className="show-results" aria-label="Show results">
      <dl className="show-results__grid">
        {summary.finances_recorded && (
          <>
            <Stat
              label="Card cost"
              value={formatAmount(summary.total_cost, moneyFormatter)}
              note={`${plural(summary.match_count, "match", "matches")}, ${plural(summary.promo_count, "promo")}`}
            />
            <Stat
              label="Budget change"
              value={formatAmount(summary.money_change, moneyChangeFormatter)}
              isUp={isGain(summary.money_change)}
              note={
                opening && `from ${formatAmount(opening, moneyFormatter) ?? ""}`
              }
            />
            <Stat
              label="Budget after the show"
              value={formatAmount(summary.final_money, moneyFormatter)}
              isTotal
            />
          </>
        )}
        {summary.fans_recorded && (
          <>
            <Stat
              label="Fans change"
              value={formatAmount(summary.fan_change, countChangeFormatter)}
              isUp={isGain(summary.fan_change)}
              note="Charity and Invasion included"
            />
            <Stat
              label="Fans after the show"
              value={formatAmount(summary.final_fans, countFormatter)}
              isTotal
            />
          </>
        )}
      </dl>
      {summary.finances_recorded && (
        <p className="show-results__note">
          The budget change counts every income and expense of the show: card
          cost, show income and promo outcomes.
        </p>
      )}
    </section>
  );
}
