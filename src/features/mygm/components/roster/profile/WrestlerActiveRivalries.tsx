import { useId, useState } from "react";

import type {
  FeaturedRivalry,
  RivalryKind,
  RivalryMember,
} from "../../../types/rivalries/rivalries.types";
import CareerSetupArtwork from "../../career-setup/CareerSetupArtwork";
import RivalryDetailModal from "../../dashboard/rivalries/RivalryDetailModal";
import RivalryLevelMeter from "../../dashboard/rivalries/RivalryLevelMeter";
import { formatShortTick, plural } from "./profileFormat";

import "./WrestlerActiveRivalries.scss";

interface WrestlerActiveRivalriesProps {
  careerId: string;
  rivalries: FeaturedRivalry[];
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

// Wrestler profile · rivalries (c-wrestler-profile.html §5): scene cards like the dashboard's,
// each opening the rivalry detail.
export default function WrestlerActiveRivalries({
  careerId,
  rivalries,
}: WrestlerActiveRivalriesProps) {
  const headingId = useId();
  const [selectedFeudId, setSelectedFeudId] = useState<string | null>(null);

  return (
    <section className="wrestler-rivalries" aria-labelledby={headingId}>
      <header className="wrestler-rivalries__head">
        <h2 id={headingId}>Rivalries</h2>
        <span>{rivalries.length} active</span>
      </header>

      {rivalries.length === 0 ? (
        <p className="wrestler-rivalries__empty">No active rivalries.</p>
      ) : (
        <ul className="wrestler-rivalries__list">
          {rivalries.map((rivalry) => {
            const name = getRivalryName(rivalry);
            const faces = [sideOf(rivalry, 1), sideOf(rivalry, 2)].map(
              (members) =>
                members.find((member) => member.image_url) ?? members[0],
            );
            const max = rivalry.level === 4;
            const startTick =
              (rivalry.started_season - 1) * 50 + rivalry.started_week;

            return (
              <li key={rivalry.id}>
                <button
                  type="button"
                  className="wrestler-rivalries__card"
                  aria-haspopup="dialog"
                  aria-label={`View rivalry: ${name}`}
                  onClick={() => setSelectedFeudId(rivalry.id)}
                >
                  <span
                    className="wrestler-rivalries__photos"
                    aria-hidden="true"
                  >
                    {faces.map((face, side) => (
                      <span key={side} className="wrestler-rivalries__ph">
                        {face && (
                          <CareerSetupArtwork
                            src={face.image_url}
                            fallback={null}
                          />
                        )}
                      </span>
                    ))}
                  </span>
                  <span className="wrestler-rivalries__vs" aria-hidden="true" />

                  <span
                    className={`wrestler-rivalries__pill${max ? " is-hot" : ""}`}
                  >
                    {max
                      ? "Max level · ready for a finale"
                      : kindLabels[rivalry.kind]}
                  </span>
                  <h3>{name}</h3>
                  <RivalryLevelMeter level={rivalry.level} />
                  <span className="wrestler-rivalries__meta">
                    Level {rivalry.level} / 4 ·{" "}
                    {plural(rivalry.weeks_active, "week")} · since{" "}
                    {formatShortTick(startTick)}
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
