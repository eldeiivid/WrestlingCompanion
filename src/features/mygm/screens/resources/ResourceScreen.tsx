import { useCallback, useState } from "react";
import { Link, useOutletContext } from "react-router-dom";
import {
  CheckCircle2,
  Lock,
  Plus,
  RefreshCw,
  UsersRound,
  Wallet,
} from "lucide-react";

import ResourceCharts from "../../components/resources/ResourceCharts";
import ResourceHistory from "../../components/resources/ResourceHistory";
import ResourceAdjustmentModal from "../../components/resources/ResourceAdjustmentModal";
import { useResourceQuery } from "../../hooks/resources/useResourceQuery";
import { getResourceOverview } from "../../services/resources/resourcesService";
import {
  formatResource,
  formatResourcePercentage,
  formatResourceWeek,
} from "../../rules/resources/resourceRules";
import {
  formatSignedResource,
  resourceLabels,
  shortWeek,
  signOf,
} from "../../rules/resources/resourcePresentation";
import type {
  MyGmResource,
  ResourceOverview,
} from "../../types/resources/resources.types";
import type { MyGmOutletContext } from "../../types/mygm.types";

import "./ResourceScreen.scss";

export default function ResourceScreen({
  resource,
}: {
  resource: MyGmResource;
}) {
  const { career } = useOutletContext<MyGmOutletContext>();
  return <ResourcePage key={`${career.id}:${resource}`} resource={resource} />;
}

function BlockedNotice({
  overview,
  careerPath,
}: {
  overview: ResourceOverview;
  careerPath: string;
}) {
  switch (overview.manual_adjustment_blocked_reason) {
    case "pending_show":
      return (
        <p className="resource-screen__notice" id="resource-blocked">
          <Lock size={18} aria-hidden="true" />
          <span>
            <b>Adjustments are locked</b> while a booked show is waiting to be
            closed.
          </span>
          <Link to={`${careerPath}/booking`}>Go to booking ›</Link>
        </p>
      );
    case "season_transition":
      return (
        <p className="resource-screen__notice" id="resource-blocked">
          <Lock size={18} aria-hidden="true" />
          <span>
            <b>Adjustments are locked</b> until the season draft is complete.
          </span>
          <Link to={`${careerPath}/season-draft`}>Go to season draft ›</Link>
        </p>
      );
    case "resource_disabled":
      return (
        <p className="resource-screen__notice" id="resource-blocked">
          <Lock size={18} aria-hidden="true" />
          <span>
            <b>
              {overview.resource === "money" ? "Finances are" : "Fans are"}{" "}
              disabled
            </b>{" "}
            for this career. Recorded history stays available.
          </span>
        </p>
      );
    default:
      return null;
  }
}

function ResourceHero({ overview }: { overview: ResourceOverview }) {
  const {
    resource,
    current_week: week,
    completed_comparison: comparison,
  } = overview;
  const labels = resourceLabels(resource);
  const trend = comparison ? signOf(comparison.absolute_change) : null;

  return (
    <section className="resource-hero" aria-label={labels.current}>
      <div className="resource-hero__total">
        <span className="resource-screen__kick">
          {labels.current}
          {!overview.enabled ? " · Disabled" : ""}
        </span>
        <strong>{formatResource(overview.current_total, resource)}</strong>
        {comparison ? (
          <span className={`resource-hero__delta${trend ? ` ${trend}` : ""}`}>
            <span aria-hidden="true">
              {trend === "up" ? "▲" : trend === "down" ? "▼" : "■"}
            </span>{" "}
            {formatSignedResource(comparison.absolute_change, resource)}
            {comparison.percentage_change !== null &&
              ` (${BigInt(comparison.absolute_change) > 0n ? "+" : ""}${formatResourcePercentage(comparison.percentage_change)}%)`}
            <small>
              {" "}
              · {shortWeek(comparison.previous_tick)} →{" "}
              {shortWeek(comparison.current_tick)}, the last two completed weeks
            </small>
          </span>
        ) : (
          <span className="resource-hero__delta">
            <small>Two completed weeks are needed for a comparison.</small>
          </span>
        )}
        <span className="resource-hero__since">
          Started at <b>{formatResource(overview.initial_total, resource)}</b>{" "}
          in {formatResourceWeek(overview.start_tick)}
        </span>
      </div>

      <div className="resource-hero__week">
        <div className="resource-hero__week-head">
          <span className="resource-screen__kick">This week so far</span>
          <span className="resource-screen__pill">
            {shortWeek(week.tick)} · Provisional
          </span>
        </div>
        <dl className="resource-screen__tiles">
          <div>
            <dt>Opening</dt>
            <dd>{formatResource(week.opening_total, resource)}</dd>
          </div>
          <div>
            <dt>{labels.increases}</dt>
            <dd className={signOf(week.increases) ?? undefined}>
              {formatSignedResource(week.increases, resource)}
            </dd>
          </div>
          <div>
            <dt>{labels.decreases}</dt>
            <dd className={BigInt(week.decreases) > 0n ? "down" : undefined}>
              {formatSignedResource(`-${week.decreases}`, resource)}
            </dd>
          </div>
          <div>
            <dt>Net</dt>
            <dd className={signOf(week.net_change) ?? undefined}>
              {formatSignedResource(week.net_change, resource)}
            </dd>
          </div>
        </dl>
        <p>
          Closing the show adds its{" "}
          {resource === "money" ? "income and card cost" : "fan change"} here.
        </p>
      </div>
    </section>
  );
}

