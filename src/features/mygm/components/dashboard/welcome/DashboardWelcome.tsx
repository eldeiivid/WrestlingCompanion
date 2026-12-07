import { useEffect, useId, useState } from "react";
import type { CSSProperties } from "react";
import { Link } from "react-router-dom";

import { useMyGmCareerPath } from "../../../hooks/useMyGmCareerPath";
import { dashboardService } from "../../../services/dashboardService";
import type { DashboardCurrentShow } from "../../../types/dashboard.types";
import type { MyGmCareerDetails } from "../../../types/mygm.types";
import type {
  FeaturedRivalry,
  RivalryMember,
} from "../../../types/rivalries/rivalries.types";
import arenaBackground from "../../../../../assets/backgrounds/news-arena-destkop.webp";
import CareerSetupArtwork from "../../career-setup/CareerSetupArtwork";

import "./DashboardWelcome.scss";

interface DashboardWelcomeProps {
  career: MyGmCareerDetails;
  hasCompletedShows: boolean;
  rivalry: FeaturedRivalry | null;
}

type ShowStatus = "loading" | "ready" | "error";

function sideOf(rivalry: FeaturedRivalry, side: 1 | 2): RivalryMember[] {
  return rivalry.members.filter((member) => member.side === side);
}

function sideName(members: RivalryMember[]) {
  return members.map((member) => member.name).join(" & ");
}

// Stage hero (STYLE-GUIDE §7 · c-dashboard.html): this week's show and the hottest rivalry.
export default function DashboardWelcome({
  career,
  hasCompletedShows,
  rivalry,
}: DashboardWelcomeProps) {
  const careerPath = useMyGmCareerPath();
  const headingId = useId();
  const key = `${career.id}:${career.current_tick}`;
  const [state, setState] = useState<{
    key: string;
    show: DashboardCurrentShow | null;
    status: ShowStatus;
  }>({ key, show: null, status: "loading" });

  useEffect(() => {
    const controller = new AbortController();
    void dashboardService
      .getCurrentShow(career.id, career.current_tick, controller.signal)
      .then(
        (show) => {
          if (!controller.signal.aborted)
            setState({ key, show, status: "ready" });
        },
        () => {
          // Booking remains accessible when the optional show preview is unavailable.
          if (!controller.signal.aborted)
            setState({ key, show: null, status: "error" });
        },
      );
    return () => controller.abort();
  }, [career.id, career.current_tick, key]);

  const status: ShowStatus = state.key === key ? state.status : "loading";
  const show = state.key === key ? state.show : null;
  const confirmed = show?.status === "confirmed";
  const season = Math.floor((career.current_tick - 1) / 50) + 1;
  const week = ((career.current_tick - 1) % 50) + 1;

  const sideA = rivalry ? sideOf(rivalry, 1) : [];
  const sideB = rivalry ? sideOf(rivalry, 2) : [];
  const faceA = sideA.find((member) => member.image_url);
  const faceB = sideB.find((member) => member.image_url);
  const rivalryName =
    rivalry?.name?.trim() ||
    (sideA.length && sideB.length
      ? `${sideName(sideA)} vs ${sideName(sideB)}`
      : null);

  const stageStyle = {
    "--dashboard-stage": `url(${JSON.stringify(career.brand_background_url || arenaBackground)})`,
  } as CSSProperties;

  const ctaLabel = confirmed
    ? "Record results"
    : show
      ? "Continue booking"
      : "Book this week’s show";

  return (
    <section
      className="dashboard-welcome"
      aria-labelledby={headingId}
      style={stageStyle}
    >
      <div className="dashboard-welcome__bg" aria-hidden="true" />

      {faceA && faceB && (
        <div className="dashboard-welcome__fighters" aria-hidden="true">
          <CareerSetupArtwork src={faceA.image_url} fallback={null} />
          <CareerSetupArtwork src={faceB.image_url} fallback={null} />
          <span className="dashboard-welcome__vs" />
        </div>
      )}

      <div className="dashboard-welcome__top">
        <div className="dashboard-welcome__gm">
          {career.manager_image_url && (
            <CareerSetupArtwork
              src={career.manager_image_url}
              fallback={null}
            />
          )}
          <span>
            <b>{career.name}</b>
            <small>GM {career.manager_name}</small>
          </span>
        </div>
      </div>

      <div className="dashboard-welcome__copy">
        <p className="dashboard-welcome__eyebrow">
          <span className="dashboard-welcome__pulse" aria-hidden="true" />
          Up next · Season {season} · Week {week}
        </p>

        <h1 id={headingId}>
          {confirmed ? "The stage is" : "Your next"}{" "}
          <span>{confirmed ? "set." : "big night."}</span>
        </h1>

        {status === "loading" ? (
          <p className="dashboard-welcome__description" aria-busy="true">
            <span className="dashboard-welcome__skeleton" />
            <span className="dashboard-welcome__sr">
              Loading this week’s show
            </span>
          </p>
        ) : (
          <p className="dashboard-welcome__description">
            {status === "error" ? (
              "Open booking to see this week’s show."
            ) : confirmed ? (
              <>
                <b>{show.name}</b> is locked in. Play it in WWE 2K26, then
                record the results.
              </>
            ) : show ? (
              <>
                <b>{show.name}</b> · booking in progress. Finish the card when
                you’re ready.
              </>
            ) : (
              "No show booked yet this week. Build the card and make it count."
            )}
          </p>
        )}

        {rivalryName && (
          <p className="dashboard-welcome__rivalry">
            <span>Top rivalry</span> {rivalryName}
          </p>
        )}

        <div className="dashboard-welcome__actions">
          <Link
            className="dashboard-welcome__cta"
            to={`${careerPath}/booking${confirmed ? "/results" : ""}`}
          >
            {ctaLabel} ›
          </Link>
          {hasCompletedShows && (
            <a className="dashboard-welcome__ghost" href="#latest-show">
              Last show recap
            </a>
          )}
        </div>
      </div>
    </section>
  );
}
