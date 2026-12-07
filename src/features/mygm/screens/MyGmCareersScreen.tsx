import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, ArrowRight, Gamepad2, Plus, RotateCcw, Search, X } from "lucide-react";

import { useAuth } from "../../auth/hooks/useAuth";
import { useMyGmCareers } from "../hooks/useMyGmCareers";
import MyGmCareerCard from "../components/careers/MyGmCareerCard";
import CareerOverviewModal from "../components/careers/CareerOverviewModal";
import type { MyGmCareerSummary } from "../types/mygm.types";

import brandLogo from "../../../assets/brand/logo-flat-gold.svg";
import brandSymbol from "../../../assets/brand/symbol-satin-gold.svg";

import "./MyGmCareersScreen.scss";

export default function MyGmCareersScreen() {
  const { user } = useAuth();

  const { careers, isLoading, errorMessage, retry } = useMyGmCareers(user?.id);
  const [search, setSearch] = useState("");
  const [overviewCareer, setOverviewCareer] = useState<MyGmCareerSummary | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const [sort, setSort] = useState("newest");
  const query = search.trim().toLocaleLowerCase();
  const visibleCareers = careers.filter(career =>
    [career.name, career.brand_name, career.manager_name].some(value => value?.toLocaleLowerCase().includes(query)),
  );
  if (sort === "name") visibleCareers.sort((a, b) => a.name.localeCompare(b.name));

  return (
    <div className="mygm-careers">
      <a className="mygm-careers__skip" href="#career-library-title">Skip to your careers</a>
      <header className="mygm-careers__topbar">
        <div className="mygm-careers__topbar-inner">
          <Link
            className="mygm-careers__brand"
            to="/"
            aria-label="Wrestling Book home"
          >
            <img src={brandLogo} alt="" />
          </Link>

          <Link className="mygm-careers__back" to="/">
            <ArrowLeft size={17} aria-hidden="true" />
            Lobby
          </Link>
        </div>
      </header>

      <main className="mygm-careers__content">
        <header className="mygm-careers__header">
          <div>
            <p className="mygm-careers__eyebrow"><Gamepad2 size={20} aria-hidden="true" /> MyGM · Career library</p>

            <h1>Your careers.<br />{" "}<span>Your legacy.</span></h1>

            <p className="mygm-careers__description">
              Pick up where your story left off, or build something new.
              Your brands and biggest moments live here.
            </p>
          </div>

          <Link
            className="mygm-careers__button mygm-careers__button--primary"
            to="/mygm/new"
          >
            <Plus size={18} aria-hidden="true" />
            Create a career
          </Link>
          <div className="mygm-careers__hero-art" aria-hidden="true"><img src={brandSymbol} alt="" /><span>Your next main event awaits.</span></div>
        </header>

        <section
          className="mygm-careers__library"
          aria-labelledby="career-library-title"
          aria-busy={isLoading}
        >
          <header className="mygm-careers__section-header">
            <h2 id="career-library-title" tabIndex={-1}>Your careers</h2>

            {!isLoading && !errorMessage && (
              <span className="mygm-careers__count" role="status">
                {careers.length} {careers.length === 1 ? "career" : "careers"}
              </span>
            )}
          </header>

          {!isLoading && !errorMessage && careers.length > 0 && (
            <div className="mygm-careers__tools">
              <div className="mygm-careers__search">
                <Search size={18} aria-hidden="true" />
                <input ref={searchRef} type="search" aria-label="Search careers by name, brand or manager" placeholder="Search your careers" maxLength={200} value={search} onChange={event => setSearch(event.target.value)} />
                {search && <button type="button" aria-label="Clear career search" onClick={() => { setSearch(""); searchRef.current?.focus(); }}><X size={16} aria-hidden="true" /></button>}
              </div>
              <label className="mygm-careers__sort">
                <span>Sort by</span>
                <select value={sort} onChange={event => setSort(event.target.value)}>
                  <option value="newest">Newest first</option>
                  <option value="name">Name A–Z</option>
                </select>
              </label>
              <p className="mygm-careers__search-hint">Find a career by name, brand or GM.</p>
            </div>
          )}
          {!isLoading && !errorMessage && careers.length > 0 && query && (
            <p className="mygm-careers__results" role="status">{visibleCareers.length} of {careers.length} careers match your search.</p>
          )}

          {isLoading ? (
            <>
              <p className="mygm-careers__status" role="status">
                Loading your careers…
              </p>

              <div className="mygm-careers__list" aria-hidden="true">
                {[0, 1, 2].map(index => (
                  <div className="mygm-careers__skeleton" key={index}><div /><span /><span /><span /></div>
                ))}
              </div>
            </>
          ) : errorMessage ? (
            <div className="mygm-careers__empty">
              <span className="mygm-careers__empty-icon">
                <RotateCcw size={28} aria-hidden="true" />
              </span>

              <h3>Let's try that again.</h3>

              <p role="alert">{errorMessage}</p>

              <button
                className="mygm-careers__button mygm-careers__button--secondary"
                type="button"
                onClick={retry}
              >
                <RotateCcw size={17} aria-hidden="true" />
                Try again
              </button>
            </div>
          ) : careers.length === 0 ? (
            <div className="mygm-careers__empty">
              <span className="mygm-careers__empty-icon">
                <Gamepad2 size={32} aria-hidden="true" />
              </span>

              <h3>A new legacy starts with you.</h3>

              <p>
                Choose your brand, pick your manager and draft the roster that
                will write your first chapter.
              </p>

              <Link
                className="mygm-careers__button mygm-careers__button--primary"
                to="/mygm/new"
              >
                <Plus size={18} aria-hidden="true" />
                Create your first career
              </Link>
            </div>
          ) : visibleCareers.length === 0 ? (
            <div className="mygm-careers__empty">
              <span className="mygm-careers__empty-icon"><Search size={28} aria-hidden="true" /></span>
              <h3>No matching careers.</h3>
              <p>Try a different career name, brand or General Manager.</p>
              <button className="mygm-careers__button mygm-careers__button--secondary" type="button" onClick={() => { setSearch(""); searchRef.current?.focus(); }}>Clear search</button>
            </div>
          ) : (
            <ul className="mygm-careers__list">
              {visibleCareers.map((career, index) => (
                <MyGmCareerCard key={career.id} career={career} index={index} onOverview={setOverviewCareer} />
              ))}
              {!query && <li className="mygm-careers__new-tile">
                <Link to="/mygm/new">
                  <span className="mygm-careers__new-icon"><Plus size={28} aria-hidden="true" /></span>
                  <h3>A fresh start.</h3>
                  <p>A new brand. A new roster. Another story to tell.</p>
                  <span className="mygm-careers__new-action">Create a career <ArrowRight size={20} aria-hidden="true" /></span>
                </Link>
              </li>}
            </ul>
          )}
        </section>
      </main>
      {overviewCareer && <CareerOverviewModal key={overviewCareer.id} career={overviewCareer} onClose={() => setOverviewCareer(null)} />}
    </div>
  );
}
