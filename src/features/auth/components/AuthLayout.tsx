import { useEffect, useState } from "react";
import type { CSSProperties, ReactNode } from "react";
import { CalendarDays, Pause, Play, Trophy, UsersRound } from "lucide-react";
import { Link } from "react-router-dom";

import brandLogo from "../../../assets/brand/logo-satin-gold.svg";
import arenaDesktop from "../../../assets/backgrounds/news-arena-destkop.webp";
import arenaMobile from "../../../assets/backgrounds/news-arena-mobile.webp";

import "./AuthLayout.scss";

interface AuthLayoutProps {
  children: ReactNode;
  mode: "login" | "register";
}

const copy = {
  login: {
    eyebrow: "Your career. Center stage.",
    description:
      "From your first draft to your biggest main event. Keep your wrestling world together in Wrestling Book.",
  },
  register: {
    eyebrow: "Your story starts here.",
    description:
      "Bring your roster, rivalries and championship stories together. Create your account and start building your wrestling world.",
  },
};

// Full-bleed arena stage with the form in a card (STYLE-GUIDE §7.8, §13 · c-auth.html)
export default function AuthLayout({ children, mode }: AuthLayoutProps) {
  const [effectsPaused, setEffectsPaused] = useState(false);
  const [pageActive, setPageActive] = useState(true);

  useEffect(() => {
    const update = () => setPageActive(!document.hidden);
    update();
    document.addEventListener("visibilitychange", update);
    return () => document.removeEventListener("visibilitychange", update);
  }, []);

  const arena = {
    "--auth-arena": `url("${arenaDesktop}")`,
    "--auth-arena-mobile": `url("${arenaMobile}")`,
  } as CSSProperties;

  return (
    <div
      className={`auth-layout auth-layout--${mode}`}
      data-effects-paused={effectsPaused || !pageActive}
      style={arena}
    >
      <div className="auth-layout__bg" aria-hidden="true" />

      <div className="auth-layout__inner">
        <header className="auth-layout__header">
          <Link className="auth-layout__brand" to="/" aria-label="Wrestling Book home">
            <img src={brandLogo} alt="" />
          </Link>

          <span className="auth-layout__caption">Your wrestling story, organized.</span>

          <button
            className="auth-layout__motion"
            type="button"
            aria-label={effectsPaused ? "Resume background effects" : "Pause background effects"}
            aria-pressed={effectsPaused}
            onClick={() => setEffectsPaused((value) => !value)}
          >
            {effectsPaused ? <Play size={16} aria-hidden="true" /> : <Pause size={16} aria-hidden="true" />}
            <span>Effects</span>
          </button>
        </header>

        <aside className="auth-layout__story" aria-label="About Wrestling Book">
          <p className="auth-layout__eyebrow">
            <span className="auth-layout__pulse" aria-hidden="true" />
            {copy[mode].eyebrow}
          </p>

          <h2>
            Build the card. Create the rivalry. <span>Own the story.</span>
          </h2>

          <p className="auth-layout__description">{copy[mode].description}</p>

          <ul className="auth-layout__features" aria-label="Career tools">
            <li>
              <UsersRound size={18} aria-hidden="true" />
              Your roster
            </li>
            <li>
              <CalendarDays size={18} aria-hidden="true" />
              Your shows
            </li>
            <li>
              <Trophy size={18} aria-hidden="true" />
              Your legacy
            </li>
          </ul>
        </aside>

        <main className="auth-layout__panel">
          <div className="auth-layout__card" key={mode}>
            {children}
          </div>
        </main>

        <footer className="auth-layout__footer">Built for the stories you create.</footer>
      </div>
    </div>
  );
}
