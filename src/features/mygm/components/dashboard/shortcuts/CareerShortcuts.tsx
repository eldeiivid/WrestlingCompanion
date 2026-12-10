import { useMyGmCareerPath } from "../../../hooks/useMyGmCareerPath";
import { useId } from "react";
import { Link } from "react-router-dom";
import { CalendarDays, History, Users } from "lucide-react";
import type { LucideIcon } from "lucide-react";

import "./CareerShortcuts.scss";

interface CareerShortcut {
  id: string;
  label: string;
  description: string;
  path: string;
  icon: LucideIcon;
}

const shortcuts: CareerShortcut[] = [
  {
    id: "booking",
    label: "Booking",
    description: "Prepare your next show.",
    path: "booking",
    icon: CalendarDays,
  },
  {
    id: "roster",
    label: "Roster",
    description: "Manage your wrestlers.",
    path: "roster",
    icon: Users,
  },
  {
    id: "history",
    label: "Show history",
    description: "Revisit your results.",
    path: "history",
    icon: History,
  },
];

// Dashboard · Shortcuts (STYLE-GUIDE §7 · c-dashboard.html)
export default function CareerShortcuts() {
  const careerPath = useMyGmCareerPath();
  const headingId = useId();

  return (
    <section className="career-shortcuts" aria-labelledby={headingId}>
      <header className="career-shortcuts__head">
        <h2 id={headingId}>Shortcuts</h2>
      </header>

      <ul className="career-shortcuts__list">
        {shortcuts.map((shortcut) => {
          const Icon = shortcut.icon;
          return (
            <li key={shortcut.id}>
              <Link
                className="career-shortcuts__link"
                to={`${careerPath}/${shortcut.path}`}
              >
                <Icon size={30} strokeWidth={1.6} aria-hidden="true" />
                <span>
                  <b>{shortcut.label}</b>
                  <small>{shortcut.description}</small>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
