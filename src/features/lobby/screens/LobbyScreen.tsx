import { useEffect, useState } from "react";
import type { CSSProperties } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  CalendarDays,
  Check,
  Globe2,
  LoaderCircle,
  LogOut,
  Pause,
  Play,
  Plus,
  Swords,
  Trophy,
  UsersRound,
} from "lucide-react";

import { useAuth } from "../../auth/hooks/useAuth";

import brandLogo from "../../../assets/brand/logo-flat-gold.svg";
import brandSymbol from "../../../assets/brand/symbol-satin-gold.svg";
import arenaBackground from "../../../assets/backgrounds/news-arena.png";

import "./LobbyScreen.scss";

export default function LobbyScreen() {
  const { user, signOut } = useAuth();

  const [isSigningOut, setIsSigningOut] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [effectsPaused, setEffectsPaused] = useState(false);
  const [pageActive, setPageActive] = useState(true);

  useEffect(() => {
    const update = () => setPageActive(!document.hidden);
    update();
    document.addEventListener("visibilitychange", update);
    return () => document.removeEventListener("visibilitychange", update);
  }, []);

  const username = user?.user_metadata?.username;
  const fullName = user?.user_metadata?.full_name;

  const displayName =
    typeof username === "string" && username.trim()
      ? username.trim()
      : typeof fullName === "string" && fullName.trim()
        ? fullName.trim()
        : "Manager";

  async function handleSignOut() {
    if (isSigningOut) return;

    setIsSigningOut(true);
    setErrorMessage("");

    try {
      await signOut();
    } catch {
      setErrorMessage("Unable to sign out. Please try again.");
    } finally {
      setIsSigningOut(false);
    }
  }

  return (
    <div className="lobby" style={{ "--lobby-arena": `url("${arenaBackground}")` } as CSSProperties} data-effects-paused={effectsPaused || !pageActive}>
      <div className="lobby__atmosphere" aria-hidden="true">
        {Array.from({ length: 18 }, (_, index) => (
          <span key={index} style={{
            "--x": `${4 + (index * 17) % 92}%`,
            "--y": `${8 + (index * 23) % 85}%`,
            "--delay": `${index * -1.7}s`,
            "--duration": `${18 + (index % 5) * 3}s`,
          } as CSSProperties} />
        ))}
      </div>
      <a className="lobby__skip" href="#lobby-modes-title">Skip to game modes</a>
      <header className="lobby__header">
        <div className="lobby__header-inner">
          <Link className="lobby__brand" to="/" aria-label="Wrestling Book home">
            <img src={brandLogo} alt="" />
          </Link>

          <div className="lobby__account">
            <button className="lobby__icon-button lobby__effects" type="button" aria-label={effectsPaused ? "Resume background effects" : "Pause background effects"} aria-pressed={effectsPaused} onClick={() => setEffectsPaused(value => !value)}>
              {effectsPaused ? <Play size={16} aria-hidden="true" /> : <Pause size={16} aria-hidden="true" />}
            </button>
            <span className="lobby__avatar" aria-hidden="true">
              {displayName.charAt(0).toUpperCase()}
            </span>

            <span className="lobby__username">{displayName}</span>

            <button
              className="lobby__icon-button"
              type="button"
              onClick={handleSignOut}
              disabled={isSigningOut}
              aria-label={isSigningOut ? "Signing out" : "Sign out"}
              title="Sign out"
            >
              {isSigningOut ? <LoaderCircle className="lobby__spinner" size={19} aria-hidden="true" /> : <LogOut size={19} aria-hidden="true" />}
              <span>{isSigningOut ? "Signing out…" : "Sign out"}</span>
            </button>
          </div>
        </div>
      </header>

      <main className="lobby__content">
        <section className="lobby__welcome" aria-labelledby="lobby-title">
          <p className="lobby__eyebrow">Welcome back, {displayName}</p>

          <h1 id="lobby-title">
            Big moments.<br />
            <span>Start with you.</span>
          </h1>

          <p className="lobby__description">
            Your roster. Your rivalries. Your legacy.
            Choose your mode and take your place at ringside.
          </p>
        </section>

        {errorMessage && (
          <p className="lobby__error" role="alert">
            {errorMessage}
          </p>
        )}

        <section
          className="lobby__mode-section"
          aria-labelledby="lobby-modes-title"
        >
          <header className="lobby__section-header">
            <h2 id="lobby-modes-title" tabIndex={-1}>Choose your mode</h2>
            <span>WWE 2K26</span>
          </header>

          <div className="lobby__modes">
            <article
              className="mode-card mode-card--active"
              aria-labelledby="mygm-mode-title"
            >
              <div className="mode-card__topline">
                <span className="mode-card__eyebrow">The general manager's desk</span>

                <span className="mode-card__status">
                  <Check size={13} aria-hidden="true" />
                  Available
                </span>
              </div>

              <div className="mode-card__art" aria-hidden="true">
                <div className="mode-card__orbit" />
                <div className="mode-card__ring"><i /><i /><i /></div>
                <img src={brandSymbol} alt="" />
                <span>Build your legacy</span>
              </div>

              <div className="mode-card__content">
                <span className="mode-card__category">Career management</span>
                <h3 id="mygm-mode-title">MyGM</h3>

                <p>
                  Build a brand that leaves a legacy. Draft your roster, book
                  the card and make every season count.
                </p>
              </div>

              <ul className="mode-card__features" aria-label="MyGM features">
                <li>
                  <UsersRound size={16} aria-hidden="true" />
                  Roster
                </li>

                <li>
                  <CalendarDays size={16} aria-hidden="true" />
                  Booking
                </li>

                <li>
                  <Trophy size={16} aria-hidden="true" />
                  Records
                </li>
              </ul>

              <div className="mode-card__actions">
                <Link className="mode-card__action" to="/mygm">
                  Enter MyGM
                  <ArrowRight size={19} aria-hidden="true" />
                </Link>
                <Link className="mode-card__secondary" to="/mygm/new">
                  <Plus size={17} aria-hidden="true" /> Create a career
                </Link>
              </div>
            </article>

            <article
              className="mode-card mode-card--upcoming"
              aria-labelledby="universe-mode-title"
            >
              <div className="mode-card__topline">
                <span className="mode-card__eyebrow">Creative sandbox</span>

                <span className="mode-card__status mode-card__status--muted">
                  Coming soon
                </span>
              </div>

              <div className="mode-card__art" aria-hidden="true">
                <Globe2 strokeWidth={0.7} />
              </div>

              <div className="mode-card__content">
                <h3 id="universe-mode-title">Universe</h3>

                <p>
                  A world built around your imagination. Shape your brands,
                  create rivalries and tell stories on your terms.
                </p>
              </div>

              <ul
                className="mode-card__features"
                aria-label="Planned Universe features"
              >
                <li>
                  <Globe2 size={16} aria-hidden="true" />
                  Brands
                </li>

                <li>
                  <Swords size={16} aria-hidden="true" />
                  Rivalries
                </li>
              </ul>

              <p className="mode-card__upcoming-note">
                The next chapter is in the works.
              </p>
            </article>
          </div>
        </section>

        <footer className="lobby__footer">
          <img src={brandSymbol} alt="" aria-hidden="true" />
          <p>Your stories. All in one book.</p>
        </footer>
      </main>
    </div>
  );
}
