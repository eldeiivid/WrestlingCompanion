import { useEffect, useState } from "react";
import type { CSSProperties } from "react";
import { Link } from "react-router-dom";
import {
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
import arenaDesktop from "../../../assets/backgrounds/news-arena-destkop.webp";
import arenaMobile from "../../../assets/backgrounds/news-arena-mobile.webp";
import mygmDesktop from "../../../assets/backgrounds/lobby-mygm-dekstop.webp";
import mygmMobile from "../../../assets/backgrounds/lobby-mygm-mobile.webp";
import universeArt from "../../../assets/backgrounds/lobby-universe-dekstop.webp";

import "./LobbyScreen.scss";

// Game-menu header, arena welcome stage and one scene card per mode (STYLE-GUIDE §13 · c-lobby.html)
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

  const art = {
    "--lobby-arena": `url("${arenaDesktop}")`,
    "--lobby-arena-mobile": `url("${arenaMobile}")`,
    "--lobby-mygm": `url("${mygmDesktop}")`,
    "--lobby-mygm-mobile": `url("${mygmMobile}")`,
    "--lobby-universe": `url("${universeArt}")`,
  } as CSSProperties;

  return (
    <div
      className="lobby"
      style={art}
      data-effects-paused={effectsPaused || !pageActive}
    >
      <a className="lobby__skip" href="#lobby-modes-title">
        Skip to game modes
      </a>

      <header className="lobby__header">
        <div className="lobby__wrap lobby__header-inner">
          <Link
            className="lobby__brand"
            to="/"
            aria-label="Wrestling Book home"
          >
            <img src={brandLogo} alt="" />
          </Link>

          <div className="lobby__account">
            <button
              className="lobby__round lobby__effects"
              type="button"
              aria-label={
                effectsPaused
                  ? "Resume background effects"
                  : "Pause background effects"
              }
              aria-pressed={effectsPaused}
              onClick={() => setEffectsPaused((value) => !value)}
            >
              {effectsPaused ? (
                <Play size={16} aria-hidden="true" />
              ) : (
                <Pause size={16} aria-hidden="true" />
              )}
            </button>

            <span className="lobby__avatar" aria-hidden="true">
              {displayName.charAt(0).toUpperCase()}
            </span>

            <span className="lobby__who">
              <b>{displayName}</b>
              <span>Signed in</span>
            </span>

            <button
              className="lobby__signout"
              type="button"
              onClick={handleSignOut}
              disabled={isSigningOut}
              aria-label={isSigningOut ? "Signing out" : "Sign out"}
            >
              {isSigningOut ? (
                <LoaderCircle
                  className="lobby__spinner"
                  size={18}
                  aria-hidden="true"
                />
              ) : (
                <LogOut size={18} aria-hidden="true" />
              )}
              <span>{isSigningOut ? "Signing out…" : "Sign out"}</span>
            </button>
          </div>
        </div>
      </header>

      <main>
        <section className="lobby__stage" aria-labelledby="lobby-title">
          <div className="lobby__stage-bg" aria-hidden="true" />

          <div className="lobby__wrap lobby__stage-copy">
            <p className="lobby__eyebrow">
              <span className="lobby__pulse" aria-hidden="true" />
              Welcome back, {displayName}
            </p>

            <h1 id="lobby-title">
              Big moments. <span>Start with you.</span>
            </h1>

            <p className="lobby__description">
              Your roster. Your rivalries. Your legacy. Choose your mode and
              take your place at ringside.
            </p>
          </div>
        </section>

        <section
          className="lobby__wrap lobby__shelf"
          aria-labelledby="lobby-modes-title"
        >
          {errorMessage && (
            <p className="lobby__error" role="alert">
              {errorMessage}
            </p>
          )}

          <header className="lobby__shelf-head">
            <h2 id="lobby-modes-title" tabIndex={-1}>
              Choose your mode
            </h2>
          </header>

          <div className="lobby__modes">
            <article
              className="mode-card mode-card--mygm"
              aria-labelledby="mygm-mode-title"
            >
              <div className="mode-card__line">
                <span className="mode-card__kick">
                  The general manager's desk
                </span>
                <span className="mode-card__pill mode-card__pill--hot">
                  <Check size={13} aria-hidden="true" />
                  Available
                </span>
              </div>

              <h3 id="mygm-mode-title">My GM</h3>

              <p>
                Build a brand that leaves a legacy. Draft your roster, book the
                card and make every season count.
              </p>

              <ul className="mode-card__features" aria-label="My GM features">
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
                <Link className="mode-card__action cut-s" to="/mygm">
                  Enter My GM <span aria-hidden="true">›</span>
                </Link>
                <Link className="mode-card__secondary cut-s" to="/mygm/new">
                  <Plus size={17} aria-hidden="true" /> Create a career
                </Link>
              </div>
            </article>

            <article
              className="mode-card mode-card--upcoming"
              aria-labelledby="universe-mode-title"
            >
              <div className="mode-card__line">
                <span className="mode-card__kick">Creative sandbox</span>
                <span className="mode-card__pill">Coming soon</span>
              </div>

              <h3 id="universe-mode-title">Universe</h3>

              <p>
                A world built around your imagination. Shape your brands, create
                rivalries and tell stories on your terms.
              </p>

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

              <p className="mode-card__note">
                The next chapter is in the works.
              </p>
            </article>
          </div>

          <footer className="lobby__footer">
            <img src={brandSymbol} alt="" aria-hidden="true" />
            <p>Your stories. All in one book.</p>
          </footer>
        </section>
      </main>
    </div>
  );
}
