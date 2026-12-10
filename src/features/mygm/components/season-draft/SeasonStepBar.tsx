import type { ReactNode } from "react";
import { LoaderCircle } from "lucide-react";

import "./SeasonStepBar.scss";

interface SeasonStepBarProps {
  status: ReactNode;
  retainedCount: number;
  draftedCount: number;
  backLabel?: string;
  nextLabel: string;
  /** Shorter label for the phone dock, where the roster count takes the room */
  dockLabel: string;
  disabled?: boolean;
  busy?: boolean;
  onBack?: () => void;
  onNext: () => void;
}

// Step footer (c-season.html): status, back and next under the step; on phones it becomes the
// dock on the bottom edge with the Season roster count, since the tab bar is hidden.
export default function SeasonStepBar({
  status,
  retainedCount,
  draftedCount,
  backLabel,
  nextLabel,
  dockLabel,
  disabled = false,
  busy = false,
  onBack,
  onNext,
}: SeasonStepBarProps) {
  return (
    <div className="season-bar">
      <span className="season-bar__status">{status}</span>

      <span className="season-bar__roster" aria-hidden="true">
        <b>{retainedCount + draftedCount} on the roster</b>
        {retainedCount} retained · {draftedCount} drafted
      </span>

      <span className="season-bar__actions">
        {backLabel && onBack && (
          <button
            className="season-bar__back"
            type="button"
            disabled={busy}
            onClick={onBack}
          >
            {backLabel}
          </button>
        )}
        <button
          className="season-bar__next"
          type="button"
          disabled={disabled || busy}
          onClick={onNext}
        >
          {busy && (
            <LoaderCircle
              className="season-bar__spinner"
              size={17}
              aria-hidden="true"
            />
          )}
          <span className="season-bar__long">{busy ? "Saving…" : nextLabel}</span>
          <span className="season-bar__short">{busy ? "Saving…" : dockLabel}</span>
          {!busy && <span aria-hidden="true">›</span>}
        </button>
      </span>
    </div>
  );
}
