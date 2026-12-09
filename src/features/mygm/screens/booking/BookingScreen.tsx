import { useId, useState } from "react";
import type { CSSProperties } from "react";
import { Link, useOutletContext } from "react-router-dom";
import {
  ArrowRight,
  Check,
  CircleAlert,
  LoaderCircle,
  Lock,
  Mic2,
  Plus,
  RefreshCw,
  Swords,
  Unlock,
} from "lucide-react";

import {
  DeleteSegmentDialog,
  LockCardDialog,
} from "../../components/booking/BookingCardDialogs";
import BookingSegmentCard from "../../components/booking/BookingSegmentCard";
import MatchEditor from "../../components/booking/MatchEditor";
import PromoEditor from "../../components/booking/PromoEditor";
import {
  formatMoney,
  formatPeriod,
  mainEventId,
  showTypeLabels,
} from "../../components/booking/bookingPresentation";
import { useBookingConfirmation } from "../../hooks/booking/useBookingConfirmation";
import { useDeleteBookingSegment } from "../../hooks/booking/useDeleteBookingSegment";
import { useMoveBookingSegment } from "../../hooks/booking/useMoveBookingSegment";
import { useMyGmBooking } from "../../hooks/booking/useMyGmBooking";
import { useMyGmCareerPath } from "../../hooks/useMyGmCareerPath";
import { getBookingCardIssues } from "../../rules/booking/bookingRules";
import type {
  BookingEventStatus,
  BookingSegmentSummary,
  MyGmBookingData,
} from "../../types/booking/booking.types";
import type { MyGmOutletContext } from "../../types/mygm.types";

import "./BookingScreen.scss";

interface BookingEditorState {
  kind: "match" | "promo";
  segmentId?: string;
}

interface ChecklistLine {
  id: string;
  ok: boolean;
  label: string;
}

const statusLabels: Record<BookingEventStatus, string> = {
  draft: "Draft",
  confirmed: "Confirmed",
  completed: "Completed",
};

// The rules of bookingRules.ts as a checklist: each line passes or says what to fix. Like the rules,
// when the promos don't fit, that one line replaces the closing and spacing checks.
function getChecklist(data: MyGmBookingData, matchCount: number): ChecklistLine[] {
  const issues = getBookingCardIssues(data);
  const issue = (code: string) => issues.find((item) => item.code === code);
  const { limits } = data;
  const hasSegments = data.segments.length > 0;
  const missing = limits.min_matches - matchCount;
  const lines: ChecklistLine[] = [
    {
      id: "minimum",
      ok: missing <= 0,
      label:
        missing <= 0
          ? `At least ${limits.min_matches} matches`
          : `Book ${missing} more ${missing === 1 ? "match" : "matches"}`,
    },
  ];

  for (const code of ["maximum_matches", "maximum_promos"]) {
    const found = issue(code);
    if (found) lines.push({ id: code, ok: false, label: found.message });
  }

  if (limits.must_start_with_match) {
    lines.push({
      id: "opening",
      ok: hasSegments && !issue("opening_match"),
      label: issue("opening_match")?.message ?? "Opens with a match",
    });
  }

  const slots = issue("promo_slots");

  if (slots) {
    lines.push({ id: "slots", ok: false, label: slots.message });
  } else {
    if (limits.must_end_with_match) {
      lines.push({
        id: "closing",
        ok: hasSegments && !issue("closing_match"),
        label: issue("closing_match")?.message ?? "Closes with a match",
      });
    }

    lines.push({
      id: "spacing",
      ok: !issue("consecutive_promos"),
      label: issue("consecutive_promos")?.message ?? "Promos sit between matches",
    });
  }

  return lines;
}

