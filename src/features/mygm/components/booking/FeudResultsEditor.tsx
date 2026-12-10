import { useId, useState } from "react";
import { Check, Flame, Plus } from "lucide-react";

import {
  getBookingFeudActionKey,
  getBookingFeudCandidates,
  getBookingFeudResultError,
  getBookingFeudResultsError,
  getCompatibleBookingFeuds,
  supportsBookingFeudResults,
} from "../../rules/booking/bookingFeudResultsRules";
import type { BookingSegmentSummary } from "../../types/booking/booking.types";
import type {
  BookingActiveFeud,
  BookingFeudActionDraft,
  BookingFeudSide,
} from "../../types/booking/bookingResults.types";

import "./FeudResultsEditor.scss";

interface FeudResultsEditorProps {
  segment: BookingSegmentSummary;
  feuds: BookingActiveFeud[];
  result: BookingFeudActionDraft[] | undefined;
  disabled?: boolean;
  onResultChange: (result: BookingFeudActionDraft[]) => void;
}

function sideLabel(feud: BookingActiveFeud, side: BookingFeudSide): string {
  return feud.members
    .filter((member) => member.side === side)
    .map((member) => member.name)
    .join(" & ");
}

// Rivalries of one segment (c-booking-results.html): each active rivalry here can level up or end,
// a new one can start, or nothing changed. One action per rivalry; "No rivalry changes" is explicit.
export default function FeudResultsEditor({
  segment,
  feuds,
  result,
  disabled = false,
  onResultChange,
}: FeudResultsEditorProps) {
  const labelId = useId();
  const [isStarting, setIsStarting] = useState(false);

  if (!supportsBookingFeudResults(segment)) return null;

  const actions = (result ?? []).filter((action) => action.action !== "none");
  const noChange = result !== undefined && result.length === 1 && result[0].action === "none";
  const error = result === undefined ? null : getBookingFeudResultsError(segment, result, feuds);
  const compatibleFeuds = getCompatibleBookingFeuds(segment, feuds);
  const createKeys = new Set(
    actions
      .filter((action) => action.action === "create")
      .map((action) => getBookingFeudActionKey(action, feuds))
      .filter((key): key is string => key !== null),
  );
  const candidates = getBookingFeudCandidates(segment).filter(
    (candidate) =>
      createKeys.has(candidate.key) ||
      getBookingFeudResultError(
        segment,
        { action: "create", kind: candidate.kind, members: candidate.members },
        feuds,
      ) === null,
  );
  const showCandidates = isStarting || createKeys.size > 0;

  function commit(next: BookingFeudActionDraft[]) {
    if (disabled) return;
    onResultChange(next.length ? next : [{ id: crypto.randomUUID(), action: "none" }]);
  }

  function actionFor(feudId: string) {
    return actions.find(
      (action) =>
        (action.action === "increase" || action.action === "resolve") && action.feudId === feudId,
    );
  }

  function setFeudAction(feud: BookingActiveFeud, kind: "increase" | "resolve" | null) {
    const others = actions.filter((action) => action !== actionFor(feud.id));
    if (kind === null) return commit(others);

    commit([
      ...others,
      kind === "increase"
        ? { id: crypto.randomUUID(), action: "increase", feudId: feud.id }
        : { id: crypto.randomUUID(), action: "resolve", feudId: feud.id, winningSide: null },
    ]);
  }

  function toggleCandidate(candidate: (typeof candidates)[number]) {
    const existing = actions.find(
      (action) => action.action === "create" && getBookingFeudActionKey(action, feuds) === candidate.key,
    );

    commit(
      existing
        ? actions.filter((action) => action !== existing)
        : [
            ...actions,
            {
              id: crypto.randomUUID(),
              action: "create",
              kind: candidate.kind,
              members: candidate.members,
            },
          ],
    );
  }

  return (
    <div className="feud-results" role="group" aria-labelledby={labelId}>
      <span className="feud-results__label" id={labelId}>
        Rivalries{" "}
        <small>
          {compatibleFeuds.length
            ? `${compatibleFeuds.length} active ${compatibleFeuds.length === 1 ? "rivalry" : "rivalries"} here`
            : "No active rivalry here"}
        </small>
      </span>

      <button
        className="feud-results__none"
        type="button"
        disabled={disabled}
        aria-pressed={noChange}
        onClick={() => onResultChange([{ id: crypto.randomUUID(), action: "none" }])}
      >
        {noChange && <Check size={15} aria-hidden="true" />}
        No rivalry changes
      </button>

      {compatibleFeuds.length > 0 && (
        <ul className="feud-results__list">
          {compatibleFeuds.map((feud) => {
            const action = actionFor(feud.id);
            const leveling = action?.action === "increase";

            return (
              <li key={feud.id} className="feud-results__feud">
                <div className="feud-results__row">
                  <span className="feud-results__who">
                    {sideLabel(feud, 1)}
                    <span className="feud-results__muted"> vs </span>
                    {sideLabel(feud, 2)}
                  </span>
                  <span className="feud-results__level" aria-label={`Level ${feud.level} of 4`}>
                    {[1, 2, 3, 4].map((step) => (
                      <i
                        key={step}
                        className={
                          step <= feud.level
                            ? "is-on"
                            : leveling && step === feud.level + 1
                              ? "is-next"
                              : undefined
                        }
                      />
                    ))}
                    <span>
                      Level {feud.level}
                      {leveling ? ` → ${feud.level + 1}` : ""}
                    </span>
                  </span>
                </div>
                <div className="feud-results__seg" role="group" aria-label="What happened to this rivalry">
                  <button
                    type="button"
                    disabled={disabled || feud.level >= 4}
                    aria-pressed={leveling}
                    onClick={() => setFeudAction(feud, leveling ? null : "increase")}
                  >
                    Level up
                  </button>
                  <button
                    type="button"
                    disabled={disabled}
                    aria-pressed={action?.action === "resolve"}
                    onClick={() => setFeudAction(feud, action?.action === "resolve" ? null : "resolve")}
                  >
                    It ended
                  </button>
                </div>
                {action?.action === "resolve" && (
                  <div className="feud-results__ends">
                    <span>Who won it?</span>
                    <div className="feud-results__seg" role="group" aria-label="Rivalry winner">
                      {([1, 2, null] as const).map((side) => (
                        <button
                          key={String(side)}
                          type="button"
                          disabled={disabled}
                          aria-pressed={action.winningSide === side}
                          onClick={() =>
                            commit(
                              actions.map((item) =>
                                item === action ? { ...action, winningSide: side } : item,
                              ),
                            )
                          }
                        >
                          {side === null ? "No winner" : sideLabel(feud, side)}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {candidates.length > 0 &&
        (showCandidates ? (
          <div className="feud-results__start">
            <span>Start a rivalry between</span>
            <div className="feud-results__seg">
              {candidates.map((candidate) => (
                <button
                  key={candidate.key}
                  type="button"
                  disabled={disabled}
                  aria-pressed={createKeys.has(candidate.key)}
                  onClick={() => toggleCandidate(candidate)}
                >
                  <Flame size={14} aria-hidden="true" />
                  {candidate.label}
                </button>
              ))}
            </div>
            <small>It starts at level 1 when the show closes.</small>
          </div>
        ) : (
          <button
            className="feud-results__add"
            type="button"
            disabled={disabled}
            onClick={() => setIsStarting(true)}
          >
            <Plus size={16} aria-hidden="true" />
            Start a rivalry
          </button>
        ))}

      {result === undefined ? (
        <p className="feud-results__hint">Mark “No rivalry changes” or record what changed.</p>
      ) : (
        error && (
          <p className="feud-results__hint is-bad" role="status">
            {error}
          </p>
        )
      )}
    </div>
  );
}
