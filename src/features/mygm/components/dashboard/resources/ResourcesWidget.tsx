import { useCallback, useId, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  LoaderCircle,
  Minus,
  UsersRound,
  Wallet,
} from "lucide-react";

import { useMyGmCareerPath } from "../../../hooks/useMyGmCareerPath";
import { useResourceQuery } from "../../../hooks/resources/useResourceQuery";
import { getResourceOverview } from "../../../services/resources/resourcesService";
import {
  formatResource,
  formatResourcePercentage,
  formatResourceWeek,
  resourceChartRatio,
} from "../../../rules/resources/resourceRules";
import type { ResourceOverview } from "../../../types/resources/resources.types";

import "./ResourcesWidget.scss";

interface ResourcesWidgetProps {
  careerId: string;
  currentTick: number;
  budgetTotal: string;
  fansTotal: string;
}

function ResourceSummary({ overview }: { overview: ResourceOverview }) {
  const careerPath = useMyGmCareerPath();
  const chartId = useId();
  const isMoney = overview.resource === "money";
  const title = isMoney ? "Budget" : "Fans";
  const Icon = isMoney ? Wallet : UsersRound;
  const comparison = overview.completed_comparison;
  const decreasing =
    comparison !== null && BigInt(comparison.absolute_change) < 0n;
  const unchanged = comparison !== null && BigInt(comparison.absolute_change) === 0n;
  const TrendIcon = unchanged ? Minus : decreasing ? ArrowDownRight : ArrowUpRight;
  const weeks = overview.weeks.slice(-10);
  const totals = weeks.map((week) => BigInt(week.closing_total));
  const minimum = totals.reduce((a, b) => (a < b ? a : b), totals[0] ?? 0n);
  const maximum = totals.reduce((a, b) => (a > b ? a : b), totals[0] ?? 0n);
  const x = (index: number) =>
    weeks.length <= 1 ? 160 : 8 + (index * 304) / (weeks.length - 1);
  const y = (total: string) =>
    72 - resourceChartRatio(total, minimum.toString(), maximum.toString()) * 56;
  const points = weeks
    .map((week, index) => `${x(index)},${y(week.closing_total)}`)
    .join(" ");
  const latest = weeks[weeks.length - 1];

  return (
    <article
      className={`resources-widget__card resources-widget__card--${overview.resource}`}
      aria-labelledby={`${chartId}-heading`}
    >
      <div className="resources-widget__card-header">
        <span className="resources-widget__icon">
          <Icon size={24} aria-hidden="true" />
        </span>
        <h3 id={`${chartId}-heading`}>{title}</h3>
        <span className="resources-widget__period">
          Week {overview.current_week.week} · In progress
        </span>
      </div>

      <p className="resources-widget__total">
        {formatResource(overview.current_total, overview.resource)}
      </p>

      {comparison ? (
        <div
          className={`resources-widget__comparison${decreasing ? " resources-widget__comparison--negative" : unchanged ? " resources-widget__comparison--unchanged" : ""}`}
        >
          <p>
            <TrendIcon size={20} aria-hidden="true" />
            {formatResource(
              comparison.absolute_change,
              overview.resource,
              true,
            )}
            {comparison.percentage_change !== null && (
              <span>({formatResourcePercentage(comparison.percentage_change)}%)</span>
            )}
          </p>
          <span>Last completed week vs previous</span>
          <small>
            {formatResourceWeek(comparison.previous_tick)} →{" "}
            {formatResourceWeek(comparison.current_tick)}
          </small>
        </div>
      ) : (
        <div className="resources-widget__comparison resources-widget__comparison--empty">
          <p>Weekly comparison pending</p>
          <span>Available after two completed weeks.</span>
        </div>
      )}

      {latest && (
        <div className="resources-widget__chart">
          <svg
            viewBox="0 0 320 90"
            preserveAspectRatio="none"
            role="img"
            aria-labelledby={`${chartId}-title ${chartId}-description`}
          >
            <title id={`${chartId}-title`}>
              {title}: last {weeks.length}{" "}
              {weeks.length === 1 ? "week" : "weeks"}
            </title>
            <desc id={`${chartId}-description`}>
              {formatResourceWeek(weeks[0].tick)} through{" "}
              {formatResourceWeek(latest.tick)}. Closing total{" "}
              {formatResource(latest.closing_total, overview.resource)}. The
              current week is provisional. Open the {title.toLowerCase()} screen
              for exact weekly data.
            </desc>
            <defs>
              <linearGradient
                id={`${chartId}-fill`}
                x1="0"
                y1="0"
                x2="0"
                y2="1"
              >
                <stop offset="0%" stopColor="currentColor" stopOpacity="0.2" />
                <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
              </linearGradient>
            </defs>
            <line
              x1="8"
              x2="312"
              y1="80"
              y2="80"
              className="resources-widget__baseline"
            />
            <polygon
              points={`${x(0)},80 ${points} ${x(weeks.length - 1)},80`}
              fill={`url(#${chartId}-fill)`}
            />
            <polyline
              points={points}
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              vectorEffect="non-scaling-stroke"
              strokeLinejoin="round"
            />
            <circle
              cx={x(weeks.length - 1)}
              cy={y(latest.closing_total)}
              r="4"
              fill="currentColor"
            />
          </svg>
          <div className="resources-widget__timeline" aria-hidden="true"><span title={formatResourceWeek(weeks[0].tick)}>Week {weeks[0].week}</span>{weeks.length > 1 && <span title={formatResourceWeek(latest.tick)}>Week {latest.week}</span>}</div>
          <span>
            Last {weeks.length} {weeks.length === 1 ? "week" : "weeks"} ·
            Current week provisional
          </span>
        </div>
      )}

      <div className="resources-widget__current">
        <span>This week so far</span>
        <strong>
          {formatResource(
            overview.current_week.net_change,
            overview.resource,
            true,
          )}
        </strong>
      </div>
      <Link
        className="resources-widget__link"
        to={`${careerPath}/${isMoney ? "budget" : "fans"}`}
      >
        View {title.toLowerCase()}
        <ArrowRight size={16} aria-hidden="true" />
      </Link>
    </article>
  );
}

