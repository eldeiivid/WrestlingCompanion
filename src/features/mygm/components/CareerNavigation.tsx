import { useCallback, useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import {
  ArrowLeft,
  Award,
  CalendarPlus,
  Ellipsis,
  History,
  House,
  Newspaper,
  Settings2,
  Store,
  Swords,
  Trophy,
  UsersRound,
  Wallet,
  X,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

import type { MyGmCareerDetails } from "../types/mygm.types";

import "./CareerNavigation.scss";

interface CareerNavigationProps {
  career: MyGmCareerDetails;
  careerPath: string;
}

interface MoreItem {
  label: string;
  description: string;
  path: string;
  icon: LucideIcon;
}

// "More" sheet groups (STYLE-GUIDE §8.3)
const runTheShow: MoreItem[] = [
  { label: "Market", description: "Sign & release", path: "market", icon: Store },
  { label: "Rivalries", description: "Follow every feud", path: "rivalries", icon: Swords },
  { label: "News", description: "Stories from your career", path: "news", icon: Newspaper },
  { label: "History", description: "Revisit past shows", path: "history", icon: History },
];

const moneyFormatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

const fansFormatter = new Intl.NumberFormat("en-US");

const morePaths = ["market", "rivalries", "news", "history", "budget", "fans", "record-book", "settings"];

function prefersReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export default function CareerNavigation({ career, careerPath }: CareerNavigationProps) {
  const { pathname } = useLocation();
  const [isMoreOpen, setIsMoreOpen] = useState(false);
  const [failedLogoUrl, setFailedLogoUrl] = useState<string | null>(null);

  const dialogRef = useRef<HTMLDialogElement>(null);
  const moreAnimationRef = useRef<Animation | null>(null);
  const isClosingRef = useRef(false);
  const backdropPointerRef = useRef(false);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  const season = Math.floor((career.current_tick - 1) / 50) + 1;
  const week = ((career.current_tick - 1) % 50) + 1;
  const showLogo = career.brand_logo_url !== null && career.brand_logo_url !== failedLogoUrl;

  const pathFor = (path: string) => (path ? `${careerPath}/${path}` : careerPath);
  const isWithin = (path: string) => pathname === pathFor(path) || pathname.startsWith(`${pathFor(path)}/`);
  const activeMorePath = morePaths.find(isWithin);

  const finishMoreClose = useCallback(() => {
    moreAnimationRef.current?.cancel();
    moreAnimationRef.current = null;
    isClosingRef.current = false;

    const dialog = dialogRef.current;
    if (dialog?.open) dialog.close();
    dialog?.classList.remove("is-closing");
    backdropPointerRef.current = false;
  }, []);

  const closeMore = useCallback(() => {
    const dialog = dialogRef.current;
    if (!dialog?.open || isClosingRef.current) return;

    if (prefersReducedMotion()) {
      finishMoreClose();
      return;
    }

    isClosingRef.current = true;
    const computed = window.getComputedStyle(dialog);
    moreAnimationRef.current?.cancel();
    dialog.classList.add("is-closing");

    const animation = dialog.animate(
      [
        { opacity: computed.opacity, transform: computed.transform },
        { opacity: 1, transform: "translateY(100%)" },
      ],
      { duration: 200, easing: "cubic-bezier(0.4, 0, 1, 1)", fill: "both" },
    );

    moreAnimationRef.current = animation;
    void animation.finished.then(
      () => {
        if (moreAnimationRef.current === animation) finishMoreClose();
      },
      () => {
        // Cancellation is expected when resizing or unmounting.
      },
    );
  }, [finishMoreClose]);

  function openMore() {
    const dialog = dialogRef.current;
    if (!dialog || dialog.open) return;

    previousFocusRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    isClosingRef.current = false;
    dialog.classList.remove("is-closing");
    dialog.showModal();
    setIsMoreOpen(true);

    if (prefersReducedMotion()) return;

    const animation = dialog.animate(
      [{ transform: "translateY(100%)" }, { transform: "translateY(0)" }],
      { duration: 280, easing: "cubic-bezier(0.2, 0.8, 0.2, 1)", fill: "both" },
    );

    moreAnimationRef.current = animation;
    void animation.finished.then(
      () => {
        if (moreAnimationRef.current === animation) {
          moreAnimationRef.current = null;
          animation.cancel();
        }
      },
      () => {
        // A close action may interrupt the opening animation.
      },
    );
  }

  function isOutsideDialog(clientX: number, clientY: number) {
    const rect = dialogRef.current?.getBoundingClientRect();
    if (!rect) return false;
    return clientX < rect.left || clientX > rect.right || clientY < rect.top || clientY > rect.bottom;
  }

  useEffect(() => {
    closeMore();
  }, [pathname, closeMore]);

  useEffect(() => {
    if (!isMoreOpen) return;

    const scrollArea = dialogRef.current
      ?.closest(".mygm-layout")
      ?.querySelector<HTMLElement>(".mygm-layout__content");
    const previousBodyOverflow = document.body.style.overflow;
    const previousContentOverflow = scrollArea?.style.overflow;

    document.body.style.overflow = "hidden";
    if (scrollArea) scrollArea.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = previousBodyOverflow;
      if (scrollArea) scrollArea.style.overflow = previousContentOverflow ?? "";

      const previousFocus = previousFocusRef.current;
      if (previousFocus?.isConnected && previousFocus.getClientRects().length > 0) {
        previousFocus.focus({ preventScroll: true });
      }
    };
  }, [isMoreOpen]);

  // The sheet is phone-only: the desktop top bar already shows every section.
  useEffect(() => {
    const desktopQuery = window.matchMedia("(min-width: 1200px)");
    function handleBreakpointChange() {
      if (desktopQuery.matches) finishMoreClose();
    }
    desktopQuery.addEventListener("change", handleBreakpointChange);
    return () => desktopQuery.removeEventListener("change", handleBreakpointChange);
  }, [finishMoreClose]);

  useEffect(() => {
    const dialog = dialogRef.current;
    return () => {
      moreAnimationRef.current?.cancel();
      dialog?.close();
    };
  }, []);

  function renderTab(label: string, path: string, Icon: LucideIcon) {
    return (
      <NavLink to={pathFor(path)} end={path === ""} className="career-tabbar__item">
        <Icon size={22} aria-hidden="true" />
        {label}
      </NavLink>
    );
  }

  function renderTile(item: MoreItem) {
    const Icon = item.icon;
    return (
      <NavLink key={item.path} to={pathFor(item.path)} onClick={closeMore} className="career-more__tile">
        <Icon size={24} aria-hidden="true" />
        <b>{item.label}</b>
        <small>{item.description}</small>
      </NavLink>
    );
  }

  return (
    <>
      <nav className="career-tabbar" aria-label="Career sections">
        {renderTab("Home", "", House)}
        {renderTab("Roster", "roster", UsersRound)}

        <NavLink to={pathFor("booking")} className="career-tabbar__item career-tabbar__book">
          <span className="career-tabbar__fab">
            <CalendarPlus size={24} aria-hidden="true" />
          </span>
          Book
        </NavLink>

        {renderTab("Titles", "titles", Award)}

        <button
          className={`career-tabbar__item ${activeMorePath ? "active" : ""}`}
          type="button"
          onClick={openMore}
          aria-haspopup="dialog"
          aria-expanded={isMoreOpen}
          aria-controls="career-more-menu"
          aria-label={activeMorePath ? "More, current section is in this menu" : undefined}
        >
          <Ellipsis size={22} aria-hidden="true" />
          More
        </button>
      </nav>

      <dialog
        ref={dialogRef}
        id="career-more-menu"
        className="career-more"
        aria-labelledby="career-more-title"
        onKeyDown={(event) => {
          if (event.key !== "Tab") return;
          const controls = [
            ...event.currentTarget.querySelectorAll<HTMLElement>("button:not(:disabled), a[href]"),
          ].filter((element) => element.getClientRects().length > 0);
          const first = controls[0];
          const last = controls[controls.length - 1];
          if (event.shiftKey && document.activeElement === first) {
            event.preventDefault();
            last?.focus();
          } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault();
            first?.focus();
          }
        }}
        onClose={() => setIsMoreOpen(dialogRef.current?.open ?? false)}
        onCancel={(event) => {
          event.preventDefault();
          closeMore();
        }}
        onPointerDown={(event) => {
          backdropPointerRef.current =
            event.target === event.currentTarget && isOutsideDialog(event.clientX, event.clientY);
        }}
        onPointerCancel={() => {
          backdropPointerRef.current = false;
        }}
        onClick={(event) => {
          const shouldClose =
            backdropPointerRef.current &&
            event.target === event.currentTarget &&
            isOutsideDialog(event.clientX, event.clientY);
          backdropPointerRef.current = false;
          if (shouldClose) closeMore();
        }}
      >
        <span className="career-more__grab" aria-hidden="true" />
        <button className="career-more__close" type="button" onClick={closeMore} aria-label="Close menu" autoFocus>
          <X size={20} aria-hidden="true" />
        </button>

        <div className="career-more__scroll">
          <header className="career-more__head">
            {showLogo && career.brand_logo_url && (
              <img src={career.brand_logo_url} alt="" onError={() => setFailedLogoUrl(career.brand_logo_url)} />
            )}
            <div>
              <b id="career-more-title">{career.name}</b>
              <span>
                Season {season} · Week {week} · {career.manager_name}
              </span>
            </div>
            <Link className="career-more__switch" to="/mygm" onClick={closeMore}>
              Switch ›
            </Link>
          </header>

          <section className="career-more__group" aria-labelledby="career-more-run">
            <span id="career-more-run">Run the show</span>
            <div className="career-more__tiles">{runTheShow.map(renderTile)}</div>
          </section>

          <section className="career-more__group" aria-labelledby="career-more-resources">
            <span id="career-more-resources">Resources</span>
            <div className="career-more__tiles">
              {career.finances_enabled && (
                <NavLink to={pathFor("budget")} onClick={closeMore} className="career-more__tile career-more__tile--tex">
                  <Wallet size={24} aria-hidden="true" />
                  <b>Budget</b>
                  <small className="career-more__value">{moneyFormatter.format(BigInt(career.budget_total))}</small>
                </NavLink>
              )}
              {career.fans_enabled && (
                <NavLink to={pathFor("fans")} onClick={closeMore} className="career-more__tile career-more__tile--tex">
                  <UsersRound size={24} aria-hidden="true" />
                  <b>Fans</b>
                  <small className="career-more__value">{fansFormatter.format(BigInt(career.fans_total))}</small>
                </NavLink>
              )}
              <NavLink
                to={pathFor("record-book")}
                onClick={closeMore}
                className="career-more__tile career-more__tile--wide career-more__tile--mask"
              >
                <Trophy size={24} aria-hidden="true" />
                <b>Record Book</b>
                <small>Milestones that define your career</small>
              </NavLink>
            </div>
          </section>

          <footer className="career-more__foot">
            <NavLink to={pathFor("settings")} onClick={closeMore}>
              <Settings2 size={18} aria-hidden="true" />
              Settings
            </NavLink>
            <Link to="/mygm" onClick={closeMore}>
              <ArrowLeft size={18} aria-hidden="true" />
              Careers
            </Link>
          </footer>
        </div>
      </dialog>
    </>
  );
}
