import { useCallback, useEffect, useId, useRef, useState } from "react";
import type { CSSProperties, ReactNode } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router-dom";
import { LoaderCircle, RotateCcw, Swords, Trophy, UserRound, X } from "lucide-react";

import { useMyGmCareer } from "../../hooks/useMyGmCareer";
import { useMyGmDashboard } from "../../hooks/useMyGmDashboard";
import { useFeaturedRivalries } from "../../hooks/rivalries/useFeaturedRivalries";
import { myGmCareerPath } from "../../routes/mygmPaths";
import { readableInk, seasonWeek, validBrandColor } from "../../rules/brandColor";
import type { MyGmCareerSummary } from "../../types/mygm.types";
import type { FeaturedRivalry } from "../../types/rivalries/rivalries.types";

import "./CareerOverviewModal.scss";

interface CareerOverviewModalProps {
  career: MyGmCareerSummary;
  onClose: () => void;
}

function initials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}

// Images are inserted into an open dialog: no decoding="async" (STYLE-GUIDE §11)
function OverviewImage({
  src,
  className,
  title = false,
  name,
}: {
  src: string | null;
  className: string;
  title?: boolean;
  name?: string;
}) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);

  return (
    <span className={className} aria-hidden="true">
      {src && src !== failedUrl ? (
        <img src={src} alt="" onError={() => setFailedUrl(src)} />
      ) : title ? (
        <Trophy size={28} />
      ) : name ? (
        <span className="career-overview__initials">{initials(name)}</span>
      ) : (
        <UserRound size={28} />
      )}
    </span>
  );
}

function SectionContent({
  loading,
  error,
  retry,
  children,
}: {
  loading: boolean;
  error: boolean;
  retry: () => void;
  children: ReactNode;
}) {
  if (loading)
    return (
      <p className="career-overview__state" role="status">
        <LoaderCircle className="career-overview__spinner" size={20} aria-hidden="true" /> Loading…
      </p>
    );

  if (error)
    return (
      <div className="career-overview__state">
        <p role="alert">This section could not be loaded.</p>
        <button type="button" onClick={retry}>
          <RotateCcw size={16} aria-hidden="true" /> Try again
        </button>
      </div>
    );

  return children;
}

function sideNames(rivalry: FeaturedRivalry, side: 1 | 2) {
  return rivalry.members
    .filter((member) => member.side === side)
    .map((member) => member.name)
    .join(" & ");
}

function rivalryName(rivalry: FeaturedRivalry) {
  return rivalry.name?.trim() || `${sideNames(rivalry, 1)} vs ${sideNames(rivalry, 2)}`;
}

function formatAmount(value: string, currency = false) {
  if (!/^-?\d+$/.test(value)) return "Unavailable";
  return new Intl.NumberFormat(
    "en-US",
    currency ? { style: "currency", currency: "USD", maximumFractionDigits: 0 } : {},
  ).format(BigInt(value));
}

