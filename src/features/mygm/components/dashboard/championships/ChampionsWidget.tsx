import { useEffect, useId, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Briefcase, ChevronLeft, ChevronRight, Trophy } from "lucide-react";

import { useMyGmCareerPath } from "../../../hooks/useMyGmCareerPath";
import { myGmTitlePath } from "../../../routes/mygmPaths";
import type { DashboardChampionship } from "../../../types/dashboard.types";
import CareerSetupArtwork from "../../career-setup/CareerSetupArtwork";

import "./ChampionsWidget.scss";

interface ChampionsWidgetProps {
  careerId: string;
  currentTick: number;
  championships: DashboardChampionship[];
}

const categoryLabels: Record<DashboardChampionship["category"], string> = {
  world: "World",
  midcard: "Midcard",
  tag_team: "Tag team",
  mitb: "Money in the Bank",
  other: "Championship",
};

// Dashboard · Championships (STYLE-GUIDE §7 · c-dashboard.html): one portrait card per title, in a row.
export default function ChampionsWidget({
  careerId,
  currentTick,
  championships,
}: ChampionsWidgetProps) {
  const careerPath = useMyGmCareerPath();
  const headingId = useId();
  const listId = useId();
  const listRef = useRef<HTMLUListElement>(null);
  const [scroll, setScroll] = useState({ canPrevious: false, canNext: false });
  const listKey = championships.map((title) => title.id).join("|");

  const held = championships.filter(
    (title) => title.reign_id && title.holders.length > 0,
  ).length;
  const open = championships.length - held;

  useEffect(() => {
    const list = listRef.current;
    if (!list) return;

    function update() {
      if (!list) return;
      const maximum = list.scrollWidth - list.clientWidth;
      const canPrevious = list.scrollLeft > 2;
      const canNext = list.scrollLeft < maximum - 2;
      setScroll((previous) =>
        previous.canPrevious === canPrevious && previous.canNext === canNext
          ? previous
          : { canPrevious, canNext },
      );
    }

    list.scrollTo({ left: 0, behavior: "instant" });
    update();
    list.addEventListener("scroll", update, { passive: true });
    const observer = new ResizeObserver(update);
    observer.observe(list);
    return () => {
      observer.disconnect();
      list.removeEventListener("scroll", update);
    };
  }, [careerId, listKey]);

  function scrollTitles(direction: -1 | 1) {
    const list = listRef.current;
    if (!list) return;
    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    list.scrollBy({
      left: direction * list.clientWidth * 0.85,
      behavior: reduceMotion ? "instant" : "smooth",
    });
  }

  return (
    <section className="champions-widget" aria-labelledby={headingId}>
      <header className="champions-widget__head">
        <h2 id={headingId}>Championships</h2>
        {championships.length > 0 && (
          <span>
            {held} held{open > 0 ? ` · ${open} open` : ""}
          </span>
        )}
        {(scroll.canPrevious || scroll.canNext) && (
          <span className="champions-widget__controls">
            <button
              type="button"
              aria-label="Previous championships"
              aria-controls={listId}
              disabled={!scroll.canPrevious}
              onClick={() => scrollTitles(-1)}
            >
              <ChevronLeft size={18} aria-hidden="true" />
            </button>
            <button
              type="button"
              aria-label="Next championships"
              aria-controls={listId}
              disabled={!scroll.canNext}
              onClick={() => scrollTitles(1)}
            >
              <ChevronRight size={18} aria-hidden="true" />
            </button>
          </span>
        )}
        <Link className="champions-widget__more" to={`${careerPath}/titles`}>
          All titles ›
        </Link>
      </header>

      {championships.length === 0 ? (
        <div className="champions-widget__empty">
          <Trophy size={28} aria-hidden="true" />
          <div>
            <h3>No championships selected.</h3>
            <p>This career has no titles to display.</p>
          </div>
        </div>
      ) : (
        <ul
          ref={listRef}
          id={listId}
          className="champions-widget__row"
          aria-label="Championships and briefcases"
        >
          {championships.map((title) => {
            const isBriefcase = title.category === "mitb";
            const holders = title.reign_id ? title.holders : [];
            const isOpen = holders.length === 0;
            const weeks =
              title.won_tick === null
                ? 0
                : Math.max(0, currentTick - title.won_tick);
            const to = title.slug
              ? myGmTitlePath(careerPath, title.slug)
              : `${careerPath}/titles`;

            return (
              <li
                key={title.id}
                className={holders.length > 1 ? "is-wide" : undefined}
              >
                <Link
                  className={`champions-widget__card${isOpen ? " is-open" : ""}`}
                  to={to}
                >
                  {!isOpen && (
                    <span
                      className="champions-widget__photos"
                      aria-hidden="true"
                    >
                      {holders.slice(0, 2).map((holder) => (
                        <span key={holder.id} className="champions-widget__ph">
                          <CareerSetupArtwork
                            src={holder.image_url}
                            fallback={null}
                          />
                        </span>
                      ))}
                    </span>
                  )}

                  <span className="champions-widget__belt" aria-hidden="true">
                    <CareerSetupArtwork
                      src={title.image_url}
                      fallback={
                        isBriefcase ? (
                          <Briefcase size={40} />
                        ) : (
                          <Trophy size={40} />
                        )
                      }
                    />
                  </span>
                  <span className="champions-widget__kick">
                    {categoryLabels[title.category]}
                  </span>
                  <h3>
                    {isOpen
                      ? isBriefcase
                        ? "Unclaimed"
                        : "Vacant"
                      : holders.map((holder) => holder.name).join(" & ")}
                  </h3>
                  <span className="champions-widget__meta">{title.name}</span>

                  {!isOpen && !isBriefcase && title.won_tick !== null && (
                    <span className="champions-widget__stats">
                      <span>
                        <b>{weeks}</b> {weeks === 1 ? "week" : "weeks"}
                      </span>
                      <span>
                        <b>{title.defenses}</b>{" "}
                        {title.defenses === 1 ? "defense" : "defenses"}
                      </span>
                    </span>
                  )}
                  {isOpen && !isBriefcase && (
                    <span className="champions-widget__pill">
                      Book a title match
                    </span>
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
