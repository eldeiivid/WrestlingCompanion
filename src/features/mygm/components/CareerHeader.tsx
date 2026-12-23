import { useState } from "react";
import { Link, NavLink } from "react-router-dom";
import { ChevronLeft, Gamepad2, Settings2 } from "lucide-react";

import brandSymbol from "../../../assets/brand/symbol-satin-gold.svg";
import type { MyGmCareerDetails } from "../types/mygm.types";

import "./CareerHeader.scss";

interface CareerHeaderProps {
  career: MyGmCareerDetails;
  careerPath: string;
  /** Season change: the career is on hold until the draft is confirmed, so only the way out shows */
  onHold?: boolean;
}

// Desktop game-menu sections (STYLE-GUIDE §8.1). Booking is the CTA; Budget and Fans live in the HUD.
const sections = [
  { label: "Home", path: "" },
  { label: "Roster", path: "roster" },
  { label: "Market", path: "market" },
  { label: "Titles", path: "titles" },
  { label: "Rivalries", path: "rivalries" },
  { label: "News", path: "news" },
  { label: "History", path: "history" },
  { label: "Records", path: "record-book" },
];

const moneyFormatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

const compactMoneyFormatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  notation: "compact",
  maximumFractionDigits: 1,
});

const fansFormatter = new Intl.NumberFormat("en-US");

export default function CareerHeader({ career, careerPath, onHold = false }: CareerHeaderProps) {
  const [failedLogoUrl, setFailedLogoUrl] = useState<string | null>(null);
  const season = Math.floor((career.current_tick - 1) / 50) + 1;
  const week = ((career.current_tick - 1) % 50) + 1;

  const showLogo = career.brand_logo_url !== null && career.brand_logo_url !== failedLogoUrl;
  const budget = career.finances_enabled ? BigInt(career.budget_total) : null;
  const fans = career.fans_enabled ? BigInt(career.fans_total) : null;
  const fullBudget = budget !== null ? moneyFormatter.format(budget) : "";
  const fullFans = fans !== null ? fansFormatter.format(fans) : "";

  const pathFor = (path: string) => (path ? `${careerPath}/${path}` : careerPath);

  const logo =
    showLogo && career.brand_logo_url ? (
      <img
        className="career-top__logo"
        src={career.brand_logo_url}
        alt=""
        onError={() => setFailedLogoUrl(career.brand_logo_url)}
      />
    ) : (
      <Gamepad2 className="career-top__logo-fallback" size={26} aria-hidden="true" />
    );

  if (onHold) {
    return (
      <header className="career-top is-on-hold" aria-label="Career">
        <div className="career-top__inner">
          <div className="career-top__career">
            <Link className="career-top__home" to="/mygm" aria-label="Back to your careers" title="Back to your careers">
              <img src={brandSymbol} alt="" width={30} height={30} />
            </Link>
            <span className="career-top__brand">
              {logo}
              <span className="career-top__who">
                <b>Season change</b>
                <span title={career.name}>{career.name}</span>
              </span>
            </span>
          </div>

          <Link className="career-top__out" to="/mygm" aria-label="Back to careers">
            <ChevronLeft size={18} aria-hidden="true" />
            <span>Back to careers</span>
          </Link>
        </div>
      </header>
    );
  }

  return (
    <header className="career-top" aria-label="Career">
      <div className="career-top__inner">
        <div className="career-top__career">
          <Link className="career-top__home" to="/mygm" aria-label="Back to your careers" title="Back to your careers">
            <img src={brandSymbol} alt="" width={30} height={30} />
          </Link>

          <Link className="career-top__brand" to={careerPath} aria-label={`${career.name} dashboard`}>
            {logo}

            <span className="career-top__who">
              <b title={career.name}>{career.name}</b>
              <span>
                Season {season} · Week {week}
              </span>
            </span>
          </Link>
        </div>

        <nav className="career-top__nav" aria-label="Career sections">
          {sections.map((section) => (
            <NavLink key={section.path} to={pathFor(section.path)} end={section.path === ""}>
              {section.label}
            </NavLink>
          ))}
        </nav>

        {(budget !== null || fans !== null) && (
          <dl className="career-top__hud" aria-label="Career resources">
            {budget !== null && (
              <div>
                <dt>Budget</dt>
                <dd>
                  <Link to={`${careerPath}/budget`} title={fullBudget} aria-label={`Budget: ${fullBudget}`}>
                    {fullBudget}
                  </Link>
                </dd>
              </div>
            )}

            {fans !== null && (
              <div className="career-top__hud-optional">
                <dt>Fans</dt>
                <dd>
                  <Link to={`${careerPath}/fans`} title={fullFans} aria-label={`Fans: ${fullFans}`}>
                    {fullFans}
                  </Link>
                </dd>
              </div>
            )}
          </dl>
        )}

        <NavLink
          className="career-top__gear"
          to={`${careerPath}/settings`}
          aria-label="Career settings"
          title="Career settings"
        >
          <Settings2 size={20} aria-hidden="true" />
        </NavLink>

        <Link className="career-top__cta cut-s" to={`${careerPath}/booking`}>
          Book show <span aria-hidden="true">›</span>
        </Link>

        {/* Phone: compact HUD chips; sections live in the bottom tab bar */}
        <div className="career-top__chips">
          {budget !== null && (
            <Link to={`${careerPath}/budget`} className="career-top__chip" aria-label={`Budget: ${fullBudget}`}>
              {compactMoneyFormatter.format(budget)}
            </Link>
          )}
          <span className="career-top__chip" aria-label={`Season ${season}, week ${week}`}>
            S{season} · W{week}
          </span>
        </div>
      </div>
    </header>
  );
}
