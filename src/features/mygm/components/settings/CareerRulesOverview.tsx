import { useId } from "react";
import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { Briefcase, Lock, Users, Wallet } from "lucide-react";

import type { CareerSettingsData } from "../../types/settings/careerSettings.types";

interface Props {
  data: CareerSettingsData;
  careerPath: string;
}

interface TrackedOption {
  key: string;
  title: string;
  enabled: boolean;
  icon: ReactNode;
  description: string;
  link: { to: string; label: string };
}

function formatDifficulty(value: string): string {
  return value
    .replace(/[_-]+/g, " ")
    .trim()
    .replace(/\b[a-z]/g, (letter) => letter.toUpperCase());
}

function formatGameVersion(value: string): string {
  return value === "wwe2k26" ? "WWE 2K26" : value;
}

// The rules chosen when the career was created (c-settings.html §3): read only, with what the app
// keeps on the record for each tracking option
export default function CareerRulesOverview({ data, careerPath }: Props) {
  const headingId = useId();
  const { career, rules } = data;

  const options: TrackedOption[] = [
    {
      key: "finances",
      title: "Finances",
      enabled: rules.finances_enabled,
      icon: <Wallet size={22} aria-hidden="true" />,
      description:
        "Your budget, card costs, show income and contract fees are on the record.",
      link: { to: `${careerPath}/budget`, label: "Budget" },
    },
    {
      key: "fans",
      title: "Fans",
      enabled: rules.fans_enabled,
      icon: <Users size={22} aria-hidden="true" />,
      description: "Fan totals are on the record after every show.",
      link: { to: `${careerPath}/fans`, label: "Fans" },
    },
    {
      key: "mitb",
      title: "Money in the Bank",
      enabled: rules.mitb_enabled,
      icon: <Briefcase size={22} aria-hidden="true" />,
      description:
        "Briefcase holders, cash-ins and their deadlines are on the record.",
      link: { to: `${careerPath}/titles`, label: "Titles" },
    },
  ];

  return (
    <section className="settings-rules" aria-labelledby={headingId}>
      <div className="settings-screen__shelf-head">
        <h2 id={headingId}>The rules</h2>
        <span>
          <Lock size={14} aria-hidden="true" />
          Chosen when the career was created
        </span>
      </div>

      <dl className="settings-rules__tiles">
        <div>
          <dt>Difficulty</dt>
          <dd>{rules.difficulty_name ?? formatDifficulty(rules.difficulty)}</dd>
        </div>
        <div>
          <dt>Season length</dt>
          <dd>{rules.weeks_per_season} weeks</dd>
        </div>
        <div>
          <dt>Game</dt>
          <dd>{formatGameVersion(career.game_version)}</dd>
        </div>
      </dl>

      <ul className="settings-rules__track">
        {options.map((option) => (
          <li key={option.key} className={option.enabled ? undefined : "is-off"}>
            <span className="settings-rules__glyph">{option.icon}</span>
            <span className="settings-rules__title">
              <b>{option.title}</b>
              <span className={`settings-rules__pill${option.enabled ? " is-on" : ""}`}>
                {option.enabled ? "Tracked" : "Off"}
              </span>
            </span>
            <p>
              {option.enabled ? option.description : "Not tracked in this career."}
            </p>
            {option.enabled && (
              <Link className="settings-rules__link" to={option.link.to}>
                {option.link.label} ›
              </Link>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
