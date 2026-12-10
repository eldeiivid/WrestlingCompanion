import { Check, UserRound } from "lucide-react";

import CareerSetupArtwork from "../career-setup/CareerSetupArtwork";
import type { MarketCategory } from "../../types/market/market.types";
import type { SeasonCandidateChampionship } from "../../types/season-draft/seasonDraft.types";

import "./SeasonPickCard.scss";

export interface SeasonPickWrestler {
  name: string;
  image_url: string | null;
  gender: "male" | "female";
  primary_class: string | null;
  mic_skill: number | null;
  in_ring_skill: number | null;
  mygm_category: MarketCategory | null;
}

interface SeasonPickCardProps {
  wrestler: SeasonPickWrestler;
  isSelected: boolean;
  /** "Retain" or "Draft": the card says "Retained" or "Drafted" once picked */
  action: "Retain" | "Draft";
  championships?: SeasonCandidateChampionship[];
  lastSeason?: boolean;
  disabled?: boolean;
  onToggle: () => void;
}

const categoryLabels: Record<MarketCategory, string> = {
  active: "Active",
  legend: "Legend",
  local: "Local",
};

function titleLabel(title: SeasonCandidateChampionship) {
  if (title.category === "mitb") return "Briefcase";
  if (title.category === "tag_team") return "Tag champ";
  return "Champion";
}

// Season change pick (c-season.html): the market card, tapped to keep or draft a wrestler.
// The whole card is one toggle button; the show colour marks the picked ones.
export default function SeasonPickCard({
  wrestler,
  isSelected,
  action,
  championships = [],
  lastSeason = false,
  disabled = false,
  onToggle,
}: SeasonPickCardProps) {
  const initials = wrestler.name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0] ?? "")
    .join("");
  const category = wrestler.mygm_category;

  return (
    <button
      className="season-pick"
      type="button"
      aria-pressed={isSelected}
      aria-label={`${wrestler.name}${championships.length > 0 ? ", champion" : ""}`}
      disabled={disabled}
      onClick={onToggle}
    >
      <span className="season-pick__photo" aria-hidden="true">
        <CareerSetupArtwork
          src={wrestler.image_url}
          fallback={
            initials ? (
              <span className="season-pick__initials">{initials}</span>
            ) : (
              <UserRound size={56} strokeWidth={1.2} />
            )
          }
        />
      </span>

      <span className="season-pick__tags">
        {championships.map((title) => (
          <span key={title.id} className="season-pick__tag is-title">
            {title.image_url && <img src={title.image_url} alt="" />}
            {titleLabel(title)}
          </span>
        ))}
        {category && category !== "active" && (
          <span className="season-pick__tag">{categoryLabels[category]}</span>
        )}
        {lastSeason && <span className="season-pick__tag">Last season</span>}
      </span>

      <span className="season-pick__tick" aria-hidden="true">
        <Check size={18} strokeWidth={3} />
      </span>

      <h3>{wrestler.name}</h3>
      <span className="season-pick__meta">
        {wrestler.primary_class?.trim() || "Class not recorded"}
        {" · "}
        {wrestler.gender === "male" ? "Male" : "Female"}
      </span>

      <span className="season-pick__stats">
        <span>
          <small>Mic</small>
          <b>{wrestler.mic_skill === null ? "—" : `${wrestler.mic_skill} / 5`}</b>
        </span>
        <span>
          <small>Ring</small>
          <b>{wrestler.in_ring_skill ?? "—"}</b>
        </span>
      </span>

      <span className="season-pick__action" aria-hidden="true">
        {isSelected && <Check size={16} strokeWidth={3} />}
        {isSelected ? `${action}ed` : action}
      </span>
    </button>
  );
}
