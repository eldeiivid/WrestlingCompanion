import { Fragment, useId } from "react";
import { Link } from "react-router-dom";
import { Briefcase, Trophy, UserRound } from "lucide-react";

import { useMyGmCareerPath } from "../../../hooks/useMyGmCareerPath";
import { myGmWrestlerPath } from "../../../routes/mygmPaths";
import type { ChampionshipHolder } from "../../../types/championships/championships.types";
import type {
  ChampionshipDetailData,
  ChampionshipMatchReference,
  ChampionshipReign,
} from "../../../types/championships/championshipDetail.types";
import CareerSetupArtwork from "../../career-setup/CareerSetupArtwork";
import { formatShortTick, plural } from "../../roster/profile/profileFormat";
import { holderNames, titleKick, titleRecords } from "./titleDetailFormat";

import "./TitleDetail.scss";

// The reign the defenses dialog opens for
export type DefensesReign = Pick<
  ChampionshipReign,
  "id" | "holders" | "won_tick" | "lost_tick" | "duration_weeks" | "defenses"
>;

function HolderLinks({ holders }: { holders: ChampionshipHolder[] }) {
  const careerPath = useMyGmCareerPath();

  return holders.map((holder, index) => (
    <Fragment key={holder.id}>
      {index > 0 && " & "}
      <Link to={myGmWrestlerPath(careerPath, holder.id)}>{holder.name}</Link>
    </Fragment>
  ));
}

function ShowLink({ match }: { match: ChampionshipMatchReference }) {
  const careerPath = useMyGmCareerPath();
  return (
    <Link to={`${careerPath}/history/${match.event_id}`}>
      {match.event_name}
    </Link>
  );
}

function Belt({
  src,
  isBriefcase,
  className,
}: {
  src: string | null;
  isBriefcase: boolean;
  className: string;
}) {
  return (
    <span className={className} aria-hidden="true">
      <CareerSetupArtwork
        src={src}
        fallback={
          isBriefcase ? (
            <Briefcase size={56} strokeWidth={1.2} />
          ) : (
            <Trophy size={56} strokeWidth={1.2} />
          )
        }
      />
    </span>
  );
}

interface TitleExhibitProps {
  headingId: string;
  data: ChampionshipDetailData;
  // The latest finished reign, for a vacant title ("Last champion")
  lastReign: ChampionshipReign | null;
  onViewDefenses: (reign: DefensesReign) => void;
}

// 1. The belt on display: title name, belt under the light, the champion behind it; then the plaque
export function TitleExhibit({
  headingId,
  data,
  lastReign,
  onViewDefenses,
}: TitleExhibitProps) {
  const { championship, current_reign: reign, history_summary: summary } = data;
  const isBriefcase = championship.category === "mitb";
  const holders = reign?.holders ?? [];
  const weeks = reign?.duration_weeks ?? 0;

  return (
    <>
      <header className={`title-exhibit${reign ? "" : " is-vacant"}`}>
        <span className="title-exhibit__kick">
          {titleKick(championship.category, championship.gender)}
        </span>
        <h1 id={headingId}>{championship.name}</h1>

        {reign && (
          <span className="title-exhibit__photos" aria-hidden="true">
            {holders.slice(0, 2).map((holder) => (
              <CareerSetupArtwork
                key={holder.id}
                src={holder.image_url}
                fallback={null}
              />
            ))}
          </span>
        )}
        <Belt
          src={championship.image_url}
          isBriefcase={isBriefcase}
          className="title-exhibit__belt"
        />

        {reign ? (
          <>
            <span className="title-exhibit__role">
              {isBriefcase
                ? "Holding the briefcase"
                : holders.length > 1
                  ? "Current champions"
                  : "Current champion"}
            </span>
            <h2>
              <HolderLinks holders={holders} />
            </h2>
            <span className="title-exhibit__since">
              Since {formatShortTick(reign.won_tick)}
              {reign.won_match && (
                <>
                  {" at "}
                  <ShowLink match={reign.won_match} />
                </>
              )}
            </span>
            <span className="title-exhibit__facts">
              <span>
                <b>{weeks}</b>
                <small>{weeks === 1 ? "week" : "weeks"}</small>
              </span>
              {!isBriefcase && (
                <>
                  <span>
                    <b>{reign.defenses}</b>
                    <small>
                      {reign.defenses === 1 ? "defense" : "defenses"}
                    </small>
                  </span>
                  <button
                    className="title-exhibit__defenses"
                    type="button"
                    aria-haspopup="dialog"
                    disabled={reign.defenses === 0}
                    onClick={() =>
                      onViewDefenses({ ...reign, lost_tick: null })
                    }
                  >
                    {reign.defenses === 0
                      ? "No defenses yet"
                      : "View defenses ›"}
                  </button>
                </>
              )}
            </span>
          </>
        ) : (
          <>
            <span className="title-exhibit__role">
              {isBriefcase ? "The briefcase is" : "The title is"}
            </span>
            <h2>{isBriefcase ? "Unclaimed" : "Vacant"}</h2>
            {lastReign?.lost_tick != null && (
              <span className="title-exhibit__since">
                {isBriefcase ? "Last holder" : "Last champion"}:{" "}
                <b>{holderNames(lastReign.holders)}</b>, until{" "}
                {formatShortTick(lastReign.lost_tick)}
              </span>
            )}
            {!isBriefcase && (
              <span className="title-exhibit__pill">Book a title match</span>
            )}
          </>
        )}
      </header>

      <dl className="title-plaque">
        <div>
          <dt>{isBriefcase ? "Holders" : "Reigns"}</dt>
          <dd>{summary.reign_count}</dd>
        </div>
        <div>
          <dt>Completed</dt>
          <dd>{summary.completed_reign_count}</dd>
        </div>
        {!isBriefcase && (
          <div>
            <dt>Defenses</dt>
            <dd>{summary.defense_count}</dd>
          </div>
        )}
      </dl>
    </>
  );
}

