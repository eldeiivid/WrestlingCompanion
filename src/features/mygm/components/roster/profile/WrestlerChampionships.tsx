import { useId, useState } from "react";
import type { CSSProperties, ReactNode } from "react";
import { Link } from "react-router-dom";
import { BriefcaseBusiness, Trophy } from "lucide-react";

import { useMyGmCareerPath } from "../../../hooks/useMyGmCareerPath";
import { myGmTitlePath } from "../../../routes/mygmPaths";
import type { DashboardChampionship } from "../../../types/dashboard.types";
import type {
  WrestlerProfileChampionship,
  WrestlerProfileReign,
} from "../../../types/roster/wrestlerProfile.types";
import { formatShortTick, plural } from "./profileFormat";

import "./WrestlerChampionships.scss";

interface WrestlerChampionshipsProps {
  championships: WrestlerProfileChampionship[];
  history?: WrestlerProfileReign[];
  wrestlerId: string;
}

type Reign = WrestlerProfileChampionship | WrestlerProfileReign;

const categoryLabels: Record<DashboardChampionship["category"], string> = {
  world: "World title",
  midcard: "Midcard title",
  tag_team: "Tag team title",
  mitb: "Money in the Bank",
  other: "Championship",
};

function isCurrent(reign: Reign) {
  return !("status" in reign) || reign.status === "current";
}

function byNewest(a: Reign, b: Reign) {
  return b.won_tick - a.won_tick;
}

// Belt or briefcase art; the icon stands in when the image is missing or fails
function Art({
  reign,
  size,
  onFail,
}: {
  reign: Reign;
  size: number;
  onFail?: () => void;
}) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const Icon = reign.category === "mitb" ? BriefcaseBusiness : Trophy;

  return reign.image_url && reign.image_url !== failedUrl ? (
    <img
      src={reign.image_url}
      alt=""
      loading="lazy"
      onError={() => {
        setFailedUrl(reign.image_url);
        onFail?.();
      }}
    />
  ) : (
    <Icon className="wrestler-titles__icon" size={size} aria-hidden="true" />
  );
}

// Link to the title page when the championship has one
function TitleLink({
  reign,
  className,
  children,
}: {
  reign: Reign;
  className: string;
  children: ReactNode;
}) {
  const careerPath = useMyGmCareerPath();

  return reign.slug && reign.category !== "mitb" ? (
    <Link className={className} to={myGmTitlePath(careerPath, reign.slug)}>
      {children}
    </Link>
  ) : (
    <div className={className}>{children}</div>
  );
}

function Showcase({ reign, wrestlerId }: { reign: Reign; wrestlerId: string }) {
  const isMitb = reign.category === "mitb";
  const partners = reign.holders.filter((holder) => holder.id !== wrestlerId);
  // The belt shine uses the image as a mask: without the image, the animation
  // would request it again on every frame.
  const [failedBelt, setFailedBelt] = useState<string | null>(null);

  return (
    <TitleLink reign={reign} className="wrestler-titles__showcase">
      <span className="wrestler-titles__cone" aria-hidden="true" />
      <span
        className="wrestler-titles__belt"
        style={
          reign.image_url && reign.image_url !== failedBelt
            ? ({ "--belt": `url("${reign.image_url}")` } as CSSProperties)
            : undefined
        }
        aria-hidden="true"
      >
        <Art
          reign={reign}
          size={64}
          onFail={() => setFailedBelt(reign.image_url)}
        />
      </span>
      <span className="wrestler-titles__floor" aria-hidden="true" />
      <span className="wrestler-titles__kick">
        {isMitb
          ? "Money in the Bank · Holder"
          : `${categoryLabels[reign.category]} · Current champion`}
      </span>
      <h3>{reign.name}</h3>
      <span className="wrestler-titles__since">
        {isMitb ? "Holding since" : "Champion since"}{" "}
        {formatShortTick(reign.won_tick)}
        {partners.length > 0 &&
          ` · with ${partners.map((holder) => holder.name).join(" & ")}`}
      </span>
      <dl className="wrestler-titles__honours">
        <div>
          <dt>Weeks</dt>
          <dd>{reign.duration_weeks}</dd>
        </div>
        {!isMitb && (
          <div>
            <dt>Defenses</dt>
            <dd>{reign.defenses}</dd>
          </div>
        )}
      </dl>
    </TitleLink>
  );
}

function Plaque({ reign }: { reign: Reign }) {
  const isMitb = reign.category === "mitb";
  const lostTick = "lost_tick" in reign ? reign.lost_tick : null;

  return (
    <li>
      <TitleLink reign={reign} className="wrestler-titles__plaque">
        <span className="wrestler-titles__art" aria-hidden="true">
          <Art reign={reign} size={36} />
        </span>
        <b>{reign.name}</b>
        <span className="wrestler-titles__meta">
          {formatShortTick(reign.won_tick)}
          {lostTick !== null && ` – ${formatShortTick(lostTick)}`}
          {!isMitb && ` · ${plural(reign.defenses, "defense")}`}
        </span>
        <span className="wrestler-titles__weeks">
          {reign.duration_weeks}
          <i> {reign.duration_weeks === 1 ? "week" : "weeks"}</i>
        </span>
      </TitleLink>
    </li>
  );
}

// Wrestler profile · championships (c-wrestler-profile.html §4): current belts under a spotlight,
// past reigns as a hall of plaques, and briefcases only when the wrestler has held one.
export default function WrestlerChampionships({
  championships,
  history,
  wrestlerId,
}: WrestlerChampionshipsProps) {
  const headingId = useId();
  const reigns: Reign[] = history ?? championships;
  const titles = reigns.filter((reign) => reign.category !== "mitb");
  const current = titles.filter(isCurrent).sort(byNewest);
  const past = titles.filter((reign) => !isCurrent(reign)).sort(byNewest);
  const briefcases = reigns.filter((reign) => reign.category === "mitb");
  const currentBriefcases = briefcases.filter(isCurrent);
  const pastBriefcases = briefcases
    .filter((reign) => !isCurrent(reign))
    .sort(byNewest);

  return (
    <section className="wrestler-titles" aria-labelledby={headingId}>
      <header className="wrestler-titles__head">
        <h2 id={headingId}>Championships</h2>
        <span>
          {current.length} current
          {history && ` · ${past.length} past`}
        </span>
      </header>

      {current.map((reign) => (
        <Showcase key={reign.reign_id} reign={reign} wrestlerId={wrestlerId} />
      ))}

      {past.length > 0 && (
        <>
          <h3 className="wrestler-titles__sub">Past reigns</h3>
          <ul className="wrestler-titles__hall">
            {past.map((reign) => (
              <Plaque key={reign.reign_id} reign={reign} />
            ))}
          </ul>
        </>
      )}

      {current.length === 0 && past.length === 0 && (
        <p className="wrestler-titles__empty">
          {history
            ? "No championship reigns yet."
            : "No championships currently held."}
        </p>
      )}

      {briefcases.length > 0 && (
        <>
          <h3 className="wrestler-titles__sub">Money in the Bank</h3>
          {currentBriefcases.map((reign) => (
            <Showcase
              key={reign.reign_id}
              reign={reign}
              wrestlerId={wrestlerId}
            />
          ))}
          {pastBriefcases.length > 0 && (
            <ul className="wrestler-titles__hall">
              {pastBriefcases.map((reign) => (
                <Plaque key={reign.reign_id} reign={reign} />
              ))}
            </ul>
          )}
        </>
      )}
    </section>
  );
}
