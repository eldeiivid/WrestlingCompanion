import { useCallback, useState } from "react";
import { Link, useOutletContext } from "react-router-dom";
import { ArrowDownLeft, ArrowUpRight, ChevronLeft, ChevronRight, Plus, RefreshCw, UsersRound, Wallet } from "lucide-react";
import ResourceCharts from "../../components/resources/ResourceCharts";
import ResourceAdjustmentModal from "../../components/resources/ResourceAdjustmentModal";
import { useResourceQuery } from "../../hooks/resources/useResourceQuery";
import { getResourceHistory, getResourceOverview } from "../../services/resources/resourcesService";
import { formatResource, formatResourcePercentage, formatResourceWeek } from "../../rules/resources/resourceRules";
import type { MyGmResource, ResourceOverview, ResourceOrigin } from "../../types/resources/resources.types";
import type { MyGmOutletContext } from "../../types/mygm.types";
import "./ResourceScreen.scss";

const originLabels: Record<ResourceOrigin, string> = {
  manual: "Manual adjustment", show_settlement: "Show settlement", season_opening: "Season opening",
  contract_signing: "Contract signing", contract_extension: "Contract extension", other: "Other movement",
};
const blockedMessages = {
  resource_disabled: "This feature is disabled for this career. Recorded history remains available.",
  pending_show: "Complete your pending shows before recording a manual adjustment.",
  season_transition: "Complete the season draft before recording a manual adjustment.",
};

export default function ResourceScreen({ resource }: { resource: MyGmResource }) {
  const { career } = useOutletContext<MyGmOutletContext>();
  return <ResourcePage key={`${career.id}:${resource}`} resource={resource} />;
}

function ResourcePage({ resource }: { resource: MyGmResource }) {
  const { career, careerPath, refreshCareer } = useOutletContext<MyGmOutletContext>();
  const [revision, setRevision] = useState(0);
  const [range, setRange] = useState(50);
  const [showAdjustment, setShowAdjustment] = useState(false);
  const [notice, setNotice] = useState("");
  const load = useCallback((signal: AbortSignal) => getResourceOverview(career.id, resource, signal), [career.id, resource]);
  const query = useResourceQuery(JSON.stringify([career.id, resource, career.current_tick, revision]), load);
  const overview = query.data;
  const title = resource === "money" ? "Budget" : "Fans";
  const Icon = resource === "money" ? Wallet : UsersRound;

  function refresh() { setRevision(value => value + 1); refreshCareer(); }

  return <section className="resource-screen" data-resource={resource} aria-label={`${title} overview`}>
    <header className="resource-screen__header">
      <div><p className="resource-screen__eyebrow">Your career in numbers</p><h1><Icon size={28} aria-hidden="true" />{title}</h1><p className="resource-screen__description">{resource === "money" ? "Follow your balance, understand your costs and keep every adjustment on record." : "Track your audience, compare weekly growth and follow the story behind every change."}</p></div>
      <div className="resource-screen__actions"><button type="button" disabled={query.loading} onClick={refresh} aria-label={`Refresh ${title.toLowerCase()}`}><RefreshCw size={16} aria-hidden="true" /><span>Refresh</span></button><button className="resource-screen__adjust" type="button" aria-haspopup="dialog" disabled={!overview?.manual_adjustment_available || query.loading} onClick={() => setShowAdjustment(true)}><Plus size={16} aria-hidden="true" />Record adjustment</button></div>
    </header>
    <nav className="resource-screen__tabs" aria-label="Career resources"><Link to={`${careerPath}/budget`} aria-current={resource === "money" ? "page" : undefined}><Wallet size={16} aria-hidden="true" />Budget</Link><Link to={`${careerPath}/fans`} aria-current={resource === "fans" ? "page" : undefined}><UsersRound size={16} aria-hidden="true" />Fans</Link></nav>
    {notice && <p className="resource-screen__notice" role="status">{notice}</p>}
    {query.loading && <p className="resource-screen__state" role="status">Loading {title.toLowerCase()}…</p>}
    {query.error && <div className="resource-screen__state"><p role="alert">{query.error}</p><button type="button" onClick={refresh}>Try again</button></div>}
    {overview && <>
      {overview.manual_adjustment_blocked_reason && <aside className="resource-screen__notice"><p>{blockedMessages[overview.manual_adjustment_blocked_reason]}</p>{overview.manual_adjustment_blocked_reason === "pending_show" && <Link to={`${careerPath}/booking`}>Go to booking <ArrowUpRight size={14} aria-hidden="true" /></Link>}{overview.manual_adjustment_blocked_reason === "season_transition" && <Link to={`${careerPath}/season-draft`}>Go to season draft <ArrowUpRight size={14} aria-hidden="true" /></Link>}</aside>}
      <div className="resource-screen__overview">
      <div className="resource-screen__summary">
        <article className="resource-screen__total"><p>{resource === "money" ? "Current budget" : "Current fans"}{!overview.enabled ? " · Disabled" : ""}</p><strong>{formatResource(overview.current_total, resource)}</strong><span>Initial {resource === "money" ? "budget" : "audience"}: {formatResource(overview.initial_total, resource)}</span><small>Career started {formatResourceWeek(overview.start_tick)}</small></article>
        <article className="resource-screen__comparison"><p>Completed week comparison</p>{overview.completed_comparison ? <><strong className={BigInt(overview.completed_comparison.absolute_change) < 0n ? "resource-screen__negative" : "resource-screen__positive"}>{formatResource(overview.completed_comparison.absolute_change, resource, true)}</strong><span>{overview.completed_comparison.percentage_change === null ? "Percentage unavailable · previous total was zero" : `${formatResourcePercentage(overview.completed_comparison.percentage_change)}% vs previous completed week`}</span><small>{formatResourceWeek(overview.completed_comparison.previous_tick)} → {formatResourceWeek(overview.completed_comparison.current_tick)}</small></> : <><strong>—</strong><span>Two completed weeks are needed for a comparison.</span><small>The active week is excluded.</small></>}</article>
      </div>
      <section className="resource-screen__week" aria-label="Current week summary">
        <div className="resource-screen__section-header"><div><h2>This week</h2><p>{formatResourceWeek(overview.current_tick)}</p></div><span className="resource-screen__badge">In progress · Provisional</span></div>
        <dl className="resource-screen__week-metrics">
          <div><dt>Opening total</dt><dd>{formatResource(overview.current_week.opening_total, resource)}</dd></div>
          <div><dt><ArrowDownLeft size={14} aria-hidden="true" />{resource === "money" ? "Income" : "Fans gained"}</dt><dd className="resource-screen__positive">+{formatResource(overview.current_week.increases, resource)}</dd></div>
          <div><dt><ArrowUpRight size={14} aria-hidden="true" />{resource === "money" ? "Expenses" : "Fans lost"}</dt><dd className="resource-screen__negative">−{formatResource(overview.current_week.decreases, resource)}</dd></div>
          <div><dt>Net change</dt><dd>{formatResource(overview.current_week.net_change, resource, true)}</dd></div>
        </dl>
      </section>
      </div>
      <ResourceCharts weeks={overview.weeks.slice(-range)} resource={resource} range={range} onRangeChange={setRange} />
      <MovementHistory key={`${career.id}:${resource}:${range}:${revision}`} careerId={career.id} careerPath={careerPath} resource={resource} overview={overview} range={range} />
      {showAdjustment && <ResourceAdjustmentModal careerId={career.id} resource={resource} total={overview.current_total} currentTick={overview.current_tick} onClose={() => setShowAdjustment(false)} onSaved={() => { setShowAdjustment(false); setNotice("Adjustment recorded. Your totals and movement history have been refreshed."); refresh(); }} />}
    </>}
  </section>;
}

