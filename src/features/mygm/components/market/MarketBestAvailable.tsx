import { useId } from "react";
import { Link } from "react-router-dom";
import { UserRound } from "lucide-react";

import { useMyGmCareerPath } from "../../hooks/useMyGmCareerPath";
import type { MarketWrestler } from "../../types/market/market.types";
import CareerSetupArtwork from "../career-setup/CareerSetupArtwork";
import { marketProfilePath } from "./marketOptions";

import "./MarketBestAvailable.scss";

interface MarketBestAvailableProps {
  // null while loading
  items: MarketWrestler[] | null;
  onSign: (wrestler: MarketWrestler) => void;
}

const SIZE = 3;

// Best available (c-market.html §2): the free agents with the highest ring level, read from the
// market itself (useMarketBestAvailable). Hidden when it cannot load; the full list still works.
export default function MarketBestAvailable({
  items,
  onSign,
}: MarketBestAvailableProps) {
  const careerPath = useMyGmCareerPath();
  const headingId = useId();
  if (items && items.length === 0) return null;

  return (
    <section
      className="market-best"
      aria-labelledby={headingId}
      aria-busy={items === null}
    >
      <header className="market-best__head">
        <h2 id={headingId}>Best available</h2>
        <span>Highest ring level on the market right now</span>
      </header>

      <ol className="market-best__row">
        {items === null
          ? Array.from({ length: SIZE }, (_, index) => (
              <li
                key={index}
                className="market-best__skeleton"
                aria-hidden="true"
              />
            ))
          : items.map((wrestler, index) => {
              const profilePath = marketProfilePath(careerPath, wrestler);
              const primaryClass = wrestler.primary_class?.trim();

              return (
                <li key={wrestler.market_key} className="market-best__card">
                  <span className="market-best__photo" aria-hidden="true">
                    <CareerSetupArtwork
                      src={wrestler.image_url}
                      fallback={<UserRound size={64} strokeWidth={1.2} />}
                    />
                  </span>
                  <span className="market-best__rank" aria-hidden="true">
                    {index + 1}
                  </span>
                  <span className="market-best__kick">
                    {wrestler.role === "face" ? "Face" : "Heel"}
                    {" · "}
                    {wrestler.gender === "male" ? "Male" : "Female"}
                    {primaryClass && <span> · {primaryClass}</span>}
                  </span>
                  <h3>
                    {profilePath ? (
                      <Link to={profilePath}>{wrestler.name}</Link>
                    ) : (
                      wrestler.name
                    )}
                  </h3>
                  <span className="market-best__ring">
                    <b>{wrestler.in_ring_skill ?? "—"}</b>
                    <small>Ring level</small>
                  </span>
                  <button
                    className="market-best__sign"
                    type="button"
                    aria-haspopup="dialog"
                    aria-label={`Sign ${wrestler.name}`}
                    onClick={() => onSign(wrestler)}
                  >
                    Sign
                  </button>
                </li>
              );
            })}
      </ol>
    </section>
  );
}
