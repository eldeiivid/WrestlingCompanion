import { useOutletContext } from "react-router-dom";
import DashboardWelcome from "../components/dashboard/welcome/DashboardWelcome";

import ChampionsWidget from "../components/dashboard/championships/ChampionsWidget";
import LatestShowWidget from "../components/dashboard/last-show/LatestShowWidget";
import NewsWidget from "../components/dashboard/news/NewsWidget";
import FeaturedRivalriesWidget from "../components/dashboard/rivalries/FeaturedRivalriesWidget";
import CareerShortcuts from "../components/dashboard/shortcuts/CareerShortcuts";
import RecordBookWidget from "../components/dashboard/record-book/RecordBookWidget";
import ResourcesWidget from "../components/dashboard/resources/ResourcesWidget";

import { useMyGmDashboard } from "../hooks/useMyGmDashboard";
import { useFeaturedRivalries } from "../hooks/rivalries/useFeaturedRivalries";

import type { MyGmOutletContext } from "../types/mygm.types";

import "./DashboardScreen.scss";

export default function DashboardScreen() {
  const { career } = useOutletContext<MyGmOutletContext>();

  const { data, isLoading, errorMessage, retry } = useMyGmDashboard(career.id);
  // Hero portraits: the hottest active rivalry (the rivalries section still loads its own list)
  const rivalries = useFeaturedRivalries(career.id);
  const topRivalry = rivalries.data?.items[0] ?? null;

  return (
    <div className="dashboard-screen">
      <DashboardWelcome
        career={career}
        hasCompletedShows={data?.has_completed_shows ?? false}
        rivalry={topRivalry}
      />

      <div className="dashboard-screen__sections">
        <div className="dashboard-screen__block">
          <NewsWidget key={`news:${career.id}`} careerId={career.id} />
        </div>

        {career.finances_enabled && career.fans_enabled && (
          <div className="dashboard-screen__block">
            <ResourcesWidget
              key={`resources:${career.id}`}
              careerId={career.id}
              currentTick={career.current_tick}
              budgetTotal={career.budget_total}
              fansTotal={career.fans_total}
            />
          </div>
        )}

        <div className="dashboard-screen__block" id="latest-show">
          <LatestShowWidget
            key={`latest-show:${career.id}`}
            careerId={career.id}
          />
        </div>

        <div className="dashboard-screen__block">
          <FeaturedRivalriesWidget
            key={`rivalries:${career.id}`}
            careerId={career.id}
          />
        </div>

        <div className="dashboard-screen__block">
          {isLoading ? (
            <section
              className="dashboard-screen__loading"
              aria-labelledby="dashboard-championships-loading"
              aria-busy="true"
            >
              <h2 id="dashboard-championships-loading">Championships</h2>

              <p role="status">Loading championships…</p>

              <div className="dashboard-screen__skeletons" aria-hidden="true">
                <span />
                <span />
                <span />
              </div>
            </section>
          ) : errorMessage ? (
            <section
              className="dashboard-screen__error"
              aria-labelledby="dashboard-championships-error"
            >
              <h2 id="dashboard-championships-error">Championships</h2>

              <p role="alert">{errorMessage}</p>

              <button type="button" onClick={retry}>
                Try again
              </button>
            </section>
          ) : data ? (
            <ChampionsWidget
              careerId={career.id}
              currentTick={career.current_tick}
              championships={data.championships}
            />
          ) : null}
        </div>

        <div className="dashboard-screen__block">
          <CareerShortcuts />
        </div>

        <div className="dashboard-screen__block">
          <RecordBookWidget
            key={`record-book:${career.id}`}
            careerId={career.id}
          />
        </div>
      </div>
    </div>
  );
}