function MovementHistory({ careerId, careerPath, resource, overview, range }: {
  careerId: string; careerPath: string; resource: MyGmResource; overview: ResourceOverview; range: number;
}) {
  const [page, setPage] = useState(1);
  const [revision, setRevision] = useState(0);
  const fromTick = overview.weeks.slice(-range)[0]?.tick ?? overview.from_tick;
  const toTick = overview.to_tick;
  const load = useCallback((signal: AbortSignal) => getResourceHistory(careerId, resource, fromTick, toTick, page, signal), [careerId, resource, fromTick, toTick, page]);
  const query = useResourceQuery(JSON.stringify([careerId, resource, fromTick, toTick, page, revision]), load);
  const history = query.data;
  return <section className="resource-screen__panel" aria-label="Movement history" aria-busy={query.loading}>
    <div className="resource-screen__section-header"><div><h2>Movement history</h2><p>Every recorded {resource === "money" ? "income, expense and correction" : "gain, loss and correction"} in the selected range.</p></div>{history && <span className="resource-screen__badge">{new Intl.NumberFormat("en-US").format(BigInt(history.total_count))} movements</span>}</div>
    {query.loading && <p role="status">Loading movements…</p>}
    {query.error && <div><p role="alert">{query.error}</p><button type="button" onClick={() => setRevision(value => value + 1)}>Retry history</button></div>}
    {history && history.movements.length === 0 && <p className="resource-screen__empty">No movements recorded in this range.</p>}
    {history && history.movements.length > 0 && (
      <div className="resource-screen__ledger">
        <div className="resource-screen__ledger-heading" aria-hidden="true"><span>Movement</span><span>Week</span><span>Source</span><span>Amount</span></div>
        <ol className="resource-screen__movements" aria-label={resource === "money" ? "Budget movements" : "Fan movements"}>
          {history.movements.map(movement => {
            const direction = BigInt(movement.amount) < 0n ? "negative" : BigInt(movement.amount) > 0n ? "positive" : "neutral";
            const DirectionIcon = direction === "negative" ? ArrowUpRight : ArrowDownLeft;
            return <li key={movement.id} className="resource-screen__movement" data-direction={direction}>
              <div className="resource-screen__movement-main">
                <span className="resource-screen__movement-icon" aria-hidden="true"><DirectionIcon size={18} /></span>
                <div><h3>{movement.description || originLabels[movement.origin]}</h3>
                  {movement.event_id && <Link className="resource-screen__show-link" to={`${careerPath}/history/${movement.event_id}`}>View show <ArrowUpRight size={14} aria-hidden="true" /></Link>}
                </div>
              </div>
              <span className="resource-screen__movement-week">{formatResourceWeek(movement.tick)}</span>
              <span className="resource-screen__movement-source">{originLabels[movement.origin]}</span>
              <strong className={`resource-screen__movement-amount resource-screen__${direction}`}>{formatResource(movement.amount, resource, true)}</strong>
            </li>;
          })}
        </ol>
      </div>
    )}
    <nav className="resource-screen__pagination" aria-label="Movement pagination"><button type="button" aria-label="Previous movement page" disabled={query.loading || page <= 1} onClick={() => setPage(value => value - 1)}><ChevronLeft size={16} aria-hidden="true" />Previous</button><span>Page {page}</span><button type="button" disabled={query.loading || !history?.has_next || page >= 10000} onClick={() => setPage(value => value + 1)}>Next<ChevronRight size={16} aria-hidden="true" /></button></nav>
  </section>;
}