export default function ResourcesWidget({
  careerId,
  currentTick,
  budgetTotal,
  fansTotal,
}: ResourcesWidgetProps) {
  const headingId = useId();
  const [attempt, setAttempt] = useState(0);
  const load = useCallback(
    async (signal: AbortSignal) => {
      const [budget, fans] = await Promise.all([
        getResourceOverview(careerId, "money", signal),
        getResourceOverview(careerId, "fans", signal),
      ]);
      return { budget, fans };
    },
    [careerId],
  );
  const { data, error, loading } = useResourceQuery(
    JSON.stringify([careerId, currentTick, budgetTotal, fansTotal, attempt]),
    load,
  );

  // The parent gates on career flags; verify the fresh RPC flags as well.
  if (data && (!data.budget.enabled || !data.fans.enabled)) return null;

  return (
    <section
      className="resources-widget"
      aria-labelledby={headingId}
      aria-busy={loading}
    >
      <header className="resources-widget__header">
        <div>
          <h2 id={headingId}>Budget &amp; Fans</h2>
          <p>Your balance and audience, week by week.</p>
        </div>
      </header>
      {loading && (
        <div className="resources-widget__state">
          <LoaderCircle className="resources-widget__spinner" size={20} aria-hidden="true" />
          <p role="status">Loading budget and fans…</p>
        </div>
      )}
      {error && (
        <div className="resources-widget__state">
          <p role="alert">{error}</p>
          <button
            type="button"
            onClick={() => setAttempt((value) => value + 1)}
          >
            Try again
          </button>
        </div>
      )}
      {data && (
        <div className="resources-widget__grid">
          <ResourceSummary overview={data.budget} />
          <ResourceSummary overview={data.fans} />
        </div>
      )}
    </section>
  );
}
