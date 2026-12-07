import { useId, useState } from "react";
import type { CSSProperties } from "react";
import { Link } from "react-router-dom";
import { Eye } from "lucide-react";

import type { MyGmCareerSummary } from "../../types/mygm.types";
import { myGmCareerPath } from "../../routes/mygmPaths";
import { readableInk, seasonWeek, validBrandColor } from "../../rules/brandColor";

import "./MyGmCareerCard.scss";

interface MyGmCareerCardProps {
  career: MyGmCareerSummary;
  index?: number;
  onOverview: (career: MyGmCareerSummary) => void;
}

const startedFormat = new Intl.DateTimeFormat("en-US", { month: "short", year: "numeric" });

// One scene card per career, with its brand logo and background tinted with its own colour
// (STYLE-GUIDE §7.1, §13). Outside a career there are no GM or wrestler photos (§7.8).
export default function MyGmCareerCard({ career, index = 0, onOverview }: MyGmCareerCardProps) {
  const titleId = useId();
  const [failedLogoUrl, setFailedLogoUrl] = useState<string | null>(null);
  const [failedBackgroundUrl, setFailedBackgroundUrl] = useState<string | null>(null);

  const { season, week } = seasonWeek(career.current_tick);
  const brandColor = validBrandColor(career.brand_primary_color);
  const started = new Date(career.created_at);

  const theme = {
    "--brand": brandColor,
    "--brand-on": readableInk(brandColor),
    "--season-progress": `${(week / 50) * 100}%`,
    "--enter-delay": `${Math.min(index, 6) * 50}ms`,
  } as CSSProperties;

  const logoUrl = career.brand_logo_url !== failedLogoUrl ? career.brand_logo_url : null;
  const backgroundUrl =
    career.brand_background_url !== failedBackgroundUrl ? career.brand_background_url : null;

  return (
    <li className="career-card" style={theme}>
      <article className="career-card__scene" aria-labelledby={titleId}>
        <div className="career-card__art" aria-hidden="true">
          {backgroundUrl && (
            <img
              src={backgroundUrl}
              alt=""
              loading="lazy"
              decoding="async"
              onError={() => setFailedBackgroundUrl(backgroundUrl)}
            />
          )}
        </div>

        <div className="career-card__top">
          {logoUrl ? (
            <img
              className="career-card__logo"
              src={logoUrl}
              alt={career.brand_name || "Career brand"}
              loading="lazy"
              decoding="async"
              onError={() => setFailedLogoUrl(logoUrl)}
            />
          ) : (
            <span className="career-card__logo-text">{career.brand_name || "MyGM"}</span>
          )}

          <span className="career-card__pill">
            S{season} · W{week}
          </span>
        </div>

        <div className="career-card__body">
          <span className="career-card__kick">{career.brand_name || "MyGM career"}</span>

          <h3 id={titleId}>{career.name}</h3>

          <p className="career-card__meta">
            <span>GM {career.manager_name || "not assigned"}</span>
            {!Number.isNaN(started.getTime()) && <span>Started {startedFormat.format(started)}</span>}
          </p>

          <div className="career-card__season">
            <span>
              Season {season} · Week {week} of 50
            </span>
            <i aria-hidden="true" />
          </div>

          <div className="career-card__actions">
            <Link
              className="career-card__continue cut-s"
              to={myGmCareerPath(career.slug)}
              aria-label={`Continue ${career.name}, season ${season}, week ${week}`}
            >
              Continue <span aria-hidden="true">›</span>
            </Link>

            <button
              className="career-card__preview"
              type="button"
              aria-haspopup="dialog"
              aria-label={`Preview ${career.name}`}
              onClick={() => onOverview(career)}
            >
              <Eye size={17} aria-hidden="true" />
              Preview
            </button>
          </div>
        </div>
      </article>
    </li>
  );
}
