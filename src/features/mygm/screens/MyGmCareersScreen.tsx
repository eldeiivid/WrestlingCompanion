import { useRef, useState } from "react";
import type { CSSProperties } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Plus, RotateCcw, Search, X } from "lucide-react";

import { useAuth } from "../../auth/hooks/useAuth";
import { useMyGmCareers } from "../hooks/useMyGmCareers";
import MyGmCareerCard from "../components/careers/MyGmCareerCard";
import CareerOverviewModal from "../components/careers/CareerOverviewModal";
import type { MyGmCareerSummary } from "../types/mygm.types";

import brandLogo from "../../../assets/brand/logo-flat-gold.svg";
import brandSymbol from "../../../assets/brand/symbol-satin-gold.svg";
import deskDesktop from "../../../assets/backgrounds/lobby-mygm-dekstop.webp";
import deskMobile from "../../../assets/backgrounds/lobby-mygm-mobile.webp";

import "./MyGmCareersScreen.scss";

type SortOrder = "newest" | "name";

const sortOptions: { value: SortOrder; label: string }[] = [
  { value: "newest", label: "Newest" },
  { value: "name", label: "Name A–Z" },
];

// Career library: same header and stage language as the lobby, gold accent (STYLE-GUIDE §2.3, §13).
// The stage continues the lobby's MyGM card: the GM's desk under a lamp.
export default function MyGmCareersScreen() {
  const { user } = useAuth();
  const { careers, isLoading, errorMessage, retry } = useMyGmCareers(user?.id);

  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<SortOrder>("newest");
  const [overviewCareer, setOverviewCareer] = useState<MyGmCareerSummary | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  const query = search.trim().toLocaleLowerCase();
  const visibleCareers = careers.filter((career) =>
    [career.name, career.brand_name, career.manager_name].some((value) =>
      value?.toLocaleLowerCase().includes(query),
    ),
  );
  if (sort === "name") visibleCareers.sort((a, b) => a.name.localeCompare(b.name));

  const hasCareers = !isLoading && !errorMessage && careers.length > 0;

  function clearSearch() {
    setSearch("");
    searchRef.current?.focus();
  }

  const art = {
    "--careers-desk": `url("${deskDesktop}")`,
    "--careers-desk-mobile": `url("${deskMobile}")`,
  } as CSSProperties;

  return (
    <div className="mygm-careers" style={art}>
      <a className="mygm-careers__skip" href="#career-library-title">
        Skip to your careers
      </a>

      <header className="mygm-careers__header">
        <div className="mygm-careers__wrap mygm-careers__header-inner">
          <Link className="mygm-careers__brand" to="/" aria-label="Wrestling Book home">
            <img src={brandLogo} alt="" />
          </Link>

          <Link className="mygm-careers__back" to="/">
            <ArrowLeft size={17} aria-hidden="true" />
            Lobby
          </Link>
        </div>
      </header>

      <main>
        <section className="mygm-careers__stage" aria-labelledby="career-library-heading">
          <div className="mygm-careers__stage-bg" aria-hidden="true" />

          <div className="mygm-careers__wrap mygm-careers__stage-copy">
            <p className="mygm-careers__eyebrow">My GM · Career library</p>

            <h1 id="career-library-heading">
              Your careers. <span>Your legacy.</span>
            </h1>

            <p className="mygm-careers__description">
              Pick up where your story left off, or build something new. Your brands and biggest
              moments live here.
            </p>

            <Link className="mygm-careers__primary cut-s" to="/mygm/new">
              <Plus size={18} aria-hidden="true" />
              Create a career
            </Link>
          </div>
        </section>

        <section
          className="mygm-careers__wrap mygm-careers__library"
          aria-labelledby="career-library-title"
          aria-busy={isLoading}
        >
          <header className="mygm-careers__library-head">
            <h2 id="career-library-title" tabIndex={-1}>
              Your careers
            </h2>

            {!isLoading && !errorMessage && (
              <span className="mygm-careers__count" role="status">
                {careers.length} {careers.length === 1 ? "career" : "careers"}
              </span>
            )}
          </header>

          {hasCareers && (
            <div className="mygm-careers__tools">
              <div className="mygm-careers__search">
                <Search size={18} aria-hidden="true" />
                <input
                  ref={searchRef}
                  type="search"
                  aria-label="Search careers by name, brand or manager"
                  placeholder="Search by career, brand or GM"
                  maxLength={200}
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                />
                {search && (
                  <button type="button" aria-label="Clear career search" onClick={clearSearch}>
                    <X size={16} aria-hidden="true" />
                  </button>
                )}
              </div>

              <div className="mygm-careers__sort" role="group" aria-label="Sort careers">
                {sortOptions.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    aria-pressed={sort === option.value}
                    onClick={() => setSort(option.value)}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {hasCareers && query && (
            <p className="mygm-careers__results" role="status">
              {visibleCareers.length} of {careers.length} careers match your search.
            </p>
          )}

          {isLoading ? (
            <>
              <p className="mygm-careers__status" role="status">
                Loading your careers…
              </p>
              <ul className="mygm-careers__grid" aria-hidden="true">
                {[0, 1, 2].map((index) => (
                  <li className="mygm-careers__skeleton" key={index} />
                ))}
              </ul>
            </>
          ) : errorMessage ? (
            <div className="mygm-careers__empty">
              <RotateCcw size={30} aria-hidden="true" />
              <h3>Let's try that again.</h3>
              <p role="alert">{errorMessage}</p>
              <button className="mygm-careers__secondary cut-s" type="button" onClick={retry}>
                <RotateCcw size={17} aria-hidden="true" />
                Try again
              </button>
            </div>
          ) : careers.length === 0 ? (
            <div className="mygm-careers__empty mygm-careers__empty--first">
              <img src={brandSymbol} alt="" aria-hidden="true" />
              <h3>A new legacy starts with you.</h3>
              <p>
                Choose your brand, pick your manager and draft the roster that will write your first
                chapter.
              </p>
              <Link className="mygm-careers__primary cut-s" to="/mygm/new">
                <Plus size={18} aria-hidden="true" />
                Create your first career
              </Link>
            </div>
          ) : visibleCareers.length === 0 ? (
            <div className="mygm-careers__empty">
              <Search size={30} aria-hidden="true" />
              <h3>No matching careers.</h3>
              <p>Try a different career name, brand or General Manager.</p>
              <button className="mygm-careers__secondary cut-s" type="button" onClick={clearSearch}>
                Clear search
              </button>
            </div>
          ) : (
            <ul className="mygm-careers__grid">
              {visibleCareers.map((career, index) => (
                <MyGmCareerCard
                  key={career.id}
                  career={career}
                  index={index}
                  onOverview={setOverviewCareer}
                />
              ))}

              {!query && (
                <li className="mygm-careers__new">
                  <Link to="/mygm/new">
                    <img src={brandSymbol} alt="" aria-hidden="true" />
                    <span className="mygm-careers__new-kick">Another story to tell</span>
                    <h3>A fresh start.</h3>
                    <p>A new brand. A new roster. A new legacy.</p>
                    <span className="mygm-careers__new-action">
                      Create a career <span aria-hidden="true">›</span>
                    </span>
                  </Link>
                </li>
              )}
            </ul>
          )}

          <footer className="mygm-careers__footer">
            <img src={brandSymbol} alt="" aria-hidden="true" />
            <p>Your stories. All in one book.</p>
          </footer>
        </section>
      </main>

      {overviewCareer && (
        <CareerOverviewModal
          key={overviewCareer.id}
          career={overviewCareer}
          onClose={() => setOverviewCareer(null)}
        />
      )}
    </div>
  );
}
