import { useMyGmCareerPath } from "../../../hooks/useMyGmCareerPath";
import { useEffect, useId, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, CalendarDays, CalendarPlus, Check, ClipboardCheck } from "lucide-react";

import { dashboardService } from "../../../services/dashboardService";
import type { DashboardCurrentShow } from "../../../types/dashboard.types";
import type { MyGmCareerDetails } from "../../../types/mygm.types";
import arenaBackground from "../../../../../assets/backgrounds/news-arena.png";

import "./DashboardWelcome.scss";

export default function DashboardWelcome({ career }: { career: MyGmCareerDetails }) {
  const careerPath = useMyGmCareerPath();
  const headingId = useId();
  const key = `${career.id}:${career.current_tick}`;
  const [state, setState] = useState<{ key: string; show: DashboardCurrentShow | null; status: "ready" | "loading" | "error" }>({ key, show: null, status: "loading" });
  const [failedBackground, setFailedBackground] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    void dashboardService.getCurrentShow(career.id, career.current_tick, controller.signal).then(
      show => {
        if (!controller.signal.aborted) setState({ key, show, status: "ready" });
      },
      () => {
        // Booking remains accessible when the optional show preview is unavailable.
        if (!controller.signal.aborted) setState({ key, show: null, status: "error" });
      },
    );
    return () => controller.abort();
  }, [career.id, career.current_tick, key]);

  const show = state.key === key ? state.show : null;
  const confirmed = show?.status === "confirmed";
  const ActionIcon = confirmed ? ClipboardCheck : CalendarPlus;
  const status = state.key === key ? state.status : "loading";
  const season = Math.floor((career.current_tick - 1) / 50) + 1;
  const week = ((career.current_tick - 1) % 50) + 1;
  const background = career.brand_background_url && career.brand_background_url !== failedBackground ? career.brand_background_url : arenaBackground;

  return (
    <header className="dashboard-welcome" aria-labelledby={headingId}>
      <img className="dashboard-welcome__background" src={background} alt="" aria-hidden="true" onError={() => setFailedBackground(background)} />
      <div className="dashboard-welcome__copy">
        <p className="dashboard-welcome__eyebrow">Dashboard <span aria-hidden="true">/</span> Your command center</p>
        <h1 id={headingId}>
          {confirmed ? "The stage is set." : "Your next big night."}
          <span>{confirmed ? "Make it count." : "Starts here."}</span>
        </h1>
        <p className="dashboard-welcome__description">
          {confirmed
            ? "Your card is confirmed. Play your show, then record the results and bring your stories to life."
            : "Book the matches. Build the rivalries. Make this week's show one to remember."}
        </p>
        <div className="dashboard-welcome__actions">
          <Link className="dashboard-welcome__cta" to={`${careerPath}/booking${confirmed ? "/results" : ""}`}>
            <ActionIcon size={18} aria-hidden="true" />
            {confirmed ? "Record results" : show ? "Continue booking" : "Open booking"}
            <ArrowRight size={18} aria-hidden="true" />
          </Link>
        </div>
      </div>
      <section className="dashboard-welcome__agenda" aria-label="Next show" aria-busy={status === "loading"}>
        <div className="dashboard-welcome__agenda-heading"><span>Up next</span><CalendarDays size={24} aria-hidden="true" /></div>
        <p className="dashboard-welcome__period">Season {season} <span>· Week {week}</span></p>
        <h2>{status === "loading" ? "Loading your show…" : show?.name ?? "Your next main event"}</h2>
        <p className="dashboard-welcome__agenda-description">{status === "error" ? "Open booking to view your current show." : confirmed ? "Your card is locked in. Bring the results back to your career." : "Set the matches. Build the moments. Make this week yours."}</p>
        <span className={`dashboard-welcome__show-status${confirmed ? " dashboard-welcome__show-status--confirmed" : ""}`}>
          {confirmed ? <Check size={18} aria-hidden="true" /> : <CalendarPlus size={18} aria-hidden="true" />}
          {status === "loading" ? "Checking show status" : status === "error" ? "Booking available" : confirmed ? "Card confirmed" : show ? "Booking in progress" : "Ready to plan"}
        </span>
      </section>
    </header>
  );
}
