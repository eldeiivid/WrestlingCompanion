import { useId } from "react";
import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { ChevronLeft, RefreshCw } from "lucide-react";

import WrestlerProfileOverview from "./WrestlerProfileOverview";
import WrestlerProfileStats from "./WrestlerProfileStats";
import WrestlerRecentMatches from "./WrestlerRecentMatches";
import WrestlerChampionships from "./WrestlerChampionships";
import WrestlerActiveRivalries from "./WrestlerActiveRivalries";
import WrestlerContractHistory from "./WrestlerContractHistory";

import type {
  WrestlerProfileData,
  WrestlerProfileReign,
} from "../../../types/roster/wrestlerProfile.types";

interface WrestlerProfileViewProps {
  careerId: string;
  backPath: string;
  backLabel: string;
  data: WrestlerProfileData | null;
  championshipHistory?: WrestlerProfileReign[];
  isLoading: boolean;
  errorMessage: string;
  canRefresh: boolean;
  onRetry: () => void;
  actions?: ReactNode;
  contractHistoryWrestlerId?: string;
}

// Wrestler profile (c-wrestler-profile.html): spotlight, career numbers, then matches beside
// championships, rivalries and contracts. Shared by the roster and market profiles.
export default function WrestlerProfileView({
  careerId,
  backPath,
  backLabel,
  data,
  championshipHistory,
  isLoading,
  errorMessage,
  canRefresh,
  onRetry,
  actions,
  contractHistoryWrestlerId,
}: WrestlerProfileViewProps) {
  const headingId = useId();
  const stats = data?.stats;
  const winRate =
    stats && stats.matches > 0
      ? Math.round((stats.wins / stats.matches) * 1000) / 10
      : null;

  return (
    <article
      className="wrestler-profile"
      aria-labelledby={headingId}
      aria-busy={isLoading}
    >
      <nav className="wrestler-profile__bar" aria-label="Profile">
        <Link className="wrestler-profile__back" to={backPath}>
          <ChevronLeft size={18} aria-hidden="true" />
          {backLabel}
        </Link>
        <button
          className="wrestler-profile__refresh"
          type="button"
          disabled={isLoading || !canRefresh}
          onClick={onRetry}
          aria-label="Refresh wrestler profile"
        >
          <RefreshCw size={16} aria-hidden="true" />
        </button>
      </nav>

      {isLoading ? (
        <>
          <span className="wrestler-profile__skeleton is-spotlight" />
          <span className="wrestler-profile__skeleton is-numbers" />
          <h1 id={headingId} className="wrestler-profile__sr" role="status">
            Loading wrestler profile…
          </h1>
        </>
      ) : errorMessage || !data ? (
        <div className="wrestler-profile__state">
          <h1 id={headingId}>The wrestler profile could not be loaded</h1>
          <p role="alert">{errorMessage || "No profile data was returned."}</p>
          {canRefresh && (
            <button
              className="wrestler-profile__retry"
              type="button"
              onClick={onRetry}
            >
              Try again
            </button>
          )}
        </div>
      ) : (
        <>
          <WrestlerProfileOverview
            headingId={headingId}
            wrestler={data.wrestler}
            currentTick={data.current_tick}
            championships={data.championships}
            winRate={winRate}
            actions={actions}
          />

          <WrestlerProfileStats stats={data.stats} winRate={winRate} />

          <div className="wrestler-profile__cols">
            <div>
              <WrestlerRecentMatches
                history={data.match_history}
                wrestlerId={data.wrestler.id}
              />
            </div>

            <div>
              <WrestlerChampionships
                championships={data.championships}
                history={championshipHistory}
                wrestlerId={data.wrestler.id}
              />

              <WrestlerActiveRivalries
                careerId={careerId}
                rivalries={data.rivalries}
              />

              {contractHistoryWrestlerId ? (
                <WrestlerContractHistory
                  key={`contract-history:${careerId}:${contractHistoryWrestlerId}`}
                  careerId={careerId}
                  wrestlerId={contractHistoryWrestlerId}
                />
              ) : (
                <section
                  className="wrestler-contracts"
                  aria-label="Contract history"
                >
                  <header className="wrestler-contracts__head">
                    <h2>Contract history</h2>
                  </header>
                  <p className="wrestler-contracts__empty">
                    This wrestler has not joined your roster yet.
                  </p>
                </section>
              )}
            </div>
          </div>
        </>
      )}
    </article>
  );
}
