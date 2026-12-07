import { useCallback, useEffect, useId, useRef, useState } from "react";
import type { CSSProperties, ReactNode } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router-dom";
import { ArrowRight, LoaderCircle, RotateCcw, Swords, Trophy, UserRound, X } from "lucide-react";

import { useMyGmCareer } from "../../hooks/useMyGmCareer";
import { useMyGmDashboard } from "../../hooks/useMyGmDashboard";
import { useFeaturedRivalries } from "../../hooks/rivalries/useFeaturedRivalries";
import { myGmCareerPath } from "../../routes/mygmPaths";
import type { MyGmCareerSummary } from "../../types/mygm.types";
import type { FeaturedRivalry } from "../../types/rivalries/rivalries.types";
import arenaBackground from "../../../../assets/backgrounds/news-arena.png";

import "./CareerOverviewModal.scss";

interface CareerOverviewModalProps {
  career: MyGmCareerSummary;
  onClose: () => void;
}

function OverviewImage({ src, className, title = false, name, fallbackText }: { src: string | null; className: string; title?: boolean; name?: string; fallbackText?: string }) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  return <span className={className} aria-hidden="true">
    {src && src !== failedUrl
      ? <img src={src} alt="" loading="lazy" onError={() => setFailedUrl(src)} />
      : title ? <Trophy size={28} /> : fallbackText || name ? <span className="career-overview__initials">{fallbackText ?? name?.trim().split(/\s+/).slice(0, 2).map(part => part[0]).join("").toUpperCase()}</span> : <UserRound size={28} />}
  </span>;
}

function SectionContent({ loading, error, retry, children }: { loading: boolean; error: boolean; retry: () => void; children: ReactNode }) {
  if (loading) return <p className="career-overview__state" role="status"><LoaderCircle className="career-overview__spinner" size={20} aria-hidden="true" /> Loading…</p>;
  if (error) return <div className="career-overview__state"><p role="alert">This section could not be loaded.</p><button type="button" onClick={retry}><RotateCcw size={18} aria-hidden="true" /> Try again</button></div>;
  return children;
}

function rivalryName(rivalry: FeaturedRivalry) {
  return rivalry.name?.trim() || ([1, 2] as const).map(side => rivalry.members.filter(member => member.side === side).map(member => member.name).join(" & ")).join(" vs ");
}

function formatAmount(value: string, currency = false) {
  if (!/^-?\d+$/.test(value)) return "Unavailable";
  return new Intl.NumberFormat("en-US", currency ? { style: "currency", currency: "USD", maximumFractionDigits: 0 } : {}).format(BigInt(value));
}

