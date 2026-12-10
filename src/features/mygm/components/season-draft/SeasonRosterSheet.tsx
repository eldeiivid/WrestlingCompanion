import { CircleAlert, Save } from "lucide-react";

import CareerSetupArtwork from "../career-setup/CareerSetupArtwork";

import "./SeasonRosterSheet.scss";

export interface SeasonSheetPerson {
  key: string;
  name: string;
  image_url: string | null;
  isDraft: boolean;
}

interface SeasonRosterSheetProps {
  season: number;
  people: SeasonSheetPerson[];
  retainedCount: number;
  draftedCount: number;
  hasUnsaved: boolean;
}

const MAX_FACES = 23;

// The Season roster beside the step on wide screens (c-season.html): counts, faces and whether
// the picks are saved. Phones get the same count in the step dock instead.
export default function SeasonRosterSheet({
  season,
  people,
  retainedCount,
  draftedCount,
  hasUnsaved,
}: SeasonRosterSheetProps) {
  const shown = people.slice(0, MAX_FACES);
  const hidden = retainedCount + draftedCount - shown.length;

  return (
    <aside className="season-sheet" aria-label={`Season ${season} roster`}>
      <div className="season-sheet__panel">
        <h3>Season {season} roster</h3>
        <dl className="season-sheet__split">
          <div>
            <dt>Retained</dt>
            <dd>{retainedCount}</dd>
          </div>
          <div>
            <dt>Drafted</dt>
            <dd>{draftedCount}</dd>
          </div>
        </dl>
        {retainedCount + draftedCount > 0 ? (
          <ul className="season-sheet__faces" aria-label="Wrestlers on the roster">
            {shown.map((person) => (
              <li
                key={person.key}
                className={person.isDraft ? "is-new" : undefined}
                title={person.name}
              >
                <CareerSetupArtwork
                  src={person.image_url}
                  fallback={
                    <span aria-hidden="true">
                      {person.name
                        .split(/\s+/)
                        .slice(0, 2)
                        .map((part) => part[0] ?? "")
                        .join("")}
                    </span>
                  }
                />
                <span className="season-sheet__sr">{person.name}</span>
              </li>
            ))}
            {hidden > 0 && <li className="season-sheet__more">+{hidden}</li>}
          </ul>
        ) : (
          <p className="season-sheet__note">Nobody yet.</p>
        )}
        {draftedCount > 0 && (
          <p className="season-sheet__note">Drafted wrestlers carry a mark under their face.</p>
        )}
      </div>

      <p className={`season-sheet__saved${hasUnsaved ? " is-unsaved" : ""}`}>
        {hasUnsaved ? (
          <>
            <CircleAlert size={15} aria-hidden="true" />
            Not saved yet: the step&apos;s Save button keeps these picks.
          </>
        ) : (
          <>
            <Save size={15} aria-hidden="true" />
            Saved · you can leave and come back. Nothing changes until you confirm.
          </>
        )}
      </p>
    </aside>
  );
}
