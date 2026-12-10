import { useId, useState } from "react";
import { Trash2 } from "lucide-react";

import DeleteCareerModal from "./DeleteCareerModal";

import type { DeleteCareerResult } from "../../types/settings/careerSettings.types";

interface Props {
  careerId: string;
  careerName: string;
  brandLogoUrl: string | null;
  onDeleted: (result: DeleteCareerResult) => void;
}

// Danger zone (c-settings.html §4): the only way out of a save, behind the delete dialog
export default function CareerDangerZone({
  careerId,
  careerName,
  brandLogoUrl,
  onDeleted,
}: Props) {
  const headingId = useId();
  const [isOpen, setIsOpen] = useState(false);

  return (
    <section className="settings-danger" aria-labelledby={headingId}>
      <div className="settings-screen__shelf-head">
        <h2 id={headingId}>Danger zone</h2>
      </div>

      <div className="settings-danger__box">
        <div className="settings-danger__text">
          <b>Delete this career</b>
          <p>
            Removes the save and everything it has on the record. It can&apos;t
            be undone.
          </p>
        </div>

        <button
          className="settings-danger__button"
          type="button"
          aria-haspopup="dialog"
          onClick={() => setIsOpen(true)}
        >
          <Trash2 size={17} aria-hidden="true" />
          Delete career
        </button>
      </div>

      {isOpen && (
        <DeleteCareerModal
          key={`delete:${careerId}:${careerName}`}
          careerId={careerId}
          careerName={careerName}
          brandLogoUrl={brandLogoUrl}
          onClose={() => setIsOpen(false)}
          onDeleted={(result) => {
            setIsOpen(false);
            onDeleted(result);
          }}
        />
      )}
    </section>
  );
}
