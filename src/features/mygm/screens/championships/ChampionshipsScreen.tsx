import { useId } from "react";
import { useOutletContext } from "react-router-dom";
import { Trophy } from "lucide-react";

import {
  ChampionshipBriefcase,
  ChampionshipCase,
  ChampionshipCrown,
} from "../../components/championships/ChampionshipShowcase";
import {
  longestReignId,
  titleHolders,
} from "../../components/championships/showcaseReign";
import { useChampionshipShowcase } from "../../hooks/championships/useChampionshipShowcase";
import { useMyGmCareerPath } from "../../hooks/useMyGmCareerPath";
import { myGmTitlePath } from "../../routes/mygmPaths";
import type {
  ChampionshipCategory,
  ChampionshipListItem,
} from "../../types/championships/championships.types";
import type { MyGmOutletContext } from "../../types/mygm.types";

import "./ChampionshipsScreen.scss";

// Display cases below the main event, in order of importance
const caseShelves: { category: ChampionshipCategory; label: string }[] = [
  { category: "midcard", label: "Midcard" },
  { category: "tag_team", label: "Tag team" },
  { category: "other", label: "Other titles" },
];

function heldSummary(titles: ChampionshipListItem[]) {
  const held = titles.filter((title) => titleHolders(title).length > 0).length;
  if (held === titles.length) return "All held";
  if (held === 0) return "All vacant";
  return `${held} held · ${titles.length - held} vacant`;
}

// Titles (c-titles.html): a trophy room. World titles under the spotlight, the other belts in
// display cases by category, then the Money in the Bank briefcases. No search or paging: a brand
// has a handful of titles.
export default function ChampionshipsScreen() {
  const careerPath = useMyGmCareerPath();
  const { career } = useOutletContext<MyGmOutletContext>();
  const headingId = useId();
  const { items, isLoading, errorMessage, retry } = useChampionshipShowcase(
    career.id,
  );

  const belts = items.filter((title) => title.category !== "mitb");
  const briefcases = items.filter((title) => title.category === "mitb");
  const world = items.filter((title) => title.category === "world");
  const held = belts.filter((title) => titleHolders(title).length > 0).length;
  const heldBriefcases = briefcases.filter(
    (title) => titleHolders(title).length > 0,
  ).length;
  const longestId = longestReignId(items);
  const ready = !isLoading && !errorMessage;

  const to = (title: ChampionshipListItem) =>
    title.slug ? myGmTitlePath(careerPath, title.slug) : null;

  return (
    <section className="championships-screen" aria-labelledby={headingId}>
      {/* 1. The hall: title, one line and the gold count as a plaque */}
      <header className="title-hall">
        <span className="title-hall__kick">Your brand’s gold</span>
        <h1 id={headingId}>Championships</h1>
        <p>Every title on your brand, who holds it and for how long.</p>
        <dl className="title-hall__plaque">
          <div>
            <dt>Titles</dt>
            <dd>{ready ? belts.length : "—"}</dd>
          </div>
          <div className="is-held">
            <dt>Held</dt>
            <dd>{ready ? held : "—"}</dd>
          </div>
          <div>
            <dt>Vacant</dt>
            <dd>{ready ? belts.length - held : "—"}</dd>
          </div>
          {(!ready || briefcases.length > 0) && (
            <div>
              <dt>Briefcases</dt>
              <dd>{ready ? heldBriefcases : "—"}</dd>
            </div>
          )}
        </dl>
      </header>

      {isLoading ? (
        <div className="championships-screen__loading" aria-busy="true">
          <p className="championships-screen__sr" role="status">
            Loading championships…
          </p>
          <div className="championships-screen__crowns" aria-hidden="true">
            <span className="championships-screen__skeleton is-crown" />
            <span className="championships-screen__skeleton is-crown" />
          </div>
          <div className="championships-screen__shelf" aria-hidden="true">
            {Array.from({ length: 4 }, (_, index) => (
              <span key={index} className="championships-screen__skeleton" />
            ))}
          </div>
        </div>
      ) : errorMessage ? (
        <div className="championships-screen__state">
          <div>
            <h2>Championships could not be loaded</h2>
            <p role="alert">{errorMessage}</p>
          </div>
          <button type="button" onClick={retry}>
            Try again
          </button>
        </div>
      ) : items.length === 0 ? (
        <div className="championships-screen__state">
          <Trophy size={30} aria-hidden="true" />
          <div>
            <h2>No championships yet</h2>
            <p>No active titles are assigned to this brand.</p>
          </div>
        </div>
      ) : (
        <>
          {/* 2. Main event: the world titles */}
          {world.length > 0 && (
            <section
              className="championships-screen__block"
              aria-labelledby={`${headingId}-world`}
            >
              <header className="championships-screen__head">
                <h2 id={`${headingId}-world`}>Main event</h2>
                <span>World titles · {heldSummary(world)}</span>
              </header>
              <ul className="championships-screen__crowns">
                {world.map((title) => (
                  <li key={title.id}>
                    <ChampionshipCrown
                      title={title}
                      to={to(title)}
                      isLongest={title.id === longestId}
                    />
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* 3. Display cases by category */}
          <div className="championships-screen__cases">
            {caseShelves.map(({ category, label }) => {
              const titles = items.filter(
                (title) => title.category === category,
              );
              if (titles.length === 0) return null;

              return (
                <section
                  key={category}
                  aria-labelledby={`${headingId}-${category}`}
                >
                  <header className="championships-screen__head">
                    <h2 id={`${headingId}-${category}`}>{label}</h2>
                    <span>{heldSummary(titles)}</span>
                  </header>
                  <ul className="championships-screen__shelf">
                    {titles.map((title) => (
                      <li key={title.id}>
                        <ChampionshipCase
                          title={title}
                          to={to(title)}
                          isLongest={title.id === longestId}
                        />
                      </li>
                    ))}
                  </ul>
                </section>
              );
            })}
          </div>

          {/* 4. Money in the Bank */}
          {briefcases.length > 0 && (
            <section
              className="championships-screen__block"
              aria-labelledby={`${headingId}-mitb`}
            >
              <header className="championships-screen__head">
                <h2 id={`${headingId}-mitb`}>Money in the Bank</h2>
                <span>A guaranteed title match, whenever they choose</span>
              </header>
              <ul className="championships-screen__briefcases">
                {briefcases.map((title) => (
                  <li key={title.id}>
                    <ChampionshipBriefcase title={title} to={to(title)} />
                  </li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}
    </section>
  );
}
