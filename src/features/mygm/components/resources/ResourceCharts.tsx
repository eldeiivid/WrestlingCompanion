import { useId, useState } from "react";
import type {
  MyGmResource,
  ResourceChartWeek,
} from "../../types/resources/resources.types";
import {
  formatResource,
  formatResourceWeek,
  resourceChartRatio,
} from "../../rules/resources/resourceRules";

interface Props {
  weeks: ResourceChartWeek[];
  resource: MyGmResource;
  range: number;
  onRangeChange: (range: number) => void;
}

export default function ResourceCharts({
  weeks,
  resource,
  range,
  onRangeChange,
}: Props) {
  const chartId = useId();
  const [mode, setMode] = useState<"balance" | "flow">("balance");
  const [selectedTick, setSelectedTick] = useState<number | null>(null);
  if (weeks.length === 0)
    return (
      <section className="resource-screen__panel">
        <h2>{resource === "money" ? "Budget" : "Fans"} over time</h2>
        <p>No weekly data available yet.</p>
      </section>
    );
  const selected =
    weeks.find((week) => week.tick === selectedTick) ?? weeks[weeks.length - 1];
  const values = weeks.map((week) => BigInt(week.closing_total));
  const min = values.reduce((a, b) => (a < b ? a : b));
  const max = values.reduce((a, b) => (a > b ? a : b));
  const flowMax = weeks.reduce(
    (largest, week) =>
      [largest, BigInt(week.increases), BigInt(week.decreases)].reduce(
        (a, b) => (a > b ? a : b),
      ),
    1n,
  );
  const x = (index: number) =>
    weeks.length === 1 ? 450 : 85 + (index * 755) / (weeks.length - 1);
  const y = (value: string) =>
    220 - resourceChartRatio(value, min.toString(), max.toString()) * 180;
  const points = weeks
    .map((week, index) => `${x(index)},${y(week.closing_total)}`)
    .join(" ");
  const index = weeks.indexOf(selected);

  return (
    <section
      className="resource-screen__panel resource-charts"
      aria-labelledby={`${chartId}-heading`}
    >
      <div className="resource-screen__section-header">
        <div>
          <h2 id={`${chartId}-heading`}>
            {resource === "money" ? "Budget" : "Fans"} over time
          </h2>
          <p>
            Explore weekly totals and recorded movement. The current week is
            provisional.
          </p>
        </div>
        <div
          className="resource-screen__segmented"
          role="group"
          aria-label="Chart view"
        >
          <button
            type="button"
            aria-pressed={mode === "balance"}
            onClick={() => setMode("balance")}
          >
            {resource === "money" ? "Balance" : "Audience"}
          </button>
          <button
            type="button"
            aria-pressed={mode === "flow"}
            onClick={() => setMode("flow")}
          >
            Weekly flow
          </button>
        </div>
      </div>
      <div className="resource-charts__toolbar">
        <div
          className="resource-screen__segmented"
          role="group"
          aria-label="Time range"
        >
          {[10, 25, 50].map((value) => (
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
        <p>Includes weeks with no movements.</p>
      </div>
      <div
        className="resource-charts__plot"
        tabIndex={0}
        role="region"
        aria-label="Scrollable weekly chart"
      >
        <svg
          viewBox="0 0 900 270"
          role="img"
          aria-labelledby={`${chartId}-title ${chartId}-description`}
        >
          <title id={`${chartId}-title`}>
            {mode === "balance"
              ? "Weekly closing totals"
              : "Weekly increases and decreases"}
          </title>
          <desc id={`${chartId}-description`}>
            From {formatResourceWeek(weeks[0].tick)} to{" "}
            {formatResourceWeek(weeks[weeks.length - 1].tick)}. Exact values are
            available in the week selector and weekly data table below.
          </desc>
          <defs>
            <linearGradient id={`${chartId}-fill`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="currentColor" stopOpacity="0.22" />
              <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
            </linearGradient>
          </defs>
          {[40, 85, 130, 175, 220].map((position) => (
            <line
              key={position}
              x1="85"
              x2="840"
              y1={position}
              y2={position}
              className="resource-charts__grid"
            />
          ))}
          <text x="80" y="25" className="resource-charts__axis">
            {formatResource(
              mode === "balance" ? max.toString() : flowMax.toString(),
              resource,
            )}
          </text>
          <text x="80" y="240" className="resource-charts__axis">
            {formatResource(
              mode === "balance" ? min.toString() : (-flowMax).toString(),
              resource,
            )}
          </text>
          {mode === "balance" ? (
            <>
              <polygon
                points={`${x(0)},220 ${points} ${x(weeks.length - 1)},220`}
                fill={`url(#${chartId}-fill)`}
              />
              <polyline
                points={points}
                fill="none"
                stroke="currentColor"
                strokeWidth="3"
                strokeLinejoin="round"
              />
              <line
                x1={x(index)}
                x2={x(index)}
                y1="40"
                y2="220"
                className="resource-charts__cursor"
              />
              <circle
                cx={x(index)}
                cy={y(selected.closing_total)}
                r="6"
                fill="currentColor"
              />
            </>
          ) : (
            <>
              <line
                x1="85"
                x2="840"
                y1="130"
                y2="130"
                className="resource-charts__cursor"
              />
              {weeks.map((week, i) => {
                const width = Math.min(16, 560 / weeks.length);
                const increase =
                  resourceChartRatio(week.increases, "0", flowMax.toString()) *
                  90;
                const decrease =
                  resourceChartRatio(week.decreases, "0", flowMax.toString()) *
                  90;
                return (
                  <g
                    key={week.tick}
                    opacity={selected.tick === week.tick ? 1 : 0.65}
                  >
                    <rect
                      x={x(i) - width - 1}
                      y={130 - increase}
                      width={width}
                      height={increase}
                      className="resource-charts__gain"
                    >
                      <title>
                        {formatResourceWeek(week.tick)}: +
                        {formatResource(week.increases, resource)}
                      </title>
                    </rect>
                    <rect
                      x={x(i) + 1}
                      y="130"
                      width={width}
                      height={decrease}
                      className="resource-charts__loss"
                    >
                      <title>
                        {formatResourceWeek(week.tick)}: −
                        {formatResource(week.decreases, resource)}
                      </title>
                    </rect>
                  </g>
                );
              })}
            </>
          )}
          {weeks
            .filter(
              (_, i) =>
                i === 0 ||
                i === weeks.length - 1 ||
                (weeks.length > 8 && i % Math.ceil(weeks.length / 4) === 0),
            )
            .map((week) => (
              <text
                key={week.tick}
                x={x(weeks.indexOf(week))}
                y="264"
                textAnchor="middle"
                className="resource-charts__axis"
              >
                S{week.season} · W{week.week}
              </text>
            ))}
        </svg>
      </div>
      <p className="resource-charts__scroll-hint">
        Swipe or scroll horizontally to explore the chart.
      </p>
      {mode === "flow" && (
        <p className="resource-charts__legend">
          <span>● {resource === "money" ? "Income" : "Gained"}</span>
          <span>● {resource === "money" ? "Expenses" : "Lost"}</span>
        </p>
      )}
      <div className="resource-charts__selection">
        <label>
          Inspect week
          <select
            value={selected.tick}
            onChange={(event) => setSelectedTick(Number(event.target.value))}
          >
            {weeks.map((week) => (
              <option key={week.tick} value={week.tick}>
                {formatResourceWeek(week.tick)}
                {week.is_current ? " · In progress" : ""}
              </option>
            ))}
          </select>
        </label>
        <dl aria-live="polite">
          <div>
            <dt>Closing total{selected.is_current ? " · Provisional" : ""}</dt>
            <dd>{formatResource(selected.closing_total, resource)}</dd>
          </div>
          <div>
            <dt>Net change</dt>
            <dd
              className={
                BigInt(selected.net_change) < 0n
                  ? "resource-screen__negative"
                  : "resource-screen__positive"
              }
            >
              {formatResource(selected.net_change, resource, true)}
            </dd>
          </div>
        </dl>
      </div>
      <details className="resource-screen__weekly-data">
        <summary>View weekly data</summary>
        <div className="resource-screen__table-scroll">
          <table>
            <caption className="resource-screen__sr-only">
              Exact weekly totals for the selected range
            </caption>
            <thead>
              <tr>
                <th scope="col">Week</th>
                <th scope="col">Opening</th>
                <th scope="col">
                  {resource === "money" ? "Income" : "Gained"}
                </th>
                <th scope="col">
                  {resource === "money" ? "Expenses" : "Lost"}
                </th>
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
    </section>
  );
}
