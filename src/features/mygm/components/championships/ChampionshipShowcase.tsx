import { Link } from "react-router-dom";
import { Briefcase, Trophy, UserRound } from "lucide-react";

import type { ChampionshipListItem } from "../../types/championships/championships.types";
import CareerSetupArtwork from "../career-setup/CareerSetupArtwork";
import { formatShortTick } from "../roster/profile/profileFormat";
import { reignWeeks, titleHolders } from "./showcaseReign";

import "./ChampionshipShowcase.scss";

interface ShowcaseItemProps {
  title: ChampionshipListItem;
  // Title detail page; null when the title has no slug yet
  to: string | null;
  isLongest?: boolean;
}

function TitleLink({ to, children }: { to: string | null; children: string }) {
  return to ? <Link to={to}>{children}</Link> : children;
}

function Photos({
  title,
  className,
}: {
  title: ChampionshipListItem;
  className: string;
}) {
  return (
    <span className={className} aria-hidden="true">
      {titleHolders(title)
        .slice(0, 2)
        .map((holder) => (
          <CareerSetupArtwork
            key={holder.id}
            src={holder.image_url}
            fallback={null}
          />
        ))}
    </span>
  );
}

function Belt({
  title,
  className,
}: {
  title: ChampionshipListItem;
  className: string;
}) {
  return (
    <span className={className} aria-hidden="true">
      <CareerSetupArtwork
        src={title.image_url}
        fallback={
          title.category === "mitb" ? (
            <Briefcase size={40} strokeWidth={1.25} />
          ) : (
            <Trophy size={40} strokeWidth={1.25} />
          )
        }
      />
    </span>
  );
}

function Facts({ title }: { title: ChampionshipListItem }) {
  const weeks = reignWeeks(title);

  return (
    <span className="title-facts">
      <span>
        <b>{weeks}</b>
        <small>{weeks === 1 ? "week" : "weeks"}</small>
      </span>
      <span>
        <b>{title.defenses}</b>
        <small>{title.defenses === 1 ? "defense" : "defenses"}</small>
      </span>
    </span>
  );
}

function Longest() {
  return (
    <span className="title-longest">
      <span>Longest current reign</span>
    </span>
  );
}

// Main event: a world title under the spotlight, champion behind the belt
export function ChampionshipCrown({
  title,
  to,
  isLongest = false,
}: ShowcaseItemProps) {
  const holders = titleHolders(title);

  if (holders.length === 0) {
    return (
      <article className="title-crown is-vacant">
        <Belt title={title} className="title-crown__belt" />
        <h3>
          <TitleLink to={to}>Vacant</TitleLink>
        </h3>
        <span className="title-crown__name">{title.name}</span>
        <span className="title-pill">Book a title match</span>
      </article>
    );
  }

  return (
    <article className="title-crown">
      {isLongest && <Longest />}
      <Photos title={title} className="title-crown__photos" />
      <Belt title={title} className="title-crown__belt" />
      {title.won_tick !== null && (
        <span className="title-crown__since">
          Champion since {formatShortTick(title.won_tick)}
        </span>
      )}
      <h3>
        <TitleLink to={to}>
          {holders.map((holder) => holder.name).join(" & ")}
        </TitleLink>
      </h3>
      <span className="title-crown__name">{title.name}</span>
      <Facts title={title} />
    </article>
  );
}

// Midcard, tag team and other titles: the belt on a lit shelf, champion behind it
export function ChampionshipCase({
  title,
  to,
  isLongest = false,
}: ShowcaseItemProps) {
  const holders = titleHolders(title);

  if (holders.length === 0) {
    return (
      <article className="title-case is-vacant">
        <span className="title-case__stand">
          <Belt title={title} className="title-case__belt" />
        </span>
        <h3>
          <TitleLink to={to}>Vacant</TitleLink>
        </h3>
        <span className="title-case__name">{title.name}</span>
        <span className="title-pill">Book a title match</span>
      </article>
    );
  }

  return (
    <article className="title-case">
      {isLongest && <Longest />}
      <Photos title={title} className="title-case__photos" />
      <span className="title-case__stand">
        <Belt title={title} className="title-case__belt" />
      </span>
      {title.won_tick !== null && (
        <span className="title-case__since">
          Since {formatShortTick(title.won_tick)}
        </span>
      )}
      <h3>
        <TitleLink to={to}>
          {holders.map((holder) => holder.name).join(" & ")}
        </TitleLink>
      </h3>
      <span className="title-case__name">{title.name}</span>
      <Facts title={title} />
    </article>
  );
}

// Money in the Bank: who holds the briefcase and for how long
export function ChampionshipBriefcase({ title, to }: ShowcaseItemProps) {
  const holder = titleHolders(title)[0];
  const weeks = reignWeeks(title);

  return (
    <article className={`title-briefcase${holder ? "" : " is-vacant"}`}>
      <Belt title={title} className="title-briefcase__bag" />
      {holder && (
        <span className="title-briefcase__who" aria-hidden="true">
          <CareerSetupArtwork
            src={holder.image_url}
            fallback={<UserRound size={26} strokeWidth={1.5} />}
          />
        </span>
      )}
      <div className="title-briefcase__copy">
        <h3>
          <TitleLink to={to}>{holder ? holder.name : "Unclaimed"}</TitleLink>
        </h3>
        <small>
          {title.name}
          {holder && " · can cash in any time"}
        </small>
      </div>
      {holder && (
        <span className="title-briefcase__weeks">
          <b>{weeks}</b>
          <small>{weeks === 1 ? "week" : "weeks"}</small>
        </span>
      )}
    </article>
  );
}
