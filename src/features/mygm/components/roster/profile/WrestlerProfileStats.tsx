import type { WrestlerProfileStats as WrestlerStats } from "../../../types/roster/wrestlerProfile.types";

import "./WrestlerProfileStats.scss";

interface WrestlerProfileStatsProps {
  stats: WrestlerStats;
  winRate: number | null;
}

const numberFormatter = new Intl.NumberFormat("en-US");

// Wrestler profile · career numbers: data chips (STYLE-GUIDE §7.6) with a win/loss bar on the record.
export default function WrestlerProfileStats({
  stats,
  winRate,
}: WrestlerProfileStatsProps) {
  const record = [
    stats.wins,
    stats.losses,
    ...(stats.draws > 0 ? [stats.draws] : []),
  ].join("–");
  const recordLabel = [
    `${stats.wins} ${stats.wins === 1 ? "win" : "wins"}`,
    `${stats.losses} ${stats.losses === 1 ? "loss" : "losses"}`,
    ...(stats.draws > 0
      ? [`${stats.draws} ${stats.draws === 1 ? "draw" : "draws"}`]
      : []),
    ...(stats.no_contests > 0 ? [`${stats.no_contests} no contest`] : []),
  ].join(", ");

  return (
    <dl className="wrestler-numbers" aria-label="Career statistics">
      <div className="wrestler-numbers__record">
        <dt>Record</dt>
        <dd>
          <b aria-hidden="true">{record}</b>
          <span className="wrestler-numbers__sr">{recordLabel}</span>
          {stats.matches > 0 && (
            <span className="wrestler-numbers__bar" aria-hidden="true">
              <span className="is-win" style={{ flexGrow: stats.wins }} />
              <span style={{ flexGrow: stats.matches - stats.wins }} />
            </span>
          )}
        </dd>
      </div>
      <div>
        <dt>Matches</dt>
        <dd>
          <b>{numberFormatter.format(stats.matches)}</b>
        </dd>
      </div>
      <div>
        <dt>Win rate</dt>
        <dd>
          <b>
            {winRate === null ? (
              "—"
            ) : (
              <>
                {Number.isInteger(winRate) ? winRate : winRate.toFixed(1)}
                <i>%</i>
              </>
            )}
          </b>
        </dd>
      </div>
      <div>
        <dt>Avg rating</dt>
        <dd>
          <b>
            {stats.average_rating === null ? (
              "—"
            ) : (
              <>
                {stats.average_rating.toFixed(2)}
                <i>/5</i>
              </>
            )}
          </b>
        </dd>
      </div>
      <div>
        <dt>4.5★ matches</dt>
        <dd>
          <b>{numberFormatter.format(stats.high_rated_matches)}</b>
        </dd>
      </div>
      <div>
        <dt>Promos</dt>
        <dd>
          <b>{numberFormatter.format(stats.promos_performed)}</b>
        </dd>
      </div>
    </dl>
  );
}
