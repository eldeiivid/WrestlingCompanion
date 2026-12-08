import { Fragment, useId } from "react";
import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { Swords, Trophy, Tv } from "lucide-react";

import { useMyGmCareerPath } from "../../hooks/useMyGmCareerPath";
import { myGmTitlePath, myGmWrestlerPath } from "../../routes/mygmPaths";
import type {
  MyGmNewsItem,
  NewsRivalryMember,
  NewsWrestler,
} from "../../types/news/news.types";
import CareerSetupArtwork from "../career-setup/CareerSetupArtwork";
import { getNewsPresentation } from "../dashboard/news/newsPresentation";

import "./NewsStoryCard.scss";

interface NewsStoryCardProps {
  item: MyGmNewsItem;
  titleSlug?: string;
  isLead?: boolean;
  // The week head links its show; a card links it only when its week mixes shows
  showShowLink?: boolean;
  onViewRivalry: (feudId: string) => void;
}

function displayName(person: NewsWrestler) {
  return person.name.trim() || "Unknown wrestler";
}

function side(members: NewsRivalryMember[], value: 1 | 2) {
  return members.filter((member) => member.side === value);
}

function plural(count: number, word: string) {
  return `${count} ${count === 1 ? word : `${word}s`}`;
}

// News story (c-news.html §3): the dashboard news scene with the faces on the right, the belt for
// title stories and the brush VS for rivalries. Names in the copy open the wrestler profiles.
export default function NewsStoryCard({
  item,
  titleSlug,
  isLead = false,
  showShowLink = false,
  onViewRivalry,
}: NewsStoryCardProps) {
  const careerPath = useMyGmCareerPath();
  const headingId = useId();
  const presentation = getNewsPresentation(item);

  const names = (people: NewsWrestler[]): ReactNode =>
    people.length === 0
      ? "Unknown wrestler"
      : people.map((person, index) => (
          <Fragment key={person.id}>
            {index > 0 && " & "}
            <Link to={myGmWrestlerPath(careerPath, person.id)}>
              {displayName(person)}
            </Link>
          </Fragment>
        ));

  let body: ReactNode;
  let media: ReactNode;
  let isHot = false;
  let defenses = 0;
  let feudId: string | null = null;

  switch (item.event_type) {
    case "championship_won":
    case "championship_defended": {
      const { champions, title } = item.data;
      isHot = item.event_type === "championship_won";
      if (item.event_type === "championship_defended") {
        defenses = item.data.defense_count;
        body = (
          <>
            {names(champions)} defended the {title.name}.{" "}
            {plural(defenses, "successful defense")} in this reign.
          </>
        );
      } else {
        body = (
          <>
            {names(champions)} won the {title.name}.
          </>
        );
      }
      media = (
        <>
          <span
            className={`news-item__photos${champions.length === 1 ? " is-solo" : ""}`}
            aria-hidden="true"
          >
            <span className="news-item__side">
              {champions.slice(0, 2).map((person) => (
                <CareerSetupArtwork
                  key={person.id}
                  src={person.image_url}
                  fallback={null}
                />
              ))}
            </span>
          </span>
          {title.image_url && (
            <img
              className="news-item__belt"
              src={title.image_url}
              alt=""
              aria-hidden="true"
            />
          )}
        </>
      );
      break;
    }

    case "rivalry_started":
    case "rivalry_ended": {
      const { members } = item.data;
      const first = side(members, 1);
      const second = side(members, 2);
      feudId = item.data.feud_id;
      // Ended with a winner: the other side goes grey, like the resolved rivalry card
      const winner =
        item.event_type === "rivalry_ended" ? item.data.winning_side : null;

      if (item.event_type === "rivalry_started") {
        isHot = true;
        body = (
          <>
            {names(first)} and {names(second)} start a rivalry at level 1.
          </>
        );
      } else {
        const winners = winner ? side(members, winner) : [];
        const level = item.data.level;
        body = (
          <>
            {winners.length > 0 ? (
              <>
                {names(winners)} {winners.length === 1 ? "comes" : "come"} out
                on top.
              </>
            ) : (
              "It ended without a winner."
            )}
            {level !== null && ` Final level: ${level} / 4.`}
          </>
        );
      }

      media = (
        <>
          <span className="news-item__photos" aria-hidden="true">
            {([first, second] as const).map((people, index) => (
              <span
                key={index}
                className={`news-item__side${winner && winner !== index + 1 ? " is-grey" : ""}`}
              >
                {people.slice(0, 2).map((person) => (
                  <CareerSetupArtwork
                    key={person.id}
                    src={person.image_url}
                    fallback={null}
                  />
                ))}
              </span>
            ))}
          </span>
          <span className="news-item__vs" aria-hidden="true" />
        </>
      );
      break;
    }
  }

  const titleLink =
    presentation.championship && titleSlug
      ? myGmTitlePath(careerPath, titleSlug)
      : null;
  const showLink =
    presentation.eventId && (isLead || showShowLink)
      ? `${careerPath}/history/${presentation.eventId}`
      : null;
  const actionClass = isLead
    ? "news-item__button is-primary"
    : "news-item__link";

  return (
    <article
      className={`news-item${isLead ? " is-lead" : ""}`}
      aria-labelledby={headingId}
    >
      {media}

      <div className="news-item__copy">
        {isLead && <span className="news-item__label">Top story</span>}
        <div className="news-item__tags">
          <span className={`news-item__pill${isHot ? " is-hot" : ""}`}>
            {presentation.category}
          </span>
          {isLead && (
            <span className="news-item__kick">{presentation.periodLabel}</span>
          )}
          {defenses > 0 && (
            <span
              className="news-item__tally"
              aria-hidden="true"
              title={plural(defenses, "defense")}
            >
              {Array.from({ length: Math.min(defenses, 8) }, (_, index) => (
                <span key={index} />
              ))}
            </span>
          )}
        </div>
        <h3 id={headingId}>{presentation.title}</h3>
        <p>{body}</p>

        {(titleLink || feudId || showLink) && (
          <div className="news-item__actions">
            {titleLink && (
              <Link
                className={actionClass}
                to={titleLink}
                aria-label={`View title: ${presentation.championship?.name}`}
              >
                <Trophy size={17} aria-hidden="true" />
                View title
              </Link>
            )}
            {feudId && (
              <button
                className={actionClass}
                type="button"
                aria-haspopup="dialog"
                onClick={() => feudId && onViewRivalry(feudId)}
              >
                <Swords size={17} aria-hidden="true" />
                View rivalry
              </button>
            )}
            {showLink && (
              <Link
                className={isLead ? "news-item__button" : "news-item__link"}
                to={showLink}
              >
                <Tv size={17} aria-hidden="true" />
                View show
              </Link>
            )}
          </div>
        )}
      </div>
    </article>
  );
}
