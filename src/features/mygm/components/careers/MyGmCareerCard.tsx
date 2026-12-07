import { useState } from "react";
import type { CSSProperties } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Gamepad2 } from "lucide-react";

import type { MyGmCareerSummary } from "../../types/mygm.types";
import { myGmCareerPath } from "../../routes/mygmPaths";
import arenaBackground from "../../../../assets/backgrounds/news-arena.png";

import "./MyGmCareerCard.scss";

interface MyGmCareerCardProps {
  career: MyGmCareerSummary;
  index?: number;
  onOverview: (career: MyGmCareerSummary) => void;
}

type CareerCardTheme = CSSProperties & {
  "--card-brand": string;
  "--card-tint": string;
  "--card-enter-delay": string;
  "--card-arena": string;
};

export default function MyGmCareerCard({
  career,
  index = 0,
  onOverview,
}: MyGmCareerCardProps) {
  const [failedLogoUrl, setFailedLogoUrl] = useState<string | null>(null);

  const [failedBackgroundUrl, setFailedBackgroundUrl] = useState<string | null>(
    null,
  );

  const [failedManagerUrl, setFailedManagerUrl] = useState<string | null>(null);

  const season = Math.floor((career.current_tick - 1) / 50) + 1;
  const week = ((career.current_tick - 1) % 50) + 1;

  const brandColor =
    career.brand_primary_color &&
    /^#[0-9a-f]{6}$/i.test(career.brand_primary_color)
      ? career.brand_primary_color
      : "#C99A4E";

  const theme: CareerCardTheme = {
    "--card-brand": brandColor,
    "--card-tint": `${brandColor}24`,
    "--card-enter-delay": `${Math.min(index, 5) * 45}ms`,
    "--card-arena": `url("${arenaBackground}")`,
  };

  const showLogo =
    career.brand_logo_url !== null && career.brand_logo_url !== failedLogoUrl;

  const showBackground =
    career.brand_background_url !== null &&
    career.brand_background_url !== failedBackgroundUrl;

  const showManager =
    career.manager_image_url !== null &&
    career.manager_image_url !== failedManagerUrl;

  return (
    <li className="mygm-career-card" style={theme}>
      <article className="mygm-career-card__surface">
        <div className="mygm-career-card__visual">
          {showBackground && career.brand_background_url && (
            <img
              className="mygm-career-card__background"
              src={career.brand_background_url}
              alt=""
              loading="lazy"
              aria-hidden="true"
              onError={() =>
                setFailedBackgroundUrl(career.brand_background_url)
              }
            />
          )}

          <div className="mygm-career-card__brand">
            {showLogo && career.brand_logo_url ? (
              <img
                className="mygm-career-card__logo"
                src={career.brand_logo_url}
                alt={career.brand_name || "Career brand"}
                loading="lazy"
                onError={() => setFailedLogoUrl(career.brand_logo_url)}
              />
            ) : (
              <>
                <Gamepad2 size={36} aria-hidden="true" />
                <span>{career.brand_name || "MyGM career"}</span>
              </>
            )}
          </div>

          {showManager && career.manager_image_url && (
            <div className="mygm-career-card__portrait" aria-hidden="true">
              <img
                src={career.manager_image_url}
                alt=""
                loading="lazy"
                onError={() => setFailedManagerUrl(career.manager_image_url)}
              />
            </div>
          )}
        </div>

        <div className="mygm-career-card__body">
          <h3>{career.name}</h3>

          <div className="mygm-career-card__period">
            <span>Season {season}</span>

            <span>
              <strong>Week {week}</strong>
            </span>
          </div>

          <div className="mygm-career-card__footer">
            <button type="button" className="mygm-career-card__overview" aria-label={`Career overview for ${career.name}`} aria-haspopup="dialog" onClick={() => onOverview(career)}>Career overview</button>
            <Link className="mygm-career-card__continue" to={myGmCareerPath(career.slug)} aria-label={`Continue ${career.name}, season ${season}, week ${week}`}>Continue career <ArrowRight size={20} aria-hidden="true" /></Link>
          </div>
        </div>
      </article>
    </li>
  );
}
