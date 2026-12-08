import { Link } from "react-router-dom";
import { UserRound } from "lucide-react";

import { useMyGmCareerPath } from "../../hooks/useMyGmCareerPath";
import type {
  MarketCategory,
  MarketWrestler,
} from "../../types/market/market.types";
import CareerSetupArtwork from "../career-setup/CareerSetupArtwork";
import { marketProfilePath } from "./marketOptions";

import "./MarketWrestlerCard.scss";

interface MarketWrestlerCardProps {
  wrestler: MarketWrestler;
  onSign: (wrestler: MarketWrestler) => void;
}

const categoryLabels: Record<MarketCategory, string> = {
  active: "Active",
  legend: "Legend",
  local: "Local",
};

// Free agent card (c-market.html §4): the roster card with a "Free agent" tag and a Sign button.
// The name links to the profile and its ::after covers the card, so the button stays a sibling.
export default function MarketWrestlerCard({
  wrestler,
  onSign,
}: MarketWrestlerCardProps) {
  const careerPath = useMyGmCareerPath();
  const profilePath = marketProfilePath(careerPath, wrestler);

  const primaryClass = wrestler.primary_class?.trim() ?? "";
  const secondaryClass = wrestler.secondary_class?.trim() ?? "";
  const hasSecondaryClass =
    (wrestler.in_ring_skill ?? 0) >= 15 &&
    secondaryClass !== "" &&
    secondaryClass.toLowerCase() !== primaryClass.toLowerCase();
  const mic = wrestler.mic_skill;

  return (
    <article className="market-card">
      <span className="market-card__photo" aria-hidden="true">
        <CareerSetupArtwork
          src={wrestler.image_url}
          fallback={<UserRound size={56} strokeWidth={1.2} />}
        />
      </span>

      <span className="market-card__top">
        <span className="market-card__tag">Free agent</span>
        <span className="market-card__pill">
          {wrestler.mygm_category
            ? categoryLabels[wrestler.mygm_category]
            : "Uncategorized"}
        </span>
      </span>

      <span className="market-card__kick">
        {wrestler.role === "face" ? "Face" : "Heel"}
        {" · "}
        {wrestler.gender === "male" ? "Male" : "Female"}
      </span>
      <h3>
        {profilePath ? (
          <Link to={profilePath}>{wrestler.name}</Link>
        ) : (
          wrestler.name
        )}
      </h3>
      <span className="market-card__meta">
        {primaryClass || "Class not recorded"}
        {hasSecondaryClass && ` · ${secondaryClass}`}
      </span>

      <span className="market-card__stats">
        <span>
          <small>Mic</small>
          {mic === null ? (
            <b>—</b>
          ) : (
            <span
              className="market-card__mic"
              role="img"
              aria-label={`Mic skill ${mic} of 5`}
            >
              {[1, 2, 3, 4, 5].map((point) => (
                <i key={point} className={point <= mic ? "is-on" : undefined} />
              ))}
            </span>
          )}
        </span>
        <span>
          <small>Ring</small>
          <b>{wrestler.in_ring_skill ?? "—"}</b>
        </span>
      </span>

      <button
        className="market-card__sign"
        type="button"
        aria-haspopup="dialog"
        aria-label={`Sign ${wrestler.name}`}
        onClick={() => onSign(wrestler)}
      >
        Sign
      </button>
    </article>
  );
}
