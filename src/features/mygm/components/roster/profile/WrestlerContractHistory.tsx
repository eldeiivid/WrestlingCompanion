import { useId } from "react";
import { RefreshCw } from "lucide-react";

import { useWrestlerContractHistory } from "../../../hooks/roster/useWrestlerContractHistory";
import type { CareerRosterAcquisition } from "../../../types/roster/careerRoster.types";
import type {
  ContractHistoryAction,
  ContractHistoryActionType,
  ContractHistoryStatus,
} from "../../../types/roster/wrestlerContractHistory.types";
import { formatShortTick, plural } from "./profileFormat";

import "./WrestlerContractHistory.scss";

interface WrestlerContractHistoryProps {
  careerId: string;
  wrestlerId: string;
}

const acquisitionLabels: Record<CareerRosterAcquisition, string> = {
  draft: "the draft",
  market: "the market",
  custom: "a custom signing",
  transfer: "a transfer",
};

const statusLabels: Record<ContractHistoryStatus, string> = {
  active: "Active",
  scheduled: "Scheduled",
  terminated: "Released",
  expired: "Expired",
  ended: "Ended",
  season_ended: "Season ended",
};

const actionLabels: Record<ContractHistoryActionType, string> = {
  signed: "Signed",
  extended: "Extended",
  terminated: "Released",
  expired: "Contract expired",
  season_ended: "Ended at season transition",
  retained: "Retained for the new season",
  drafted: "Selected in the season draft",
};

const currencyFormatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

// One line of detail under each action: length, new end and cost
function describeAction(action: ContractHistoryAction): string {
  const parts: string[] = [formatShortTick(action.tick)];

  if (action.added_weeks !== null) {
    parts.push(
      action.action === "signed"
        ? plural(action.added_weeks, "week")
        : `+${plural(action.added_weeks, "week")}`,
    );
  }
  if (action.new_end_tick !== null) {
    parts.push(`until ${formatShortTick(action.new_end_tick)}`);
  }
  if (action.cost !== null) {
    parts.push(currencyFormatter.format(BigInt(action.cost)));
  }
  if (action.action === "terminated") parts.push("no cost or refund");
  if (action.action === "expired") parts.push("released automatically");

  return parts.join(" · ");
}

// Wrestler profile · contract history (c-wrestler-profile.html §6): one card per roster spell with
// a timeline of its contract actions.
export default function WrestlerContractHistory({
  careerId,
  wrestlerId,
}: WrestlerContractHistoryProps) {
  const headingId = useId();
  const { data, page, isLoading, errorMessage, goToPage, retry } =
    useWrestlerContractHistory(careerId, wrestlerId);

  return (
    <section
      className="wrestler-contracts"
      aria-labelledby={headingId}
      aria-busy={isLoading}
    >
      <header className="wrestler-contracts__head">
        <h2 id={headingId}>Contract history</h2>
        {data && data.total_count > 0 && (
          <span>{plural(data.total_count, "roster spell")}</span>
        )}
        <div className="wrestler-contracts__tools">
          <button
            className="wrestler-contracts__icon"
            type="button"
            disabled={isLoading}
            onClick={retry}
            aria-label="Refresh contract history"
          >
            <RefreshCw size={16} aria-hidden="true" />
          </button>
        </div>
      </header>

      {isLoading ? (
        <>
          <span className="wrestler-contracts__skeleton" />
          <p className="wrestler-contracts__sr" role="status">
            Loading contract history…
          </p>
        </>
      ) : errorMessage ? (
        <div className="wrestler-contracts__state">
          <p role="alert">{errorMessage}</p>
          <button
            className="wrestler-contracts__button"
            type="button"
            onClick={retry}
          >
            Try again
          </button>
        </div>
      ) : data && data.items.length === 0 ? (
        <p className="wrestler-contracts__empty">
          This wrestler has not joined your roster yet.
        </p>
      ) : data ? (
        <>
          <ol className="wrestler-contracts__list">
            {data.items.map((stage) => (
              <li
                className="wrestler-contracts__spell"
                key={stage.membership_id}
              >
                <header>
                  <b>{stage.brand_name}</b>
                  <span>
                    Joined through {acquisitionLabels[stage.acquisition_type]}
                  </span>
                  <span
                    className={`wrestler-contracts__pill${stage.status === "active" ? " is-hot" : ""}`}
                  >
                    {statusLabels[stage.status]}
                  </span>
                </header>

                <dl>
                  <div>
                    <dt>Joined</dt>
                    <dd>{formatShortTick(stage.joined_tick)}</dd>
                  </div>
                  <div>
                    <dt>Contract until</dt>
                    <dd>
                      {stage.contract_end_tick === null
                        ? "No expiration"
                        : formatShortTick(stage.contract_end_tick)}
                    </dd>
                  </div>
                  {stage.left_tick !== null && (
                    <div>
                      <dt>Left</dt>
                      <dd>{formatShortTick(stage.left_tick)}</dd>
                    </div>
                  )}
                  {stage.remaining_weeks !== null && (
                    <div>
                      <dt>Remaining</dt>
                      <dd>{plural(stage.remaining_weeks, "week")}</dd>
                    </div>
                  )}
                </dl>

                {stage.actions.length > 0 ? (
                  <ol className="wrestler-contracts__timeline">
                    {stage.actions.map((action) => (
                      <li key={action.id} className={`is-${action.action}`}>
                        <b>{actionLabels[action.action]}</b>
                        <span>{describeAction(action)}</span>
                      </li>
                    ))}
                  </ol>
                ) : (
                  <p className="wrestler-contracts__none">
                    No contract actions were recorded for this roster spell.
                  </p>
                )}
              </li>
            ))}
          </ol>

          {data.total_pages > 1 && (
            <nav
              className="wrestler-contracts__pages"
              aria-label="Contract history pages"
            >
              <button
                className="wrestler-contracts__button"
                type="button"
                disabled={page <= 1}
                onClick={() => goToPage(page - 1)}
              >
                Previous
              </button>
              <span>
                Page {page} of {data.total_pages}
              </span>
              <button
                className="wrestler-contracts__button"
                type="button"
                disabled={page >= data.total_pages}
                onClick={() => goToPage(page + 1)}
              >
                Next
              </button>
            </nav>
          )}
        </>
      ) : null}
    </section>
  );
}
