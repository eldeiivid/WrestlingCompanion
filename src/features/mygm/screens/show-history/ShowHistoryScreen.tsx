import { useId } from "react";
import { Link, useOutletContext } from "react-router-dom";
import { ChevronLeft, ChevronRight, History, RotateCw } from "lucide-react";

import ShowHistoryCard from "../../components/show-history/ShowHistoryCard";
import { useShowHistory } from "../../hooks/show-history/useShowHistory";
import { useMyGmCareerPath } from "../../hooks/useMyGmCareerPath";
import { seasonWeek } from "../../rules/brandColor";
import type { MyGmOutletContext } from "../../types/mygm.types";
import type { ShowHistoryItem } from "../../types/show-history/showHistory.types";

import "./ShowHistoryScreen.scss";

// A PLE every five weeks (tick mod 5 = 0), the go-home show the week before it
const CYCLE = 5;

interface Cycle {
  key: number;
  firstTick: number;
  shows: ShowHistoryItem[];
}

function plural(count: number, word: string, many = `${word}s`) {
  return `${count} ${count === 1 ? word : many}`;
}

// The API sorts by tick (newest first), so the shows of a cycle are already together
function groupByCycle(shows: ShowHistoryItem[]): Cycle[] {
  const cycles: Cycle[] = [];
  for (const show of shows) {
    const key = Math.floor((show.tick - 1) / CYCLE);
    const last = cycles.at(-1);
    if (last?.key === key) {
      last.shows.push(show);
    } else {
      cycles.push({ key, firstTick: key * CYCLE + 1, shows: [show] });
    }
  }
  return cycles;
}

// Show history (c-history.html): the latest show recap, then the archive one PLE cycle at a time
export default function ShowHistoryScreen() {
  const careerPath = useMyGmCareerPath();
  const { career } = useOutletContext<MyGmOutletContext>();
  const headingId = useId();

  const { data, page, isLoading, errorMessage, goToPage, retry } =
    useShowHistory(career.id);

  const shows = data?.shows ?? [];
  const lead = page === 1 ? (shows[0] ?? null) : null;
  const cycles = groupByCycle(lead ? shows.slice(1) : shows);
  const next = seasonWeek(career.current_tick);
  const nextIsPle = career.current_tick % CYCLE === 0;
  const bookingPath = `${careerPath}/booking`;
  const showPath = (show: ShowHistoryItem) =>
    `${careerPath}/history/${show.id}`;

  function changePage(target: number) {
    goToPage(target);
    document.getElementById(headingId)?.scrollIntoView({
      block: "start",
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "instant"
        : "smooth",
    });
  }

  return (
    <section className="show-history" aria-labelledby={headingId}>
      <header className="show-history__head">
        <h1 id={headingId}>Show history</h1>
        <span className="show-history__sub">
          {data && !isLoading ? (
            data.total_count > 0 ? (
              <>
                <b>{plural(data.total_count, "show")}</b> · next up Season{" "}
                {next.season} · Week {next.week}
                {nextIsPle && " (PLE)"}
              </>
            ) : (
              "Every show you close, kept here"
            )
          ) : (
            " "
          )}
        </span>
        <button
          className="show-history__icon"
          type="button"
          disabled={isLoading}
          aria-label="Refresh show history"
          title="Refresh show history"
          onClick={retry}
        >
          <RotateCw size={17} aria-hidden="true" />
        </button>
      </header>

      <div className="show-history__body" aria-busy={isLoading}>
        {isLoading ? (
          <>
            {page === 1 && <span className="show-history__skeleton is-lead" />}
            <div className="show-history__shows">
              <span className="show-history__skeleton" />
              <span className="show-history__skeleton" />
            </div>
            <p className="show-history__sr" role="status">
              Loading show history…
            </p>
          </>
        ) : errorMessage ? (
          <div className="show-history__empty">
            <h2>Show history could not be loaded</h2>
            <p role="alert">{errorMessage}</p>
            <button
              className="show-history__button"
              type="button"
              onClick={retry}
            >
              Try again
            </button>
          </div>
        ) : !data || shows.length === 0 ? (
          <div className="show-history__empty">
            <History size={30} aria-hidden="true" />
            <h2>Your history starts with your first show</h2>
            <p>
              Close a show to keep its card, ratings and results here, week by
              week up to every PLE.
            </p>
            <Link className="show-history__button is-primary" to={bookingPath}>
              Book a show
            </Link>
          </div>
        ) : (
          <>
            {lead && (
              <ShowHistoryCard
                show={lead}
                to={showPath(lead)}
                brandLogoUrl={career.brand_logo_url}
                bookingPath={bookingPath}
                isLead
              />
            )}

            {cycles.map((cycle) => {
              const lastTick = cycle.firstTick + CYCLE - 1;
              const first = seasonWeek(cycle.firstTick);
              const last = seasonWeek(lastTick);
              const played = Math.min(
                CYCLE,
                Math.max(0, career.current_tick - cycle.firstTick),
              );
              return (
                <section
                  key={cycle.key}
                  className="show-history__cycle"
                  aria-label={`Season ${first.season}, weeks ${first.week} to ${last.week}`}
                >
                  <div className="show-history__cycle-head">
                    <span className="show-history__when">
                      Weeks {first.week}–{last.week}
                      <small>Season {first.season}</small>
                    </span>
                    <span className="show-history__status">
                      {played === CYCLE
                        ? "Cycle complete"
                        : `${played} of ${CYCLE} · PLE in Week ${last.week}`}
                    </span>
                    {/* The road to the PLE: one slab per week, the last one is the PLE */}
                    <span
                      className="show-history__road"
                      role="img"
                      aria-label={`${played} of ${CYCLE} weeks played`}
                    >
                      {Array.from({ length: CYCLE }, (_, index) => {
                        const tick = cycle.firstTick + index;
                        const state =
                          tick < career.current_tick
                            ? " is-on"
                            : tick === career.current_tick
                              ? " is-next"
                              : "";
                        return (
                          <span
                            key={tick}
                            className={`${state}${index === CYCLE - 1 ? " is-ple" : ""}`.trim()}
                          />
                        );
                      })}
                    </span>
                  </div>
                  <ul className="show-history__shows">
                    {cycle.shows.map((show) => (
                      <li
                        key={show.id}
                        className={show.show_type === "ple" ? "is-wide" : ""}
                      >
                        <ShowHistoryCard
                          show={show}
                          to={showPath(show)}
                          brandLogoUrl={career.brand_logo_url}
                        />
                      </li>
                    ))}
                  </ul>
                </section>
              );
            })}

            {data.total_pages > 1 && (
              <nav
                className="show-history__pages"
                aria-label="Show history pagination"
              >
                <button
                  type="button"
                  disabled={page <= 1}
                  aria-label="Previous page"
                  onClick={() => changePage(page - 1)}
                >
                  <ChevronLeft size={20} aria-hidden="true" />
                </button>
                <span>
                  Page <b>{page}</b> of {data.total_pages}
                </span>
                <button
                  type="button"
                  disabled={page >= data.total_pages}
                  aria-label="Next page"
                  onClick={() => changePage(page + 1)}
                >
                  <ChevronRight size={20} aria-hidden="true" />
                </button>
              </nav>
            )}
          </>
        )}
      </div>
    </section>
  );
}