function ResourceSkeleton() {
  return (
    <div className="resource-screen__skeleton" aria-hidden="true">
      <span className="is-hero" />
      <span className="is-title" />
      <span className="is-chart" />
    </div>
  );
}

// Budget and Fans (c-budget.html): the total on the texture, the weeks on a chart and every
// movement grouped by week
function ResourcePage({ resource }: { resource: MyGmResource }) {
  const { career, careerPath, refreshCareer } =
    useOutletContext<MyGmOutletContext>();
  const [revision, setRevision] = useState(0);
  const [range, setRange] = useState(50);
  const [showAdjustment, setShowAdjustment] = useState(false);
  const [notice, setNotice] = useState("");
  const load = useCallback(
    (signal: AbortSignal) => getResourceOverview(career.id, resource, signal),
    [career.id, resource],
  );
  const query = useResourceQuery(
    JSON.stringify([career.id, resource, career.current_tick, revision]),
    load,
  );
  const overview = query.data;
  const labels = resourceLabels(resource);
  const weeks = overview?.weeks.slice(-range) ?? [];
  const blocked = !overview?.manual_adjustment_available;

  function refresh() {
    setRevision((value) => value + 1);
    refreshCareer();
  }

  return (
    <section
      className="resource-screen"
      aria-labelledby="resource-title"
      aria-busy={query.loading}
    >
      <header className="resource-screen__head">
        <h1 id="resource-title">{labels.title}</h1>
        <span className="resource-screen__sub">
          {resource === "money"
            ? "Every dollar in and out, week by week"
            : "Your audience, week by week"}
          {overview && (
            <>
              {" · "}
              <b>{formatResourceWeek(overview.current_tick)}</b> in progress
            </>
          )}
        </span>
        <div className="resource-screen__actions">
          <button
            className="resource-screen__icon-button"
            type="button"
            disabled={query.loading}
            onClick={refresh}
            aria-label={`Refresh ${labels.title.toLowerCase()}`}
          >
            <RefreshCw size={18} aria-hidden="true" />
          </button>
          <button
            className="resource-screen__button is-primary"
            type="button"
            aria-haspopup="dialog"
            aria-describedby={
              overview?.manual_adjustment_blocked_reason
                ? "resource-blocked"
                : undefined
            }
            disabled={blocked || query.loading}
            onClick={() => setShowAdjustment(true)}
          >
            <Plus size={18} aria-hidden="true" />
            <span>Record adjustment</span>
          </button>
        </div>
      </header>

      <nav className="resource-screen__tabs" aria-label="Career resources">
        <Link
          to={`${careerPath}/budget`}
          aria-current={resource === "money" ? "page" : undefined}
        >
          <Wallet size={20} aria-hidden="true" />
          Budget
        </Link>
        <Link
          to={`${careerPath}/fans`}
          aria-current={resource === "fans" ? "page" : undefined}
        >
          <UsersRound size={20} aria-hidden="true" />
          Fans
        </Link>
      </nav>

      {notice && (
        <p className="resource-screen__notice is-ok" role="status">
          <CheckCircle2 size={18} aria-hidden="true" />
          <span>{notice}</span>
        </p>
      )}

      {query.loading && <ResourceSkeleton />}

      {query.error && (
        <div className="resource-screen__state">
          <p role="alert">{query.error}</p>
          <button
            className="resource-screen__button"
            type="button"
            onClick={refresh}
          >
            Try again
          </button>
        </div>
      )}

      {overview && (
        <>
          <BlockedNotice overview={overview} careerPath={careerPath} />
          <ResourceHero overview={overview} />
          <ResourceCharts
            weeks={weeks}
            resource={resource}
            range={range}
            onRangeChange={setRange}
          />
          <ResourceHistory
            key={`${range}:${revision}`}
            careerId={career.id}
            careerPath={careerPath}
            resource={resource}
            weeks={overview.weeks}
            fromTick={weeks[0]?.tick ?? overview.from_tick}
            toTick={overview.to_tick}
          />
          {showAdjustment && (
            <ResourceAdjustmentModal
              careerId={career.id}
              resource={resource}
              total={overview.current_total}
              currentTick={overview.current_tick}
              onClose={() => setShowAdjustment(false)}
              onSaved={() => {
                setShowAdjustment(false);
                setNotice(
                  "Adjustment recorded. Your totals and movement history have been refreshed.",
                );
                refresh();
              }}
            />
          )}
        </>
      )}
    </section>
  );
}
