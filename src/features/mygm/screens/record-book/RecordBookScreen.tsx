import { useId } from "react";
import { useOutletContext, useSearchParams } from "react-router-dom";
import { Sparkles, Star, Swords, Trophy } from "lucide-react";

import RatingRecordsRanking from "../../components/record-book/rankings/RatingRecordsRanking";
import ReignRecordsRanking from "../../components/record-book/rankings/ReignRecordsRanking";
import WrestlerRecordsRanking from "../../components/record-book/rankings/WrestlerRecordsRanking";
import { seasonWeek } from "../../rules/brandColor";
import { recordPresentation, sectionRecords } from "../../rules/recordBook";
import type {
  RecordBookRecord,
  RecordBookSection,
} from "../../types/record-book/recordBookPage.types";
import type { MyGmOutletContext } from "../../types/mygm.types";

import "./RecordBookScreen.scss";

const sections: {
  value: RecordBookSection;
  label: string;
  icon: typeof Trophy;
}[] = [
  { value: "championships", label: "Championships", icon: Trophy },
  { value: "matches", label: "Matches", icon: Swords },
  { value: "shows", label: "Shows", icon: Star },
  { value: "wrestlemania", label: "WrestleMania", icon: Sparkles },
];

const WEEKS_PER_SEASON = 50;
const CYCLE = 5;

// Before the first WrestleMania: how far the season is from Week 50
function WrestleManiaAhead({ currentTick }: { currentTick: number }) {
  const { season, week } = seasonWeek(currentTick);
  const weeksLeft = WEEKS_PER_SEASON - week;
  const cyclesDone = Math.floor((week - 1) / CYCLE);

  return (
    <div className="record-ranking__empty">
      <Sparkles size={34} aria-hidden="true" />
      <h3>The grandest stage is still ahead</h3>
      <p>
        WrestleMania closes Season {season} in Week {WEEKS_PER_SEASON}
        {weeksLeft > 0 ? (
          <>
            , <b>{weeksLeft === 1 ? "1 week" : `${weeksLeft} weeks`}</b> from
            now
          </>
        ) : (
          ", the next show you book"
        )}
        . Whoever main-events it goes in here.
      </p>
      <span className="record-ranking__road" aria-hidden="true">
        {Array.from({ length: WEEKS_PER_SEASON / CYCLE }, (_, index) => (
          <span key={index} className={index < cyclesDone ? "is-on" : ""} />
        ))}
      </span>
    </div>
  );
}

// Record Book (c-record-book.html): sections, the record chips and the selected ranking
export default function RecordBookScreen() {
  const { career } = useOutletContext<MyGmOutletContext>();
  const [searchParams, setSearchParams] = useSearchParams();
  const headingId = useId();
  const contentId = useId();

  const section =
    sections.find((option) => option.value === searchParams.get("section"))
      ?.value ?? "championships";
  const records = sectionRecords[section];
  const record =
    records.find((option) => option === searchParams.get("record")) ??
    records[0];

  const lastShown = career.current_tick - 1;
  const through = lastShown >= 1 ? seasonWeek(lastShown) : null;

  function select(
    nextSection: RecordBookSection,
    nextRecord: RecordBookRecord,
  ) {
    if (nextSection === section && nextRecord === record) return;
    setSearchParams((previous) => {
      const next = new URLSearchParams(previous);
      next.set("section", nextSection);
      next.set("record", nextRecord);
      return next;
    });
  }

  function renderRanking() {
    const props = { careerId: career.id, brandLogoUrl: career.brand_logo_url };
    switch (record) {
      case "longest_reigns":
      case "most_defenses":
        return <ReignRecordsRanking {...props} record={record} />;
      case "best_shows":
      case "best_matches":
        return <RatingRecordsRanking {...props} record={record} />;
      case "wrestlemania_main_events":
        return (
          <WrestlerRecordsRanking
            {...props}
            record={record}
            empty={<WrestleManiaAhead currentTick={career.current_tick} />}
          />
        );
      default:
        return <WrestlerRecordsRanking {...props} record={record} />;
    }
  }

  return (
    <section className="record-book" aria-labelledby={headingId}>
      <header className="record-book__head">
        <h1 id={headingId}>Record Book</h1>
        <span className="record-book__sub">
          Milestones that define your career
          {through && (
            <>
              {" · "}on the record through{" "}
              <b>
                Season {through.season} · Week {through.week}
              </b>
            </>
          )}
        </span>
      </header>

      <div
        className="record-book__sections"
        role="group"
        aria-label="Record Book sections"
      >
        {sections.map((option) => {
          const Icon = option.icon;
          return (
            <button
              key={option.value}
              type="button"
              aria-pressed={section === option.value}
              aria-controls={contentId}
              onClick={() =>
                select(option.value, sectionRecords[option.value][0])
              }
            >
              <Icon size={20} aria-hidden="true" />
              {option.label}
            </button>
          );
        })}
      </div>

      {records.length > 1 && (
        <div
          className="record-book__records"
          role="group"
          aria-label="Record type"
        >
          {records.map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={record === option}
              aria-controls={contentId}
              onClick={() => select(section, option)}
            >
              {recordPresentation[option].chip}
            </button>
          ))}
        </div>
      )}

      <div id={contentId} key={`${career.id}:${record}`}>
        {renderRanking()}
      </div>
    </section>
  );
}