function nextHint(data: MyGmBookingData, matchCount: number): string {
  const last = data.segments[data.segments.length - 1];
  const missing = data.limits.min_matches - matchCount;

  if (!last) return "Open the show with a match.";
  if (last.kind === "promo") return "Next: a match. Promos have to sit between matches.";
  if (missing > 0) {
    return `Book ${missing} more ${missing === 1 ? "match" : "matches"} to reach the minimum.`;
  }
  return "Add another segment, or review and confirm the card.";
}

function Slots({
  count,
  max,
  required,
  isPromo = false,
}: {
  count: number;
  max: number;
  required?: number;
  isPromo?: boolean;
}) {
  return (
    <span className={`booking-sheet__slots${isPromo ? " is-promo" : ""}`} aria-hidden="true">
      {Array.from({ length: max }, (_, index) => (
        <i
          key={index}
          className={[
            index < count && "is-on",
            required !== undefined && index === required - 1 && "is-required",
          ]
            .filter(Boolean)
            .join(" ") || undefined}
        />
      ))}
    </span>
  );
}

function BookingSkeleton() {
  return (
    <div className="booking-screen__board" aria-hidden="true">
      <div className="booking-sheet">
        <span className="booking-screen__bone is-show" />
        <span className="booking-screen__bone" />
      </div>
      <div className="booking-order">
        <span className="booking-screen__bone is-title" />
        <span className="booking-screen__bone is-card" />
        <span className="booking-screen__bone is-card" />
      </div>
    </div>
  );
}