// Career preview from the library (STYLE-GUIDE §9): centred dialog on desktop, bottom sheet on
// phones. It previews one career, so it wears that career's show colour instead of the gold.
export default function CareerOverviewModal({ career, onClose }: CareerOverviewModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const closeRef = useRef(onClose);
  const animationRef = useRef<Animation | null>(null);
  const closingRef = useRef(false);
  const pointerOutsideRef = useRef(false);
  const titleId = useId();

  const {
    career: details,
    isLoading: loadingDetails,
    errorMessage: detailsError,
    refreshCareer,
  } = useMyGmCareer(career.id);
  const champions = useMyGmDashboard(career.id);
  const rivalries = useFeaturedRivalries(career.id);

  const { season, week } = seasonWeek(details?.current_tick ?? career.current_tick);
  const accent = validBrandColor(career.brand_primary_color);
  const brandName = details?.brand_name ?? career.brand_name ?? "My GM";
  const managerName = details?.manager_name || career.manager_name;

  const [failedBackground, setFailedBackground] = useState<string | null>(null);
  const [failedLogo, setFailedLogo] = useState<string | null>(null);
  const backgroundUrl =
    career.brand_background_url !== failedBackground ? career.brand_background_url : null;
  const logoUrl = career.brand_logo_url !== failedLogo ? career.brand_logo_url : null;

  const theme = {
    "--accent": accent,
    "--accent-on": readableInk(accent),
    "--accent-text": `color-mix(in srgb, ${accent} 65%, #fff)`,
    "--accent-fill": accent,
    "--season-progress": `${((week - 1) / 50) * 100}%`,
  } as CSSProperties;

  useEffect(() => {
    closeRef.current = onClose;
  }, [onClose]);

  const requestClose = useCallback(() => {
    const dialog = dialogRef.current;
    if (!dialog?.open || closingRef.current) return;
    closingRef.current = true;

    if (
      window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
      typeof dialog.animate !== "function"
    ) {
      closeRef.current();
      return;
    }

    const desktop = window.matchMedia("(min-width: 768px)").matches;
    const animation = dialog.animate(
      [
        { opacity: 1, transform: "translateY(0)" },
        { opacity: desktop ? 0 : 1, transform: desktop ? "translateY(16px)" : "translateY(100%)" },
      ],
      { duration: 180, easing: "ease-in", fill: "both" },
    );
    animationRef.current = animation;
    void animation.finished.then(
      () => {
        if (animationRef.current === animation) closeRef.current();
      },
      () => {},
    );
  }, []);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const previousFocus = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    const previousPadding = document.body.style.paddingRight;
    const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;

    document.body.style.overflow = "hidden";
    if (scrollbarWidth > 0) {
      document.body.style.paddingRight = `${parseFloat(getComputedStyle(document.body).paddingRight) + scrollbarWidth}px`;
    }
    dialog.showModal();

    return () => {
      animationRef.current?.cancel();
      animationRef.current = null;
      if (dialog.open) dialog.close();
      document.body.style.overflow = previousOverflow;
      document.body.style.paddingRight = previousPadding;
      if (previousFocus instanceof HTMLElement && previousFocus.isConnected) {
        previousFocus.focus({ preventScroll: true });
      }
    };
  }, []);

  function isOutside(clientX: number, clientY: number) {
    const bounds = dialogRef.current?.getBoundingClientRect();
    return (
      !!bounds &&
      (clientX < bounds.left || clientX > bounds.right || clientY < bounds.top || clientY > bounds.bottom)
    );
  }

  return createPortal(
    <dialog
      ref={dialogRef}
      className="career-overview"
      style={theme}
      aria-labelledby={titleId}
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
      onCancel={(event) => {
        event.preventDefault();
        requestClose();
      }}
      onPointerDown={(event) => {
        pointerOutsideRef.current = isOutside(event.clientX, event.clientY);
      }}
      onClick={(event) => {
        if (pointerOutsideRef.current && isOutside(event.clientX, event.clientY)) requestClose();
        pointerOutsideRef.current = false;
      }}
    >
      <span className="career-overview__grab" aria-hidden="true" />

      <button
        className="career-overview__close"
        type="button"
        aria-label="Close career preview"
        onClick={requestClose}
        autoFocus
      >
        <X size={20} aria-hidden="true" />
      </button>

      <div className="career-overview__content">
        {/* Entity header: same language as the career card (§9) */}
        <header className="career-overview__hero">
          <div className="career-overview__art" aria-hidden="true">
            {backgroundUrl && (
              <img src={backgroundUrl} alt="" onError={() => setFailedBackground(backgroundUrl)} />
            )}
          </div>

          <OverviewImage
            src={career.manager_image_url}
            className="career-overview__manager"
            name={managerName ?? undefined}
          />

          {logoUrl ? (
            <img
              className="career-overview__logo"
              src={logoUrl}
              alt={brandName}
              onError={() => setFailedLogo(logoUrl)}
            />
          ) : (
            <span className="career-overview__logo-text">{brandName}</span>
          )}

          <div className="career-overview__pills">
            <span className="career-overview__pill career-overview__pill--hot">Career preview</span>
            <span className="career-overview__pill">
              Season {season} · Week {week}
            </span>
          </div>

          <h2 id={titleId}>{career.name}</h2>
          <p className="career-overview__gm">GM {managerName || "not assigned"}</p>

          <div className="career-overview__season">
            <span>
              {week - 1} / 50 weeks completed
            </span>
            <i aria-hidden="true" />
          </div>
        </header>

        <div className="career-overview__body">
          <SectionContent loading={loadingDetails} error={!!detailsError || !details} retry={refreshCareer}>
            {details && (details.finances_enabled || details.fans_enabled) && (
              <dl className="career-overview__stats">
                {details.finances_enabled && (
                  <div>
                    <dt>Budget</dt>
                    <dd>{formatAmount(details.budget_total, true)}</dd>
                  </div>
                )}
                {details.fans_enabled && (
                  <div>
                    <dt>Fans</dt>
                    <dd>{formatAmount(details.fans_total)}</dd>
                  </div>
                )}
              </dl>
            )}
          </SectionContent>

          <section
            className="career-overview__section"
            aria-labelledby={`${titleId}-champions`}
            aria-busy={champions.isLoading}
          >
            <div className="career-overview__section-head">
              <h3 id={`${titleId}-champions`}>
                <Trophy size={20} aria-hidden="true" /> Championships
              </h3>
            </div>

            <SectionContent
              loading={champions.isLoading}
              error={!!champions.errorMessage}
              retry={champions.retry}
            >
              {!champions.data?.championships.length ? (
                <p className="career-overview__empty">No championships assigned yet.</p>
              ) : (
                <ul className="career-overview__champions">
                  {champions.data.championships.map((title) => (
                    <li key={title.id} data-vacant={!title.holders.length}>
                      <div className="career-overview__champ-art">
                        {!!title.holders.length && (
                          <div className="career-overview__holders">
                            {title.holders.map((holder) => (
                              <OverviewImage
                                key={holder.id}
                                src={holder.image_url}
                                name={holder.name}
                                className="career-overview__holder"
                              />
                            ))}
                          </div>
                        )}
                        <OverviewImage src={title.image_url} className="career-overview__belt" title />
                      </div>
                      <div className="career-overview__champ-copy">
                        <span>{title.name}</span>
                        <h4>
                          {title.holders.length
                            ? title.holders.map((holder) => holder.name).join(" & ")
                            : "Vacant"}
                        </h4>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </SectionContent>
          </section>

          <section
            className="career-overview__section"
            aria-labelledby={`${titleId}-rivalries`}
            aria-busy={rivalries.isLoading}
          >
            <div className="career-overview__section-head">
              <h3 id={`${titleId}-rivalries`}>
                <Swords size={20} aria-hidden="true" /> Featured rivalries
              </h3>
              {rivalries.data && <span>{rivalries.data.total_active} active</span>}
            </div>

            <SectionContent
              loading={rivalries.isLoading}
              error={!!rivalries.errorMessage}
              retry={rivalries.retry}
            >
              {!rivalries.data?.items.length ? (
                <p className="career-overview__empty">No active rivalries yet.</p>
              ) : (
                <ul className="career-overview__rivalries">
                  {rivalries.data.items.map((rivalry) => (
                    <li key={rivalry.id}>
                      <div className="career-overview__sides" aria-hidden="true">
                        {([1, 2] as const).map((side) => (
                          <div key={side}>
                            {rivalry.members
                              .filter((member) => member.side === side)
                              .map((member) => (
                                <OverviewImage
                                  key={member.wrestler_id}
                                  src={member.image_url}
                                  name={member.name}
                                  className="career-overview__rival"
                                />
                              ))}
                          </div>
                        ))}
                        <b>VS</b>
                      </div>

                      <div className="career-overview__rivalry-copy">
                        <h4>{rivalryName(rivalry)}</h4>
                        {rivalry.name?.trim() && (
                          <p>
                            {sideNames(rivalry, 1)} vs {sideNames(rivalry, 2)}
                          </p>
                        )}
                        <div className="career-overview__level">
                          <span>
                            Level {rivalry.level} / 4 · {rivalry.weeks_active}{" "}
                            {rivalry.weeks_active === 1 ? "week" : "weeks"} active
                          </span>
                          <div aria-hidden="true" data-max={rivalry.level >= 4}>
                            {[1, 2, 3, 4].map((level) => (
                              <i key={level} data-active={level <= rivalry.level} />
                            ))}
                          </div>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </SectionContent>
          </section>
        </div>
      </div>

      <footer className="career-overview__footer">
        <button className="career-overview__back" type="button" onClick={requestClose}>
          Back to library
        </button>
        <Link className="career-overview__continue cut-s" to={myGmCareerPath(career.slug)}>
          Continue career <span aria-hidden="true">›</span>
        </Link>
      </footer>
    </dialog>,
    document.body,
  );
}
