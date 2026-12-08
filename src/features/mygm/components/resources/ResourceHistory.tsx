import { useCallback, useId, useState } from "react";
import { Link } from "react-router-dom";
import {
  ChevronLeft,
  ChevronRight,
  FileSignature,
  PenLine,
} from "lucide-react";

import CareerSetupArtwork from "../career-setup/CareerSetupArtwork";
import { useResourceQuery } from "../../hooks/resources/useResourceQuery";
import { getResourceHistory } from "../../services/resources/resourcesService";
import { formatResource } from "../../rules/resources/resourceRules";
import {
  formatSignedResource,
  groupMovementsByWeek,
  movementPresentation,
  resourceOriginLabels,
  shortWeek,
  signOf,
} from "../../rules/resources/resourcePresentation";
import type {
  MyGmResource,
  ResourceChartWeek,
  ResourceMovement,
} from "../../types/resources/resources.types";

interface Props {
  careerId: string;
  careerPath: string;
  resource: MyGmResource;
  weeks: ResourceChartWeek[];
  fromTick: number;
  toTick: number;
}

function MovementRow({
  movement,
  resource,
  careerPath,
}: {
  movement: ResourceMovement;
  resource: MyGmResource;
  careerPath: string;
}) {
  const { kind, title, detail } = movementPresentation(movement);
  const sign = signOf(movement.amount);
  const wrestler = movement.wrestler ?? null;
  // A show opens its detail; a contract opens the wrestler's profile
  const target = movement.event_id
    ? { to: `${careerPath}/history/${movement.event_id}`, label: "View show ›" }
    : wrestler
      ? { to: `${careerPath}/roster/${wrestler.id}`, label: "View profile ›" }
      : null;
  const content = (
    <>
      <span
        className={`resource-history__thumb${kind === "show" ? " is-show" : ""}${wrestler?.image_url ? " is-photo" : ""}`}
        aria-hidden="true"
      >
        {kind === "show" ? (
          <b>W{movement.week}</b>
        ) : wrestler?.image_url ? (
          <CareerSetupArtwork
            src={wrestler.image_url}
            fallback={<FileSignature size={24} />}
          />
        ) : kind === "contract" ? (
          <FileSignature size={24} />
        ) : (
          <PenLine size={24} />
        )}
      </span>
      <span className="resource-history__what">
        <span>{resourceOriginLabels[movement.origin]}</span>
        <b>{wrestler?.name ?? title}</b>
        {detail && <small>{detail}</small>}
      </span>
      <span className={`resource-history__amount${sign ? ` ${sign}` : ""}`}>
        {formatSignedResource(movement.amount, resource)}
        {target && <small>{target.label}</small>}
      </span>
    </>
  );

  return (
    <li>
      {target ? (
        <Link className="resource-history__row" to={target.to}>
          {content}
        </Link>
      ) : (
        <div className="resource-history__row">{content}</div>
      )}
    </li>
  );
}

function HistorySkeleton() {
  return (
    <div className="resource-history__ledger" aria-hidden="true">
      {[0, 1].map((group) => (
        <div key={group} className="resource-history__week">
          <span className="resource-history__skeleton is-head" />
          <div className="resource-history__rows">
            {[0, 1].map((row) => (
              <span key={row} className="resource-history__skeleton" />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

// Movement history (c-budget.html §4): grouped by week, each week with its net and closing total
export default function ResourceHistory({
  careerId,
  careerPath,
  resource,
  weeks,
  fromTick,
  toTick,
}: Props) {
  const headingId = useId();
  const [page, setPage] = useState(1);
  const [revision, setRevision] = useState(0);
  const load = useCallback(
    (signal: AbortSignal) =>
      getResourceHistory(careerId, resource, fromTick, toTick, page, signal),
    [careerId, resource, fromTick, toTick, page],
  );
  const query = useResourceQuery(
    JSON.stringify([careerId, resource, fromTick, toTick, page, revision]),
    load,
  );
  const history = query.data;
  const money = resource === "money";

  function goTo(next: number) {
    setPage(next);
    document
      .getElementById(headingId)
      ?.scrollIntoView({ block: "start", behavior: "smooth" });
  }

  return (
    <section
      className="resource-history"
      aria-labelledby={headingId}
      aria-busy={query.loading}
    >
      <div className="resource-screen__shelf-head">
        <h2 id={headingId}>Movement history</h2>
        <span>
          {history
            ? `${new Intl.NumberFormat("en-US").format(BigInt(history.total_count))} movements · `
            : ""}
          every {money ? "income, expense" : "gain, loss"} and correction in the
          range
        </span>
      </div>

      {query.loading && <HistorySkeleton />}

      {query.error && (
        <div className="resource-screen__state">
          <p role="alert">{query.error}</p>
          <button
            className="resource-screen__button"
            type="button"
            onClick={() => setRevision((value) => value + 1)}
          >
            Try again
          </button>
        </div>
      )}

      {history && history.movements.length === 0 && (
        <p className="resource-screen__empty">
          No movements recorded in this range.
        </p>
      )}

      {history && history.movements.length > 0 && (
        <div className="resource-history__ledger">
          {groupMovementsByWeek(history.movements, weeks).map((group) => (
            <section
              key={group.tick}
              className="resource-history__week"
              aria-label={shortWeek(group.tick)}
            >
              <div className="resource-history__week-head">
                <b>{shortWeek(group.tick)}</b>
                {group.week?.is_current && (
                  <span className="resource-screen__pill is-hot">
                    In progress
                  </span>
                )}
                {group.week && (
                  <span className="resource-history__week-total">
                    Net{" "}
                    <strong
                      className={signOf(group.week.net_change) ?? undefined}
                    >
                      {formatSignedResource(group.week.net_change, resource)}
                    </strong>{" "}
                    · {group.week.is_current ? "so far" : "closed at"}{" "}
                    <strong>
                      {formatResource(group.week.closing_total, resource)}
                    </strong>
                  </span>
                )}
              </div>
              <ol className="resource-history__rows">
                {group.movements.map((movement) => (
                  <MovementRow
                    key={movement.id}
                    movement={movement}
                    resource={resource}
                    careerPath={careerPath}
                  />
                ))}
              </ol>
            </section>
          ))}
        </div>
      )}

      {(page > 1 || history?.has_next) && (
        <nav className="resource-history__pages" aria-label="Movement pages">
          <button
            type="button"
            disabled={query.loading || page <= 1}
            onClick={() => goTo(page - 1)}
          >
            <ChevronLeft size={16} aria-hidden="true" />
            Previous
          </button>
          <span>Page {page}</span>
          <button
            type="button"
            disabled={query.loading || !history?.has_next || page >= 10000}
            onClick={() => goTo(page + 1)}
          >
            Next
            <ChevronRight size={16} aria-hidden="true" />
          </button>
        </nav>
      )}
    </section>
  );
}