export default function CareerOverviewModal({ career, onClose }: CareerOverviewModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const closeRef = useRef(onClose);
  const animationRef = useRef<Animation | null>(null);
  const closingRef = useRef(false);
  const pointerOutsideRef = useRef(false);
  const titleId = useId();
  const { career: details, isLoading: loadingDetails, errorMessage: detailsError, refreshCareer } = useMyGmCareer(career.id);
  const champions = useMyGmDashboard(career.id);
  const rivalries = useFeaturedRivalries(career.id);
  const tick = details?.current_tick ?? career.current_tick;
  const season = Math.floor((tick - 1) / 50) + 1;
  const week = ((tick - 1) % 50) + 1;
  const [failedBackground, setFailedBackground] = useState<string | null>(null);
  const backgroundUrl = career.brand_background_url && career.brand_background_url !== failedBackground ? career.brand_background_url : arenaBackground;
  const accent = career.brand_primary_color && /^#[0-9a-f]{6}$/i.test(career.brand_primary_color) ? career.brand_primary_color : "#c99a4e";

  useEffect(() => { closeRef.current = onClose; }, [onClose]);

  const requestClose = useCallback(() => {
    const dialog = dialogRef.current;
    if (!dialog?.open || closingRef.current) return;
    closingRef.current = true;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || typeof dialog.animate !== "function") {
      closeRef.current();
      return;
    }
    const animation = dialog.animate([
      { opacity: 1, transform: "translateY(0)" },
      { opacity: 0, transform: window.matchMedia("(min-width: 768px)").matches ? "translateY(16px)" : "translateY(48px)" },
    ], { duration: 180, easing: "ease-in", fill: "both" });
    animationRef.current = animation;
    void animation.finished.then(() => { if (animationRef.current === animation) closeRef.current(); }, () => {});
  }, []);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const previousFocus = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    const previousPadding = document.body.style.paddingRight;
    const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;
    document.body.style.overflow = "hidden";
    if (scrollbarWidth > 0) document.body.style.paddingRight = `${parseFloat(getComputedStyle(document.body).paddingRight) + scrollbarWidth}px`;
    dialog.showModal();
    return () => {
      animationRef.current?.cancel();
      animationRef.current = null;
      if (dialog.open) dialog.close();
      document.body.style.overflow = previousOverflow;
      document.body.style.paddingRight = previousPadding;
      if (previousFocus instanceof HTMLElement && previousFocus.isConnected) previousFocus.focus({ preventScroll: true });
    };
  }, []);

  function isOutside(clientX: number, clientY: number) {
    const bounds = dialogRef.current?.getBoundingClientRect();
    return !!bounds && (clientX < bounds.left || clientX > bounds.right || clientY < bounds.top || clientY > bounds.bottom);
  }

  return createPortal(<dialog ref={dialogRef} className="career-overview" style={{ "--overview-accent": accent } as CSSProperties} aria-labelledby={titleId}
    onKeyDown={event => {
      if (event.key !== "Tab") return;
      const controls = [...event.currentTarget.querySelectorAll<HTMLElement>('button:not(:disabled), a[href]')].filter(element => element.getClientRects().length > 0);
      const first = controls[0];
      const last = controls[controls.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
    }}
    onCancel={event => { event.preventDefault(); requestClose(); }}
    onPointerDown={event => { pointerOutsideRef.current = isOutside(event.clientX, event.clientY); }}
    onClick={event => { if (pointerOutsideRef.current && isOutside(event.clientX, event.clientY)) requestClose(); pointerOutsideRef.current = false; }}>
    <header className="career-overview__header">
      <div><p>Career overview</p><h2 id={titleId}>{career.name}</h2></div>
      <button className="career-overview__close" type="button" aria-label="Close career overview" onClick={requestClose} autoFocus><X size={24} aria-hidden="true" /></button>
    </header>
    <div className="career-overview__content">
      <section className="career-overview__summary" aria-label={`Career details for ${details?.brand_name ?? career.brand_name ?? "MyGM"}`}>
        <img className="career-overview__hero-background" src={backgroundUrl} alt="" aria-hidden="true" onError={() => setFailedBackground(backgroundUrl)} />
        <div className="career-overview__hero-copy"><OverviewImage src={career.brand_logo_url} className="career-overview__brand-logo" fallbackText={details?.brand_name ?? career.brand_name ?? "MyGM"} /><p>General Manager</p><h3>{details?.manager_name || career.manager_name || "Not assigned"}</h3></div>
        <OverviewImage src={career.manager_image_url} className="career-overview__manager-image" name={career.manager_name ?? undefined} />
      </section>
      <div className="career-overview__progress"><strong>Season {season} <span>· Week {week}</span></strong><span>{week - 1} / 50 weeks completed</span><progress value={week - 1} max={50} aria-label="Season progress" /></div>

      <SectionContent loading={loadingDetails} error={!!detailsError || !details} retry={refreshCareer}>
        {details && (details.finances_enabled || details.fans_enabled) && <dl className="career-overview__resources">
          {details.finances_enabled && <div><dt>Budget</dt><dd>{formatAmount(details.budget_total, true)}</dd></div>}
          {details.fans_enabled && <div><dt>Fans</dt><dd>{formatAmount(details.fans_total)}</dd></div>}
        </dl>}
      </SectionContent>

      <section className="career-overview__section" aria-labelledby={`${titleId}-champions`} aria-busy={champions.isLoading}>
        <h3 id={`${titleId}-champions`}><Trophy size={22} aria-hidden="true" /> Championships</h3>
        <SectionContent loading={champions.isLoading} error={!!champions.errorMessage} retry={champions.retry}>
          {!champions.data?.championships.length ? <p className="career-overview__empty">No championships assigned yet.</p> : <ul className="career-overview__champions">
            {champions.data.championships.map(title => <li key={title.id}>
              <div className="career-overview__title-stage"><OverviewImage src={title.image_url} className="career-overview__belt" title />
                {!!title.holders.length && <div className="career-overview__holders">{title.holders.map(holder => <OverviewImage key={holder.id} src={holder.image_url} name={holder.name} className="career-overview__holder" />)}</div>}
              </div>
              <div className="career-overview__title-copy"><h4>{title.name}</h4><p>{title.holders.length ? title.holders.map(holder => holder.name).join(" & ") : "Vacant"}</p></div>
            </li>)}
          </ul>}
        </SectionContent>
      </section>

      <section className="career-overview__section" aria-labelledby={`${titleId}-rivalries`} aria-busy={rivalries.isLoading}>
        <div className="career-overview__section-heading"><h3 id={`${titleId}-rivalries`}><Swords size={22} aria-hidden="true" /> Featured rivalries</h3>{rivalries.data && <span>{rivalries.data.total_active} active</span>}</div>
        <SectionContent loading={rivalries.isLoading} error={!!rivalries.errorMessage} retry={rivalries.retry}>
          {!rivalries.data?.items.length ? <p className="career-overview__empty">No active rivalries yet.</p> : <ul className="career-overview__rivalries">
            {rivalries.data.items.map(rivalry => <li key={rivalry.id}>
              <div className="career-overview__sides" aria-hidden="true">{([1, 2] as const).map(side => <div key={side}>{rivalry.members.filter(member => member.side === side).map(member => <OverviewImage key={member.wrestler_id} src={member.image_url} name={member.name} className="career-overview__rival" />)}</div>)}<b>VS</b></div>
              <div className="career-overview__rivalry-copy">
              <h4>{rivalryName(rivalry)}</h4>
              {rivalry.name?.trim() && <p>{([1, 2] as const).map(side => rivalry.members.filter(member => member.side === side).map(member => member.name).join(" & ")).join(" vs ")}</p>}
              <div className="career-overview__level"><span>Level {rivalry.level} / 4</span><span>{rivalry.weeks_active} {rivalry.weeks_active === 1 ? "week" : "weeks"} active</span><div aria-hidden="true">{[1, 2, 3, 4].map(level => <i key={level} data-active={level <= rivalry.level} />)}</div></div>
              </div>
            </li>)}
          </ul>}
        </SectionContent>
      </section>
    </div>
    <footer className="career-overview__footer"><button type="button" onClick={requestClose}>Back to library</button><Link to={myGmCareerPath(career.slug)}>Continue career <ArrowRight size={20} aria-hidden="true" /></Link></footer>
  </dialog>, document.body);
}
