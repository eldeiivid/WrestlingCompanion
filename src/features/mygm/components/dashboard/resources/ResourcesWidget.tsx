import { useCallback, useId, useState } from "react";
import type { CSSProperties } from "react";
import { Link } from "react-router-dom";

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

const minBig = (values: bigint[]) =>
  values.reduce((a, b) => (a < b ? a : b), values[0] ?? 0n);
const maxBig = (values: bigint[]) =>
  values.reduce((a, b) => (a > b ? a : b), values[0] ?? 0n);

// Budget: closing balance as a line, last 10 weeks. Coordinates are the only floats; totals stay BigInt.
function BudgetLine({
  overview,
  chartId,
}: {
  overview: ResourceOverview;
  chartId: string;
}) {
  const weeks = overview.weeks.slice(-10);
  const totals = weeks.map((week) => BigInt(week.closing_total));
  const minimum = minBig(totals).toString();
  const maximum = maxBig(totals).toString();
  const x = (index: number) =>
    weeks.length <= 1 ? 150 : (index * 300) / (weeks.length - 1);
  const y = (total: string) =>
    74 - resourceChartRatio(total, minimum, maximum) * 64;
  const points = weeks
    .map((week, index) => `${x(index)},${y(week.closing_total)}`)
    .join(" ");

  return (
    <svg
      className="resources-widget__line"
      viewBox="0 0 300 80"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`${chartId}-fill`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="currentColor" stopOpacity="0.35" />
          <stop offset="1" stopColor="currentColor" stopOpacity="0" />
        </linearGradient>
      </defs>
      <polygon
        points={`${x(0)},80 ${points} ${x(weeks.length - 1)},80`}
        fill={`url(#${chartId}-fill)`}
      />
      <polyline
        points={points}
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

// Fans: closing audience as bars from zero, last 10 weeks. The current week is provisional.
function FansBars({ overview }: { overview: ResourceOverview }) {
  const weeks = overview.weeks.slice(-10);
  const totals = weeks.map((week) => BigInt(week.closing_total));
  const floor = minBig([0n, ...totals]).toString();
  const maximum = maxBig(totals).toString();

  return (
    <div className="resources-widget__bars" aria-hidden="true">
      {weeks.map((week) => (
        <span
          key={week.tick}
          className={week.is_current ? "is-current" : undefined}
          style={{
            height: `${8 + resourceChartRatio(week.closing_total, floor, maximum) * 92}%`,
          }}
          title={`Week ${week.week} · ${formatResource(week.closing_total, "fans")}`}
        />
      ))}
    </div>
  );
}

function ResourceCard({ overview }: { overview: ResourceOverview }) {
  const careerPath = useMyGmCareerPath();
  const chartId = useId();
  const isMoney = overview.resource === "money";
  const title = isMoney ? "Budget" : "Fans";
  const comparison = overview.completed_comparison;
  const change = comparison ? BigInt(comparison.absolute_change) : 0n;
  const trend = !comparison
    ? "pending"
    : change > 0n
      ? "up"
      : change < 0n
        ? "down"
        : "flat";
  const weeks = overview.weeks.slice(-10);
  const first = weeks[0];
  const latest = weeks[weeks.length - 1];
  const total = formatResource(overview.current_total, overview.resource);

  return (
    <Link
      className="resources-widget__card"
      to={`${careerPath}/${isMoney ? "budget" : "fans"}`}
    >
      <span className="resources-widget__top">
        <span className="resources-widget__kick">{title}</span>
        <span className="resources-widget__pill">
          Week {overview.current_week.week} · In progress
        </span>
      </span>

      <span
        className="resources-widget__total"
        style={{ "--total-chars": total.length } as CSSProperties}
      >
        {total}
      </span>

      <span className="resources-widget__delta" data-trend={trend}>
        {comparison ? (
          <>
            <span aria-hidden="true">
              {trend === "up" ? "▲" : trend === "down" ? "▼" : "■"}
            </span>{" "}
            {formatResource(
              comparison.absolute_change,
              overview.resource,
              true,
            )}
            {comparison.percentage_change !== null &&
              ` (${formatResourcePercentage(comparison.percentage_change)}%)`}
            <small>
              {" "}
              ·{" "}
              {formatResourceWeek(comparison.previous_tick).replace(
                /^Season \d+ · /,
                "",
              )}{" "}
              →{" "}
              {formatResourceWeek(comparison.current_tick).replace(
                /^Season \d+ · /,
                "",
              )}
            </small>
          </>
        ) : (
          <>
            Weekly comparison pending <small>· after two completed weeks</small>
          </>
        )}
      </span>

      {weeks.length > 1 && (
        <span className="resources-widget__chart">
          {isMoney ? (
            <BudgetLine overview={overview} chartId={chartId} />
          ) : (
            <FansBars overview={overview} />
          )}
        </span>
      )}

      <span className="resources-widget__meta">
        <span>{first ? `Week ${first.week}` : ""}</span>
        <span>
          This week so far{" "}
          <b>
            {formatResource(
              overview.current_week.net_change,
              overview.resource,
              true,
            )}
          </b>
        </span>
        <span>{latest && latest !== first ? `Week ${latest.week}` : ""}</span>
      </span>
    </Link>
  );
}

// Dashboard · Budget & Fans (STYLE-GUIDE §7 · c-dashboard.html). Each card opens its resource screen.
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
      <header className="resources-widget__head">
        <h2 id={headingId}>Budget &amp; Fans</h2>
        <span>Your balance and audience, week by week</span>
      </header>

      {loading && (
        <div className="resources-widget__grid">
          <span className="resources-widget__skeleton" />
          <span className="resources-widget__skeleton" />
          <p className="resources-widget__sr" role="status">
            Loading budget and fans…
          </p>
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
          <ResourceCard overview={data.budget} />
          <ResourceCard overview={data.fans} />
        </div>
      )}
    </section>
  );
}
