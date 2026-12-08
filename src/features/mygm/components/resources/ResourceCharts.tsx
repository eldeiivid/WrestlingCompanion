import { useId, useState } from "react";
import type { CSSProperties } from "react";

import {
  formatResource,
  formatResourceWeek,
  resourceChartRatio,
} from "../../rules/resources/resourceRules";
import {
  formatSignedResource,
  resourceLabels,
  signOf,
} from "../../rules/resources/resourcePresentation";
import type {
  MyGmResource,
  ResourceChartWeek,
} from "../../types/resources/resources.types";

interface Props {
  weeks: ResourceChartWeek[];
  resource: MyGmResource;
  range: number;
  onRangeChange: (range: number) => void;
}

const RANGES = [10, 25, 50];
const bigMin = (values: bigint[]) => values.reduce((a, b) => (a < b ? a : b));
const bigMax = (values: bigint[]) => values.reduce((a, b) => (a > b ? a : b));

// Budget/Fans over time (c-budget.html §3): one pickable column per week, the line or the
// weekly flow drawn over them, and the picked week broken down below. Totals stay BigInt;
// only the positions on the plot are floats.
export default function ResourceCharts({
  weeks,
  resource,
  range,
  onRangeChange,
}: Props) {
  const chartId = useId();
  const [mode, setMode] = useState<"balance" | "flow">("balance");
  const [pickedTick, setPickedTick] = useState<number | null>(null);
  const labels = resourceLabels(resource);

  if (weeks.length === 0)
    return (
      <section className="resource-chart" aria-labelledby={chartId}>
        <div className="resource-screen__shelf-head">
          <h2 id={chartId}>{labels.title} over time</h2>
        </div>
        <p className="resource-screen__empty">No weekly data available yet.</p>
      </section>
    );

  const picked =
    weeks.find((week) => week.tick === pickedTick) ?? weeks[weeks.length - 1];
  const closings = weeks.map((week) => BigInt(week.closing_total));
  // The balance plot starts at zero unless a total dips below it
  const low = bigMin([0n, ...closings]).toString();
  const high = bigMax(closings).toString();
  const flowHigh = bigMax([
    1n,
    ...weeks.flatMap((week) => [
      BigInt(week.increases),
      BigInt(week.decreases),
    ]),
  ]).toString();

  const x = (index: number) => ((index + 0.5) / weeks.length) * 100;
  const y = (total: string) => 100 - resourceChartRatio(total, low, high) * 92;
  const points = weeks.map(
    (week, index) => `${x(index)},${y(week.closing_total)}`,
  );
  const last = weeks[weeks.length - 1];
  // The active week is provisional: its stretch of the line is dashed
  const solid = last.is_current ? points.slice(0, -1) : points;
  const step = Math.ceil(weeks.length / 8);
  const net = picked.net_change;

  return (
    <section className="resource-chart" aria-labelledby={chartId}>
      <div className="resource-screen__shelf-head">
        <h2 id={chartId}>{labels.title} over time</h2>
        <span>
          Pick a week to see how it moved. Weeks with no movements keep the
          previous total.
        </span>
      </div>

      <div className="resource-chart__card">
        <div className="resource-chart__tools">
          <div
            className="resource-screen__seg"
            role="group"
            aria-label="Chart view"
          >
            <button
              type="button"
              aria-pressed={mode === "balance"}
              onClick={() => setMode("balance")}
            >
              {labels.balance}
            </button>
            <button
              type="button"
              aria-pressed={mode === "flow"}
              onClick={() => setMode("flow")}
            >
              Weekly flow
            </button>
          </div>
          <div
            className="resource-screen__seg"
            role="group"
            aria-label="Time range"
          >
            {RANGES.map((value) => (
              <button
                key={value}
                type="button"
                aria-pressed={range === value}
                onClick={() => onRangeChange(value)}
              >
                {value} weeks
              </button>
            ))}
          </div>
        </div>

        <div className="resource-chart__plot">
          <div className="resource-chart__axis" aria-hidden="true">
            {mode === "balance" ? (
              <>
                <span>{formatResource(high, resource)}</span>
                <span>{formatResource(low, resource)}</span>
              </>
            ) : (
              <>
                <span>+{formatResource(flowHigh, resource)}</span>
                <span>0</span>
                <span>−{formatResource(flowHigh, resource)}</span>
              </>
            )}
          </div>

          <div className={`resource-chart__area is-${mode}`}>
            <svg
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              {mode === "balance" ? (
                <>
                  <defs>
                    <linearGradient
                      id={`${chartId}-fill`}
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="1"
                    >
                      <stop
                        offset="0"
                        stopColor="currentColor"
                        stopOpacity="0.35"
                      />
                      <stop
                        offset="1"
                        stopColor="currentColor"
                        stopOpacity="0"
                      />
                    </linearGradient>
                  </defs>
                  <polygon
                    points={`${x(0)},100 ${points.join(" ")} ${x(weeks.length - 1)},100`}
                    fill={`url(#${chartId}-fill)`}
                  />
                  {solid.length > 1 && (
                    <polyline
                      points={solid.join(" ")}
                      vectorEffect="non-scaling-stroke"
                    />
                  )}
                  {last.is_current && points.length > 1 && (
                    <polyline
                      className="is-provisional"
                      points={points.slice(-2).join(" ")}
                      vectorEffect="non-scaling-stroke"
                    />
                  )}
                </>
              ) : (
                <line
                  x1="0"
                  x2="100"
                  y1="50"
                  y2="50"
                  vectorEffect="non-scaling-stroke"
                />
              )}
            </svg>

            <div
              className="resource-chart__cols"
              role="group"
              aria-label="Weeks"
            >
              {weeks.map((week) => (
                <button
                  key={week.tick}
                  type="button"
                  className={`resource-chart__col${week.is_current ? " is-current" : ""}`}
                  aria-pressed={week.tick === picked.tick}
                  aria-label={
                    mode === "balance"
                      ? `${formatResourceWeek(week.tick)}: closed at ${formatResource(week.closing_total, resource)}${week.is_current ? ", provisional" : ""}`
                      : `${formatResourceWeek(week.tick)}: ${labels.increases.toLowerCase()} ${formatResource(week.increases, resource)}, ${labels.decreases.toLowerCase()} ${formatResource(week.decreases, resource)}`
                  }
                  onClick={() => setPickedTick(week.tick)}
                >
                  {mode === "balance" ? (
                    <span
                      className="resource-chart__dot"
                      style={{ top: `${y(week.closing_total)}%` }}
                    />
                  ) : (
                    <>
                      <span
                        className="resource-chart__bar is-gain"
                        style={{
                          height: `${resourceChartRatio(week.increases, "0", flowHigh) * 48}%`,
                        }}
                      />
                      <span
                        className="resource-chart__bar is-loss"
                        style={{
                          height: `${resourceChartRatio(week.decreases, "0", flowHigh) * 48}%`,
                        }}
                      />
                    </>
                  )}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div
          className="resource-chart__x"
          aria-hidden="true"
          style={{ "--weeks": weeks.length } as CSSProperties}
        >
          {weeks.map((week, index) => {
            const isEdge = index === 0 || index === weeks.length - 1;
            const isPicked = week.tick === picked.tick;
            return (
              <span
                key={week.tick}
                className={`${isPicked ? "is-on" : ""}${isEdge ? " is-edge" : ""}`}
              >
                {index % step === 0 || isEdge || isPicked
                  ? `W${week.week}`
                  : ""}
              </span>
            );
          })}
        </div>

        {mode === "flow" && (
          <p className="resource-chart__legend">
            <span>
              <i className="is-gain" aria-hidden="true" />
              {labels.increases}
            </span>
            <span>
              <i className="is-loss" aria-hidden="true" />
              {labels.decreases}
            </span>
          </p>
        )}

        <div className="resource-chart__pick" aria-live="polite">
          <div className="resource-chart__when">
            <span>
              {picked.is_current ? "In progress · Provisional" : "Completed"}
            </span>
            <b>{formatResourceWeek(picked.tick)}</b>
          </div>
          <dl className="resource-screen__tiles">
            <div>
              <dt>Opening</dt>
              <dd>{formatResource(picked.opening_total, resource)}</dd>
            </div>
            <div>
              <dt>{labels.increases}</dt>
              <dd className={signOf(picked.increases) ?? undefined}>
                {formatSignedResource(picked.increases, resource)}
              </dd>
            </div>
            <div>
              <dt>{labels.decreases}</dt>
              <dd
                className={BigInt(picked.decreases) > 0n ? "down" : undefined}
              >
                {formatSignedResource(`-${picked.decreases}`, resource)}
              </dd>
            </div>
            <div>
              <dt>Closing</dt>
              <dd>
                {formatResource(picked.closing_total, resource)}
                {signOf(net) && (
                  <small className={signOf(net) ?? undefined}>
                    {formatSignedResource(net, resource)}
                  </small>
                )}
              </dd>
            </div>
          </dl>
        </div>

        <details className="resource-chart__data">
          <summary>View weekly data</summary>
          <div className="resource-chart__table">
            <table>
              <caption className="resource-screen__sr">
                Exact weekly totals for the selected range
              </caption>
              <thead>
                <tr>
                  <th scope="col">Week</th>
                  <th scope="col">Opening</th>
                  <th scope="col">{labels.increases}</th>
                  <th scope="col">{labels.decreases}</th>
                  <th scope="col">Closing</th>
                  <th scope="col">Status</th>
                </tr>
              </thead>
              <tbody>
                {weeks.map((week) => (
                  <tr key={week.tick}>
                    <th scope="row">{formatResourceWeek(week.tick)}</th>
                    <td>{formatResource(week.opening_total, resource)}</td>
                    <td>{formatResource(week.increases, resource)}</td>
                    <td>{formatResource(week.decreases, resource)}</td>
                    <td>{formatResource(week.closing_total, resource)}</td>
                    <td>{week.is_current ? "In progress" : "Completed"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      </div>
    </section>
  );
}