export default function BookingScreen() {
  const careerPath = useMyGmCareerPath();
  const { career } = useOutletContext<MyGmOutletContext>();
  const headingId = useId();
  const orderHeadingId = useId();
  const readinessId = useId();

  const { data, isLoading, isRefreshing, errorMessage, refreshError, refreshBooking } =
    useMyGmBooking(career.id);

  const [editor, setEditor] = useState<BookingEditorState | null>(null);
  const [isEditorSaving, setIsEditorSaving] = useState(false);
  const [segmentToDelete, setSegmentToDelete] = useState<BookingSegmentSummary | null>(null);
  const [isConfirmationOpen, setIsConfirmationOpen] = useState(false);

  const {
    isDeleting,
    errorMessage: deleteError,
    deleteSegment: removeSegment,
    clearError: clearDeleteError,
  } = useDeleteBookingSegment();

  const {
    isMoving,
    movingSegmentId,
    movingDirection,
    errorMessage: moveError,
    moveSegment: moveBookingSegment,
  } = useMoveBookingSegment();

  const {
    isSubmitting: isUpdatingStatus,
    pendingAction,
    errorMessage: confirmationError,
    confirmCard,
    reopenCard,
    clearError: clearConfirmationError,
  } = useBookingConfirmation();

  const matchCount = data?.segments.filter((s) => s.kind === "match").length ?? 0;
  const promoCount = data?.segments.filter((s) => s.kind === "promo").length ?? 0;
  const totalCost = data ? BigInt(data.total_cost) : 0n;
  const budget = data ? BigInt(data.budget_available) : 0n;
  const exceedsBudget = data !== null && data.finances_enabled && totalCost > budget;
  const cardIssues = data ? getBookingCardIssues(data) : [];
  const checklist = data ? getChecklist(data, matchCount) : [];
  const pendingCount =
    checklist.filter((line) => !line.ok).length + (exceedsBudget ? 1 : 0);

  const isBookingBusy =
    isMoving || isRefreshing || isDeleting || isEditorSaving || isUpdatingStatus;

  const status = data?.event.status;
  const isDraft = status === "draft";
  const canConfirm =
    isDraft && cardIssues.length === 0 && !exceedsBudget && !isBookingBusy;
  const mainId = data ? mainEventId(data.segments) : null;

  function closeEditor() {
    if (isEditorSaving) return;
    setEditor(null);
  }

  function openNewSegment(kind: "match" | "promo") {
    if (!data || !isDraft || isBookingBusy) return;

    const limitReached =
      kind === "match"
        ? matchCount >= data.limits.max_matches
        : promoCount >= data.limits.max_promos;

    if (!limitReached) setEditor({ kind });
  }

  function handleSegmentSaved() {
    setEditor(null);
    setIsEditorSaving(false);
    refreshBooking();
  }

  function requestSegmentDeletion(segment: BookingSegmentSummary) {
    if (isBookingBusy) return;
    clearDeleteError();
    setSegmentToDelete(segment);
  }

  function closeDeleteConfirmation() {
    if (isDeleting) return;
    setSegmentToDelete(null);
    clearDeleteError();
  }

  async function confirmSegmentDeletion() {
    if (!data || !segmentToDelete || isBookingBusy) return;

    const wasDeleted = await removeSegment(career.id, data.event.id, segmentToDelete.id);

    if (wasDeleted) {
      setSegmentToDelete(null);
      refreshBooking();
    }
  }

  async function handleSegmentMove(segmentId: string, direction: "up" | "down") {
    if (!data || !isDraft || isBookingBusy) return;

    const wasMoved = await moveBookingSegment(career.id, data.event.id, segmentId, direction);

    if (wasMoved) refreshBooking();
  }

  function openCardConfirmation() {
    if (!canConfirm) return;
    clearConfirmationError();
    setIsConfirmationOpen(true);
  }

  function closeCardConfirmation() {
    if (isUpdatingStatus) return;
    setIsConfirmationOpen(false);
    clearConfirmationError();
  }

  async function handleConfirmCard() {
    if (!data || !canConfirm) return;

    const wasConfirmed = await confirmCard(career.id, data.event.id);

    if (wasConfirmed) {
      setIsConfirmationOpen(false);
      refreshBooking();
    }
  }

  async function handleReopenCard() {
    if (!data || status !== "confirmed" || isBookingBusy) return;

    const wasReopened = await reopenCard(career.id, data.event.id);

    if (wasReopened) refreshBooking();
  }

  const period = data ? formatPeriod(data.event.tick) : null;
  const resultsPath = `${careerPath}/booking/results`;

  const reviewButton = (
    <button
      className="booking-screen__cta"
      type="button"
      disabled={!canConfirm}
      aria-describedby={readinessId}
      onClick={openCardConfirmation}
    >
      Review & confirm
      <ArrowRight size={17} aria-hidden="true" />
    </button>
  );

  const resultsLink = (
    <Link
      className="booking-screen__cta"
      to={resultsPath}
      aria-disabled={isBookingBusy}
      onClick={(event) => {
        if (isBookingBusy) event.preventDefault();
      }}
    >
      Record results
      <ArrowRight size={17} aria-hidden="true" />
    </Link>
  );

  return (
    <section className="booking-screen" aria-labelledby={headingId}>
      <header className="booking-screen__head">
        <h1 id={headingId}>Booking</h1>
        {data && period && (
          <span className="booking-screen__sub">
            <span className={`booking-screen__status is-${data.event.status}`}>
              {statusLabels[data.event.status]}
            </span>
            <span>
              Season {period.season} · <b>Week {period.week}</b> ·{" "}
              {showTypeLabels[data.show_type]}
            </span>
          </span>
        )}
        {data && (
          <button
            className="booking-screen__refresh"
            type="button"
            disabled={isBookingBusy || isLoading}
            aria-label="Refresh booking"
            aria-busy={isRefreshing}
            onClick={refreshBooking}
          >
            <RefreshCw
              className={isRefreshing ? "booking-screen__spin" : undefined}
              size={19}
              aria-hidden="true"
            />
          </button>
        )}
      </header>

      {isLoading && (
        <>
          <p className="booking-screen__sr" role="status">
            Opening your show…
          </p>
          <BookingSkeleton />
        </>
      )}

      {errorMessage && (
        <div className="booking-screen__problem">
          <CircleAlert size={22} aria-hidden="true" />
          <p role="alert">{errorMessage}</p>
          <button className="booking-screen__ghost" type="button" onClick={refreshBooking}>
            Try again
          </button>
        </div>
      )}

      {!isLoading && !errorMessage && data && period && (
        <>
          <div className="booking-screen__board">
            <aside className="booking-sheet" aria-label="Show overview">
              <div className="booking-sheet__show">
                <span className="booking-sheet__pill">{showTypeLabels[data.show_type]}</span>
                <h2>{data.event.name}</h2>
                <span className="booking-sheet__when">
                  Season {period.season} · Week {period.week} · {data.segments.length}{" "}
                  {data.segments.length === 1 ? "segment" : "segments"}
                </span>
              </div>

              <section className="booking-sheet__panel" aria-label="The card">
                <h3>The card</h3>
                <div className="booking-sheet__meter">
                  <span>Matches</span>
                  <Slots
                    count={matchCount}
                    max={data.limits.max_matches}
                    required={data.limits.min_matches}
                  />
                  <b>
                    {matchCount}
                    <small> / {data.limits.max_matches}</small>
                  </b>
                </div>
                <div className="booking-sheet__meter">
                  <span>Promos</span>
                  <Slots count={promoCount} max={data.limits.max_promos} isPromo />
                  <b>
                    {promoCount}
                    <small> / {data.limits.max_promos}</small>
                  </b>
                </div>
              </section>

              {data.finances_enabled && (
                <section
                  className={`booking-sheet__panel${exceedsBudget ? " is-over" : ""}`}
                  aria-label="Card cost"
                >
                  <h3>Card cost</h3>
                  <div className="booking-sheet__money">
                    <b>{formatMoney(totalCost)}</b>
                    <span>of {formatMoney(budget)} budget</span>
                  </div>
                  <span
                    className="booking-sheet__bar"
                    style={
                      {
                        "--fill": `${budget > 0n ? Math.min(100, Number((totalCost * 100n) / budget)) : totalCost > 0n ? 100 : 0}%`,
                      } as CSSProperties
                    }
                    aria-hidden="true"
                  />
                  <span className="booking-sheet__left">
                    {exceedsBudget ? (
                      <>
                        <b>{formatMoney(totalCost - budget)}</b> over the budget
                      </>
                    ) : (
                      <>
                        <b>{formatMoney(budget - totalCost)}</b> left after this card
                      </>
                    )}
                  </span>
                </section>
              )}

              {isDraft && (
                <section
                  className={`booking-sheet__panel booking-sheet__checks${pendingCount === 0 ? " is-all-ok" : ""}`}
                  aria-label="Before you confirm"
                >
                  <h3>Before you confirm</h3>
                  <ul>
                    {checklist.map((line) => (
                      <li key={line.id} className={line.ok ? "is-ok" : "is-bad"}>
                        {line.ok ? (
                          <Check size={16} aria-hidden="true" />
                        ) : (
                          <CircleAlert size={16} aria-hidden="true" />
                        )}
                        <span className="booking-screen__sr">
                          {line.ok ? "Done: " : "To fix: "}
                        </span>
                        {line.label}
                      </li>
                    ))}
                    {data.finances_enabled && (
                      <li className={exceedsBudget ? "is-bad" : "is-ok"}>
                        {exceedsBudget ? (
                          <CircleAlert size={16} aria-hidden="true" />
                        ) : (
                          <Check size={16} aria-hidden="true" />
                        )}
                        {exceedsBudget
                          ? "Bring the card under the budget"
                          : "Fits the budget"}
                      </li>
                    )}
                  </ul>
                </section>
              )}

              {isDraft && (
                <div className="booking-sheet__cta">
                  {reviewButton}
                  <p id={readinessId}>
                    {isBookingBusy
                      ? "Updating the card…"
                      : pendingCount > 0
                        ? `${pendingCount} ${pendingCount === 1 ? "thing" : "things"} to fix first.`
                        : "You can reopen a confirmed card to make changes."}
                  </p>
                </div>
              )}

              {status === "confirmed" && (
                <div className="booking-sheet__locked">
                  <span className="booking-sheet__locked-title">
                    <Lock size={18} aria-hidden="true" />
                    Card locked
                  </span>
                  <p>Play the show in the game, then record what happened.</p>
                  {resultsLink}
                  <button
                    className="booking-screen__ghost"
                    type="button"
                    disabled={isBookingBusy}
                    onClick={handleReopenCard}
                  >
                    <Unlock size={16} aria-hidden="true" />
                    {pendingAction === "reopen" ? "Reopening…" : "Reopen card"}
                  </button>
                </div>
              )}

              {status === "completed" && (
                <div className="booking-sheet__locked">
                  <span className="booking-sheet__locked-title">
                    <Check size={18} aria-hidden="true" />
                    Show completed
                  </span>
                  <Link
                    className="booking-screen__cta"
                    to={`${careerPath}/history/${data.event.id}`}
                  >
                    View show results
                    <ArrowRight size={17} aria-hidden="true" />
                  </Link>
                </div>
              )}
            </aside>

            <section className="booking-order" aria-labelledby={orderHeadingId}>
              <header className="booking-order__head">
                <h2 id={orderHeadingId}>Running order</h2>
                <span>
                  {isDraft
                    ? "Top to bottom, as the show will air"
                    : "Your show, as it will air"}
                </span>
              </header>

              {(isMoving || isRefreshing) && (
                <p className="booking-order__note" role="status">
                  <LoaderCircle className="booking-screen__spin" size={16} aria-hidden="true" />
                  Updating card…
                </p>
              )}

              {refreshError && (
                <div className="booking-order__alert">
                  <p role="alert">{refreshError}</p>
                  <button
                    className="booking-screen__ghost"
                    type="button"
                    disabled={isBookingBusy}
                    onClick={refreshBooking}
                  >
                    Refresh card
                  </button>
                </div>
              )}

              {moveError && (
                <p className="booking-order__alert" role="alert">
                  {moveError}
                </p>
              )}

              {confirmationError && !isConfirmationOpen && (
                <p className="booking-order__alert" role="alert">
                  {confirmationError}
                </p>
              )}

              {data.segments.length === 0 && !isDraft ? (
                <p className="booking-order__note">No segments are recorded for this show.</p>
              ) : (
                <ol
                  className="booking-order__list"
                  aria-label="Segments in running order"
                  aria-busy={isMoving || isRefreshing}
                >
                  {data.segments.map((segment, index) => (
                    <li key={segment.id}>
                      <span className="booking-order__pos" aria-hidden="true">
                        {String(segment.position).padStart(2, "0")}
                      </span>
                      <BookingSegmentCard
                        segment={segment}
                        role={
                          segment.id === mainId
                            ? "Main event"
                            : index === 0 && segment.kind === "match" && data.segments.length > 1
                              ? "Opener"
                              : null
                        }
                        financesEnabled={data.finances_enabled}
                        editable={isDraft}
                        isBusy={isBookingBusy}
                        isFirst={index === 0}
                        isLast={index === data.segments.length - 1}
                        movingDirection={movingSegmentId === segment.id ? movingDirection : null}
                        onMove={(direction) => handleSegmentMove(segment.id, direction)}
                        onEdit={() => {
                          if (!isBookingBusy) setEditor({ kind: segment.kind, segmentId: segment.id });
                        }}
                        onDelete={() => requestSegmentDeletion(segment)}
                      />
                    </li>
                  ))}

                  {isDraft && (
                    <li className="booking-order__add">
                      <span className="booking-order__pos" aria-hidden="true">
                        {String(data.segments.length + 1).padStart(2, "0")}
                      </span>
                      <div className="booking-order__ghost">
                        <p>{nextHint(data, matchCount)}</p>
                        <div className="booking-order__buttons">
                          <button
                            type="button"
                            disabled={isBookingBusy || matchCount >= data.limits.max_matches}
                            onClick={() => openNewSegment("match")}
                          >
                            <Swords size={20} aria-hidden="true" />
                            <span>
                              <b>Add match</b>
                              <small>
                                {matchCount >= data.limits.max_matches
                                  ? "Match limit reached"
                                  : `${data.limits.max_matches - matchCount} left`}
                              </small>
                            </span>
                            <Plus size={18} aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            disabled={isBookingBusy || promoCount >= data.limits.max_promos}
                            onClick={() => openNewSegment("promo")}
                          >
                            <Mic2 size={20} aria-hidden="true" />
                            <span>
                              <b>Add promo</b>
                              <small>
                                {promoCount >= data.limits.max_promos
                                  ? "Promo limit reached"
                                  : `${data.limits.max_promos - promoCount} left`}
                              </small>
                            </span>
                            <Plus size={18} aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    </li>
                  )}
                </ol>
              )}
            </section>
          </div>

          {status !== "completed" && (
            <div className="booking-dock">
              <span className="booking-dock__state">
                <b>
                  {isDraft
                    ? data.finances_enabled
                      ? formatMoney(totalCost)
                      : `${data.segments.length} ${data.segments.length === 1 ? "segment" : "segments"}`
                    : "Card locked"}
                </b>
                {isDraft
                  ? pendingCount > 0
                    ? `${pendingCount} to fix`
                    : "Ready to confirm"
                  : "Play it, then record it"}
              </span>
              {isDraft ? (
                <button
                  className="booking-screen__cta"
                  type="button"
                  disabled={!canConfirm}
                  onClick={openCardConfirmation}
                >
                  Review
                  <ArrowRight size={17} aria-hidden="true" />
                </button>
              ) : (
                <Link className="booking-screen__cta" to={resultsPath}>
                  Results
                  <ArrowRight size={17} aria-hidden="true" />
                </Link>
              )}
            </div>
          )}

          {editor && isDraft && (
            editor.kind === "match" ? (
              <MatchEditor
                key={`match:${editor.segmentId ?? "new"}`}
                careerId={career.id}
                eventId={data.event.id}
                segmentId={editor.segmentId}
                position={
                  editor.segmentId
                    ? (data.segments.find((s) => s.id === editor.segmentId)?.position ??
                      data.segments.length + 1)
                    : data.segments.length + 1
                }
                financesEnabled={data.finances_enabled}
                budgetAvailable={data.budget_available}
                currentCardCost={data.total_cost}
                onCancel={closeEditor}
                onSavingChange={setIsEditorSaving}
                onSaved={handleSegmentSaved}
              />
            ) : (
              <PromoEditor
                key={`promo:${editor.segmentId ?? "new"}`}
                careerId={career.id}
                eventId={data.event.id}
                segmentId={editor.segmentId}
                position={
                  editor.segmentId
                    ? (data.segments.find((s) => s.id === editor.segmentId)?.position ??
                      data.segments.length + 1)
                    : data.segments.length + 1
                }
                financesEnabled={data.finances_enabled}
                budgetAvailable={data.budget_available}
                currentCardCost={data.total_cost}
                onCancel={closeEditor}
                onSavingChange={setIsEditorSaving}
                onSaved={handleSegmentSaved}
              />
            )
          )}

          {segmentToDelete && isDraft && (
            <DeleteSegmentDialog
              segment={segmentToDelete}
              isDeleting={isDeleting}
              errorMessage={deleteError}
              onClose={closeDeleteConfirmation}
              onConfirm={confirmSegmentDeletion}
            />
          )}

          {isConfirmationOpen && isDraft && (
            <LockCardDialog
              data={data}
              isConfirming={pendingAction === "confirm"}
              canConfirm={canConfirm || pendingAction === "confirm"}
              errorMessage={confirmationError}
              onClose={closeCardConfirmation}
              onConfirm={handleConfirmCard}
            />
          )}
        </>
      )}
    </section>
  );
}
