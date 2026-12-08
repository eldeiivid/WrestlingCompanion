import { useEffect, useId, useRef } from "react";
import { EllipsisVertical, Pencil, Trash2, Trophy } from "lucide-react";

import type { RivalryListItem } from "../../types/rivalries/rivalries.types";

interface RivalryActionsMenuProps {
  rivalry: RivalryListItem;
  name: string;
  onEdit: () => void;
  onFinish: () => void;
  onDelete: () => void;
}

// The ⋮ on the corner of a rivalry card: edit (not stables), finish (active only) and delete
export default function RivalryActionsMenu({
  rivalry,
  name,
  onEdit,
  onFinish,
  onDelete,
}: RivalryActionsMenuProps) {
  const detailsRef = useRef<HTMLDetailsElement>(null);
  const panelId = useId();

  useEffect(() => {
    function dismiss(event: Event) {
      const details = detailsRef.current;
      if (
        details?.open &&
        event.target instanceof Node &&
        !details.contains(event.target)
      ) {
        details.open = false;
      }
    }
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("focusin", dismiss);
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("focusin", dismiss);
    };
  }, []);

  function choose(action: () => void) {
    const details = detailsRef.current;
    if (details) {
      details.open = false;
      details.querySelector("summary")?.focus();
    }
    action();
  }

  return (
    <details
      ref={detailsRef}
      className="rivalry-card__menu"
      onKeyDown={(event) => {
        if (event.key === "Escape" && detailsRef.current?.open) {
          event.preventDefault();
          event.stopPropagation();
          detailsRef.current.open = false;
          detailsRef.current.querySelector("summary")?.focus();
        }
      }}
    >
      <summary aria-label={`Actions for ${name}`} aria-controls={panelId}>
        <EllipsisVertical size={19} aria-hidden="true" />
      </summary>
      <div id={panelId} role="group" aria-label={`Rivalry actions: ${name}`}>
        {rivalry.kind !== "stable" && (
          <button
            type="button"
            aria-haspopup="dialog"
            onClick={() => choose(onEdit)}
          >
            <Pencil size={16} aria-hidden="true" /> Edit rivalry
          </button>
        )}
        {rivalry.status === "active" && (
          <button
            type="button"
            aria-haspopup="dialog"
            onClick={() => choose(onFinish)}
          >
            <Trophy size={16} aria-hidden="true" /> Finish rivalry
          </button>
        )}
        <button
          className="is-danger"
          type="button"
          aria-haspopup="dialog"
          onClick={() => choose(onDelete)}
        >
          <Trash2 size={16} aria-hidden="true" /> Delete rivalry
        </button>
      </div>
    </details>
  );
}
