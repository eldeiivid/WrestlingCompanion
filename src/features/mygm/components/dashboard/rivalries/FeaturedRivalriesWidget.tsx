import { useId, useState } from "react";
import { Link } from "react-router-dom";
import { Swords } from "lucide-react";

import { useMyGmCareerPath } from "../../../hooks/useMyGmCareerPath";
import type {
  FeaturedRivalriesData,
  FeaturedRivalry,
  RivalryKind,
  RivalryMember,
} from "../../../types/rivalries/rivalries.types";
import CareerSetupArtwork from "../../career-setup/CareerSetupArtwork";
import RivalryDetailModal from "./RivalryDetailModal";
import RivalryLevelMeter from "./RivalryLevelMeter";

import "./FeaturedRivalriesWidget.scss";

interface FeaturedRivalriesWidgetProps {
  careerId: string;
  // Loaded once by the dashboard (the hero uses the top rivalry too)
  rivalries: {
    data: FeaturedRivalriesData | null;
    isLoading: boolean;
    errorMessage: string;
    retry: () => void;
  };
}

const kindLabels: Record<RivalryKind, string> = {
  singles: "Singles",
  tag_team: "Tag team",
  stable: "Stable",
};

function sideOf(rivalry: FeaturedRivalry, side: 1 | 2): RivalryMember[] {
  return rivalry.members.filter((member) => member.side === side);
}

function getRivalryName(rivalry: FeaturedRivalry): string {
  const customName = rivalry.name?.trim();
  if (customName) return customName;
  const first = sideOf(rivalry, 1)
    .map((member) => member.name)
    .join(" & ");
  const second = sideOf(rivalry, 2)
    .map((member) => member.name)
    .join(" & ");
  return first && second ? `${first} vs ${second}` : "Rivalry";
}

// Dashboard · Rivalries (STYLE-GUIDE §7 · c-dashboard.html). Each card opens the rivalry detail.
export default function FeaturedRivalriesWidget({
  careerId,
  rivalries,
}: FeaturedRivalriesWidgetProps) {
  const careerPath = useMyGmCareerPath();
  const headingId = useId();
  const [selectedFeudId, setSelectedFeudId] = useState<string | null>(null);
  const { data, isLoading, errorMessage, retry } = rivalries;

  return (
    <section
      className="featured-rivalries"
      aria-labelledby={headingId}
      aria-busy={isLoading}
    >
      <header className="featured-rivalries__head">
        <h2 id={headingId}>Rivalries</h2>
        {data && <span>{data.total_active} active</span>}
        <Link
          className="featured-rivalries__more"
          to={`${careerPath}/rivalries`}
        >
          All rivalries ›
        </Link>
      </header>

      {isLoading ? (
        <div className="featured-rivalries__grid">
          <span className="featured-rivalries__skeleton is-lead" />
          <span className="featured-rivalries__skeleton" />
          <span className="featured-rivalries__skeleton" />
          <p className="featured-rivalries__sr" role="status">
            Loading rivalries…
          </p>
        </div>
      ) : errorMessage ? (
        <div className="featured-rivalries__state">
          <p role="alert">{errorMessage}</p>
          <button type="button" onClick={retry}>
            Try again
          </button>
        </div>
      ) : !data || data.items.length === 0 ? (
        <div className="featured-rivalries__empty">
          <Swords size={28} aria-hidden="true" />
          <div>
            <h3>Every great story needs a rival.</h3>
            <p>
              Record a new rivalry in your show results to start tracking its
              progress.
            </p>
          </div>
        </div>
      ) : (
        <ul
          className="featured-rivalries__grid"
          aria-label="Featured active rivalries"
        >
          {data.items.map((rivalry, index) => {
            const name = getRivalryName(rivalry);
            const faces = [sideOf(rivalry, 1), sideOf(rivalry, 2)].map(
              (members) =>
                members.find((member) => member.image_url) ?? members[0],
            );
            const lead = index === 0;
            const max = rivalry.level === 4;

            return (
              <li key={rivalry.id} className={lead ? "is-lead" : undefined}>
                <button
                  type="button"
                  className="featured-rivalries__card"
                  aria-haspopup="dialog"
                  aria-label={`View rivalry: ${name}`}
                  onClick={() => setSelectedFeudId(rivalry.id)}
                >
                  <span
                    className="featured-rivalries__photos"
                    aria-hidden="true"
                  >
                    {faces.map((face, side) => (
                      <span key={side} className="featured-rivalries__ph">
                        {face && (
                          <CareerSetupArtwork
                            src={face.image_url}
                            fallback={null}
                          />
                        )}
                      </span>
                    ))}
                  </span>
                  <span className="featured-rivalries__vs" aria-hidden="true" />

                  <span
                    className={`featured-rivalries__pill${max ? " is-hot" : ""}`}
                  >
                    {max
                      ? "Max level · ready for a finale"
                      : kindLabels[rivalry.kind]}
                  </span>
                  <h3>{name}</h3>
                  <RivalryLevelMeter level={rivalry.level} />
                  <span className="featured-rivalries__meta">
                    {max ? `${kindLabels[rivalry.kind]} · ` : ""}Level{" "}
                    {rivalry.level} / 4 · {rivalry.weeks_active}{" "}
                    {rivalry.weeks_active === 1 ? "week" : "weeks"}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}

      <RivalryDetailModal
        careerId={careerId}
        feudId={selectedFeudId}
        onClose={() => setSelectedFeudId(null)}
      />
    </section>
  );
}