// 2. Title records: the figure large, the holder's photo melting in on the right
export function TitleRecords({
  reigns,
  isBriefcase,
}: {
  reigns: ChampionshipReign[];
  isBriefcase: boolean;
}) {
  const headingId = useId();
  const records = titleRecords(reigns, isBriefcase);
  if (records.length === 0) return null;

  return (
    <section className="title-records" aria-labelledby={headingId}>
      <header className="title-detail-head">
        <h2 id={headingId}>
          {isBriefcase ? "Briefcase records" : "Title records"}
        </h2>
        <span>
          From every {isBriefcase ? "holder" : "reign"} of this{" "}
          {isBriefcase ? "briefcase" : "title"}
        </span>
      </header>
      <ul className="title-records__list">
        {records.map((record) => (
          <li key={record.label} className="title-record">
            <span className="title-record__photo" aria-hidden="true">
              <CareerSetupArtwork
                src={record.reign.holders[0]?.image_url ?? null}
                fallback={null}
              />
            </span>
            <small>{record.label}</small>
            <b className="title-record__value">
              {record.value}
              <span>{record.unit}</span>
            </b>
            <span className="title-record__name">
              {holderNames(record.reign.holders)}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

interface TitleLineageProps {
  reigns: ChampionshipReign[];
  isBriefcase: boolean;
  onViewDefenses: (reign: DefensesReign) => void;
}

// 3. Lineage: a timeline, newest first. The bar compares each reign with the longest one.
export function TitleLineage({
  reigns,
  isBriefcase,
  onViewDefenses,
}: TitleLineageProps) {
  const headingId = useId();
  const longest = Math.max(1, ...reigns.map((reign) => reign.duration_weeks));

  return (
    <section className="title-lineage" aria-labelledby={headingId}>
      <header className="title-detail-head">
        <h2 id={headingId}>{isBriefcase ? "Briefcase history" : "Lineage"}</h2>
        <span>
          {isBriefcase
            ? "Everyone who has held it"
            : "Every champion, newest first"}
        </span>
      </header>

      <ol className="title-lineage__list">
        {reigns.map((reign, index) => {
          const number = reigns.length - index;
          const older = reigns[index + 1];
          const gapFrom = older?.lost_tick ?? null;
          const width = Math.max(
            4,
            Math.round((reign.duration_weeks / longest) * 100),
          );

          return (
            <Fragment key={reign.id}>
              <li
                className={`title-reign${reign.is_current ? " is-current" : ""}`}
              >
                <span className="title-reign__node" aria-hidden="true">
                  {number}
                </span>
                <div className="title-reign__card">
                  <span className="title-reign__photo" aria-hidden="true">
                    {reign.holders.slice(0, 2).map((holder) => (
                      <CareerSetupArtwork
                        key={holder.id}
                        src={holder.image_url}
                        fallback={<UserRound size={28} strokeWidth={1.4} />}
                      />
                    ))}
                  </span>
                  <div className="title-reign__copy">
                    <h3>
                      <span className="title-detail-sr">Reign {number}: </span>
                      <HolderLinks holders={reign.holders} />
                      {reign.is_current && (
                        <span className="title-reign__pill">
                          {isBriefcase ? "Holder" : "Champion"}
                        </span>
                      )}
                    </h3>
                    <span className="title-reign__path">
                      Won {formatShortTick(reign.won_tick)}
                      {reign.won_match && (
                        <>
                          {" at "}
                          <ShowLink match={reign.won_match} />
                        </>
                      )}
                      {reign.lost_tick !== null && (
                        <>
                          {" · "}
                          {reign.end_type === "match"
                            ? isBriefcase
                              ? "Ended"
                              : "Lost"
                            : isBriefcase
                              ? "Ended"
                              : "Vacated"}{" "}
                          {formatShortTick(reign.lost_tick)}
                          {reign.end_type === "match" && reign.lost_match && (
                            <>
                              {" at "}
                              <ShowLink match={reign.lost_match} />
                            </>
                          )}
                        </>
                      )}
                    </span>
                    <span className="title-reign__bar">
                      <span className="title-reign__track" aria-hidden="true">
                        <i style={{ width: `${width}%` }} />
                      </span>
                      <small>
                        <b>{plural(reign.duration_weeks, "week")}</b>
                        {!isBriefcase &&
                          ` · ${plural(reign.defenses, "defense")}`}
                      </small>
                    </span>
                  </div>
                  {!isBriefcase && (
                    <button
                      className="title-reign__defenses"
                      type="button"
                      aria-haspopup="dialog"
                      disabled={reign.defenses === 0}
                      aria-label={
                        reign.defenses === 0
                          ? undefined
                          : `View defenses of ${holderNames(reign.holders)}, reign ${number}`
                      }
                      onClick={() => onViewDefenses(reign)}
                    >
                      {reign.defenses === 0 ? "No defenses" : "Defenses ›"}
                    </button>
                  )}
                </div>
              </li>
              {gapFrom !== null && gapFrom < reign.won_tick && (
                <li className="title-lineage__gap">
                  {isBriefcase ? "Unclaimed" : "Vacant"} ·{" "}
                  {formatShortTick(gapFrom)} – {formatShortTick(reign.won_tick)}
                </li>
              )}
            </Fragment>
          );
        })}
      </ol>
    </section>
  );
}
