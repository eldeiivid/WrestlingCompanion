import { useEffect, useState } from "react";
import type { CSSProperties, ReactNode } from "react";
import { CalendarDays, Pause, Play, Trophy, UsersRound } from "lucide-react";
import { Link } from "react-router-dom";

import brandLogo from "../../../assets/brand/logo-satin-gold.svg";
import brandSymbol from "../../../assets/brand/symbol-satin-gold.svg";
import arenaBackground from "../../../assets/backgrounds/news-arena.png";

import "./AuthLayout.scss";

interface AuthLayoutProps {
  children: ReactNode;
  mode: "login" | "register";
}

export default function AuthLayout({ children, mode }: AuthLayoutProps) {
  const [effectsPaused, setEffectsPaused] = useState(false);
  const [pageActive, setPageActive] = useState(true);
  useEffect(() => {
    const update = () => setPageActive(!document.hidden);
    update();
    document.addEventListener("visibilitychange", update);
    return () => document.removeEventListener("visibilitychange", update);
  }, []);
  return (
    <div className={`auth-layout auth-layout--${mode}`} data-effects-paused={effectsPaused || !pageActive} style={{ "--auth-arena": `url("${arenaBackground}")` } as CSSProperties}>
      <div className="auth-layout__atmosphere" aria-hidden="true">
        <span className="auth-layout__glow" />
        <div className="auth-layout__particles">
          {Array.from({ length: 18 }, (_, index) => <span key={index} style={{
            "--x": `${8 + (index * 19) % 84}%`,
            "--y": `${12 + (index * 23) % 76}%`,
            "--delay": `${index * -1.7}s`,
            "--duration": `${16 + (index % 5) * 3}s`,
          } as CSSProperties} />)}
        </div>
      </div>
      <header className="auth-layout__header">
        <Link
          className="auth-layout__brand"
          to="/"
          aria-label="Wrestling Book home"
        >
          <img src={brandLogo} alt="" />
        </Link>

        <span className="auth-layout__header-caption">
          Your wrestling story, organized.
        </span>
        <button className="auth-layout__motion" type="button" aria-label={effectsPaused ? "Resume background effects" : "Pause background effects"} aria-pressed={effectsPaused} onClick={() => setEffectsPaused(value => !value)}>
          {effectsPaused ? <Play size={16} aria-hidden="true" /> : <Pause size={16} aria-hidden="true" />}
          <span>Effects</span>
        </button>
      </header>

      <main className="auth-layout__main">
        <aside className="auth-layout__story" aria-label="About Wrestling Book">
          <div className="auth-layout__story-copy">
            <p className="auth-layout__eyebrow">{mode === "register" ? "Your story starts here." : "Your career. Center stage."}</p>

            <h2>
              Build the card.
              <br />{" "}
              Create the rivalry.
              <br />{" "}
              Own the story.
            </h2>

            <p className="auth-layout__description">
              {mode === "register"
                ? "Bring your roster, rivalries and championship stories together. Create your account and start building your wrestling world."
                : "From your first draft to your biggest main event. Keep your wrestling world together in Wrestling Book."}
            </p>
          </div>

          <div className="auth-layout__art" aria-hidden="true">
            <img src={brandSymbol} alt="" />
            <span>Built for your next main event.</span>
          </div>

          <ul className="auth-layout__features" aria-label="Career tools">
            <li>
              <UsersRound size={17} aria-hidden="true" />
              Your roster
            </li>

            <li>
              <CalendarDays size={17} aria-hidden="true" />
              Your shows
            </li>

            <li>
              <Trophy size={17} aria-hidden="true" />
              Your legacy
            </li>
          </ul>
        </aside>

        <section className="auth-layout__panel">
          <div className="auth-layout__form-container" key={mode}>{children}</div>
        </section>
      </main>

      <footer className="auth-layout__footer">
        Built for the stories you create.
      </footer>
    </div>
  );
}
