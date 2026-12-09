import { useId, useState } from "react";
import { Link, Navigate, useNavigate, useOutletContext } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronLeft,
  CircleAlert,
  HardDrive,
  LoaderCircle,
  Lock,
  X,
} from "lucide-react";

import BookingDialog from "../../components/booking/BookingDialog";
import BookingResultsReview from "../../components/booking/BookingResultsReview";
import BookingResultsStepper from "../../components/booking/BookingResultsStepper";
import {
  MatchResultForm,
  MiniStars,
  PromoResultForm,
  ResultSceneHead,
} from "../../components/booking/BookingResultForms";
import FeudResultsEditor from "../../components/booking/FeudResultsEditor";
import ShowResultsEditor from "../../components/booking/ShowResultsEditor";
import {
  formatMoney,
  formatPeriod,
  mainEventId,
  matchSides,
  segmentPeople,
  segmentTitle,
  showTypeLabels,
  sideNames,
  sortPromoRatings,
} from "../../components/booking/bookingPresentation";
import CareerSetupArtwork from "../../components/career-setup/CareerSetupArtwork";
import { useBookingActiveFeuds } from "../../hooks/booking/useBookingActiveFeuds";
import { useBookingMatchRatings } from "../../hooks/booking/useBookingMatchRatings";
import { useBookingPromoRatings } from "../../hooks/booking/useBookingPromoRatings";
import { useBookingPromoWrestlerStates } from "../../hooks/booking/useBookingPromoWrestlerStates";
import { useBookingResultsDraft } from "../../hooks/booking/useBookingResultsDraft";
import { useCloseBookingShow } from "../../hooks/booking/useCloseBookingShow";
import { useMyGmBooking } from "../../hooks/booking/useMyGmBooking";
import { useChampionshipShowcase } from "../../hooks/championships/useChampionshipShowcase";
import { useMyGmCareerPath } from "../../hooks/useMyGmCareerPath";
import {
  getBookingFeudContexts,
  getBookingFeudResultsError,
} from "../../rules/booking/bookingFeudResultsRules";
import { getPromoAutomaticEffect } from "../../rules/booking/promoAutomaticEffectsRules";
import {
  getPromoEffectField,
  isValidPromoEffectAmount,
} from "../../rules/booking/promoResultsRules";
import { getShowFinalBalance, getShowFinances } from "../../rules/booking/showResultsRules";
import type { BookingSegmentSummary, MyGmBookingData } from "../../types/booking/booking.types";
import type {
  BookingResultsStep,
  BookingResultsStepId,
} from "../../types/booking/bookingResults.types";
import type { MyGmOutletContext } from "../../types/mygm.types";

import "../../components/market/ContractModal.scss";
import "../../components/booking/BookingCardDialogs.scss";
import "./BookingResultsScreen.scss";

interface BookingResultsFlowProps {
  careerId: string;
  booking: MyGmBookingData;
  onShowClosed: () => void;
  onReloadBooking: () => void;
  isRefreshing: boolean;
  refreshError: string;
}

function BookingResultsFlow({
  careerId,
  booking,
  onShowClosed,
  onReloadBooking,
  isRefreshing,
  refreshError,
}: BookingResultsFlowProps) {
  const closeHeadingId = useId();
  const orderedSegments = [...booking.segments].sort((first, second) => first.position - second.position);
  const mainId = mainEventId(orderedSegments);
  const { season, week } = formatPeriod(booking.event.tick);

  const [currentStep, setCurrentStep] = useState<BookingResultsStepId>("segments");
  const [isClosePromptOpen, setIsClosePromptOpen] = useState(false);

  const {
    ratings: matchRatings,
    isLoading: isLoadingMatchRatings,
    errorMessage: matchRatingsError,
    retry: retryMatchRatings,
  } = useBookingMatchRatings();
  const {
    ratings: unsortedPromoRatings,
    isLoading: isLoadingPromoRatings,
    errorMessage: promoRatingsError,
    retry: retryPromoRatings,
  } = useBookingPromoRatings();
  const promoRatings = sortPromoRatings(unsortedPromoRatings);
  const {
    draft,
    isLoadingDraft,
    storageError,
    updateMatchResult,
    updatePromoResult,
    updateShowResult,
    updateFeudResult,
    clearDraft,
  } = useBookingResultsDraft(careerId, booking.event.id, booking.segments);
  const {
    feuds,
    isLoading: isLoadingFeuds,
    errorMessage: feudsError,
    retry: retryFeuds,
  } = useBookingActiveFeuds(careerId, booking.event.id);
  const {
    wrestlers: promoWrestlers,
    isLoading: isLoadingPromoWrestlers,
    errorMessage: promoWrestlersError,
    retry: retryPromoWrestlers,
  } = useBookingPromoWrestlerStates(careerId, booking.segments);
  const { isClosing, errorMessage: closeError, closeShow } = useCloseBookingShow();

  // Who holds each title on the line, for "Retained" / "New champion". Optional: on a failure the
  // outcome line just names the title.
  const championships = useChampionshipShowcase(careerId);
  const titleHolders =
    championships.isLoading || championships.errorMessage
      ? null
      : new Map(championships.items.map((title) => [title.id, title.holders.map((holder) => holder.id)]));

  const feudContexts = getBookingFeudContexts(orderedSegments, draft.feuds, feuds, booking.current_tick);
  const hasPromos = orderedSegments.some((segment) => segment.kind === "promo");

  const isLoading =
    isRefreshing ||
    isLoadingMatchRatings ||
    (hasPromos && isLoadingPromoRatings) ||
    isLoadingDraft ||
    isLoadingFeuds ||
    isLoadingPromoWrestlers;

  const resultsError =
    matchRatingsError || (hasPromos ? promoRatingsError : "") || feudsError || promoWrestlersError;

  function isSegmentComplete(segment: BookingSegmentSummary): boolean {
    const segmentFeuds = feudContexts.get(segment.id) ?? feuds;

    if (getBookingFeudResultsError(segment, draft.feuds[segment.id], segmentFeuds) !== null) {
      return false;
    }

    if (segment.kind === "promo") {
      const result = draft.promos[segment.id];
      const hasRating =
        result?.ratingId != null && promoRatings.some((rating) => rating.id === result.ratingId);
      const automaticEffect = getPromoAutomaticEffect(segment, promoWrestlers);
      const effectField = getPromoEffectField(
        segment.promo_type_id,
        booking.finances_enabled,
        booking.fans_enabled,
      );
      const hasRequiredEffect =
        effectField === null ||
        isValidPromoEffectAmount(
          result?.effects?.[effectField] ?? "",
          segment.promo_type_id !== "invasion",
        );

      return hasRating && hasRequiredEffect && automaticEffect.status !== "invalid";
    }

    const result = draft.matches[segment.id];

    return (
      result?.winningSide != null &&
      result.ratingStars != null &&
      segment.participants.some((participant) => participant.side === result.winningSide) &&
      matchRatings.some((rating) => rating.stars === result.ratingStars)
    );
  }

  const completedCount = orderedSegments.filter(isSegmentComplete).length;
  const leftCount = orderedSegments.length - completedCount;
  const allSegmentsComplete = orderedSegments.length > 0 && leftCount === 0;
  const matches = orderedSegments.filter(
    (segment): segment is Extract<BookingSegmentSummary, { kind: "match" }> => segment.kind === "match",
  );
  const ratedMatches = matches.flatMap((segment) => {
    const stars = draft.matches[segment.id]?.ratingStars;
    return stars != null && matchRatings.some((rating) => rating.stars === stars)
      ? [{ id: segment.id, title: matchSides(segment.participants).map(sideNames).join(" vs "), stars }]
      : [];
  });
  const allMatchRatingsComplete = matches.length > 0 && ratedMatches.length === matches.length;
  const showRating = allMatchRatingsComplete
    ? ratedMatches.reduce((total, match) => total + match.stars, 0) / matches.length
    : null;

  const finances = getShowFinances(booking.budget_available, booking.total_cost, draft.show.moneyIncome);
  const finalMoney = finances?.finalMoney ?? null;
  const finalFans = getShowFinalBalance(booking.fans_available, draft.show.fansChange);
  const isMoneyComplete =
    !booking.finances_enabled || (finalMoney !== null && !draft.show.incomeNeedsReentry);
  const isFansComplete = !booking.fans_enabled || finalFans !== null;
  const isShowComplete = showRating !== null && isMoneyComplete && isFansComplete;
  const canClose = allSegmentsComplete && isShowComplete;

  const promoMoney = booking.finances_enabled
    ? orderedSegments.reduce((total, segment) => {
        if (segment.kind !== "promo" || segment.promo_type_id !== "ad_break") return total;
        const value = draft.promos[segment.id]?.effects?.moneyChange ?? "";
        return /^-?\d+$/.test(value) ? total + BigInt(value) : total;
      }, 0n)
    : 0n;

  const steps: BookingResultsStep[] = [
    { id: "segments", label: "Segments", isComplete: allSegmentsComplete, isAvailable: true },
    { id: "show", label: "Show totals", isComplete: isShowComplete, isAvailable: allSegmentsComplete },
    { id: "review", label: "Review & close", isComplete: false, isAvailable: canClose },
  ];
  const stepDetails: Record<BookingResultsStepId, string> = {
    segments: `${completedCount} of ${orderedSegments.length} recorded`,
    show: allSegmentsComplete
      ? isShowComplete
        ? "Totals ready"
        : booking.finances_enabled || booking.fans_enabled
          ? "Money and fans"
          : "Show rating"
      : "After the segments",
    review: canClose ? "Check and close" : "After the totals",
  };

  const isBlocked = isLoading || isClosing || Boolean(resultsError);

  function goToStep(stepId: BookingResultsStepId) {
    const step = steps.find((item) => item.id === stepId);
    if (isBlocked || !step?.isAvailable) return;
    setCurrentStep(stepId);
    document.querySelector(".mygm-layout__content")?.scrollTo({ top: 0 });
  }

  function jumpToSegment(segmentId: string) {
    if (isBlocked) return;
    setCurrentStep("segments");
    requestAnimationFrame(() => {
      const card = document.getElementById(`result-${segmentId}`);
      card?.scrollIntoView({ block: "start" });
      card?.querySelector<HTMLElement>("button, input")?.focus({ preventScroll: true });
    });
  }

  function retryAll() {
    if (isClosing) return;
    retryMatchRatings();
    retryFeuds();
    retryPromoWrestlers();
    if (hasPromos) retryPromoRatings();
  }

  async function handleCloseShow() {
    if (isBlocked || !canClose) return;

    const success = await closeShow({
      careerId,
      eventId: booking.event.id,
      currentMoney: booking.budget_available,
      cardCost: booking.total_cost,
      financesEnabled: booking.finances_enabled,
      fansEnabled: booking.fans_enabled,
      currentFans: booking.fans_available,
      draft,
    });

    if (!success) {
      setIsClosePromptOpen(false);
      return;
    }

    clearDraft();
    onShowClosed();
  }

  const rounded = showRating === null ? null : Math.round(showRating * 2) / 2;

  const sheet = (
    <aside className="results-sheet" aria-label="Show progress">
      <div className="results-sheet__show">
        <span className="results-sheet__pill">Confirmed</span>
        <h2>{booking.event.name}</h2>
        <span className="results-sheet__when">
          Season {season} · {showTypeLabels[booking.show_type]} · {orderedSegments.length} segments
        </span>
      </div>
      <section className="results-sheet__panel" aria-label="Segments">
        <h3>
          Segments · {completedCount} of {orderedSegments.length}
        </h3>
        <ol className="results-sheet__progress">
          {orderedSegments.map((segment) => {
            const done = isSegmentComplete(segment);
            const person = segmentPeople(segment).lead[0];
            return (
              <li key={segment.id}>
                <button type="button" disabled={isBlocked} onClick={() => jumpToSegment(segment.id)}>
                  <span className="results-sheet__p" aria-hidden="true">
                    {segment.position}
                  </span>
                  <span className="results-sheet__thumb" aria-hidden="true">
                    <CareerSetupArtwork src={person?.image_url ?? null} fallback={null} />
                  </span>
                  <span className="results-sheet__name">
                    {segment.kind === "promo" ? `${segment.label} · ` : ""}
                    {segmentTitle(segment)}
                  </span>
                  <span className={`results-sheet__st${done ? " is-ok" : ""}`}>
                    {done ? <Check size={16} aria-label="Recorded" /> : <span aria-label="To record">·</span>}
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      </section>
      <section className="results-sheet__panel" aria-label="Show rating so far">
        <h3>Show rating so far</h3>
        <div className="results-sheet__so-far">
          <b>{showRating === null ? "—" : showRating.toFixed(2)}</b>
          {rounded !== null ? <MiniStars value={rounded} /> : <span>Rate every match to see it</span>}
        </div>
      </section>
      <span className="results-sheet__saved">
        <HardDrive size={15} aria-hidden="true" />
        {isLoadingDraft
          ? "Loading your draft…"
          : storageError
            ? "The draft couldn't be saved on this device."
            : "Draft saved on this device. Nothing changes until you close the show."}
      </span>
    </aside>
  );

  return (
    <>
      <BookingResultsStepper
        steps={steps}
        details={stepDetails}
        currentStep={currentStep}
        disabled={isBlocked}
        onStepChange={goToStep}
      />

      <div className="results-board">
        <div className="results-board__main" aria-busy={isLoading || isClosing}>
          {booking.finances_enabled && draft.show.incomeNeedsReentry && (
            <p className="results-alert" role="alert">
              <CircleAlert size={18} aria-hidden="true" />
              This draft used a net money change. Enter the show income again before closing. Segment
              results, rivalries and fan changes are kept.
            </p>
          )}
          {refreshError && (
            <div className="results-alert" role="alert">
              <p>{refreshError}</p>
              <button className="results-button" type="button" onClick={onReloadBooking}>
                Reload booking
              </button>
            </div>
          )}
          {storageError && (
            <p className="results-alert" role="alert">
              <CircleAlert size={18} aria-hidden="true" />
              {storageError}
            </p>
          )}

          {isLoading && (
            <>
              <p className="results-sr" role="status">
                Loading results…
              </p>
              <div className="results-skeleton" aria-hidden="true">
                <span />
                <span />
              </div>
            </>
          )}

          {!isLoading && resultsError && (
            <div className="results-alert" role="alert">
              <p>{resultsError}</p>
              <button className="results-button" type="button" onClick={retryAll}>
                Try again
              </button>
            </div>
          )}

          {!isLoading && !resultsError && currentStep === "segments" && (
            <fieldset className="results-fields" disabled={isClosing || isRefreshing}>
              <legend className="results-sr">Segment results</legend>
              {orderedSegments.length === 0 ? (
                <p className="results-empty">No segments are available for this show.</p>
              ) : (
                <ol className="results-list">
                  {orderedSegments.map((segment) => {
                    const headingId = `result-${segment.id}-title`;
                    const done = isSegmentComplete(segment);
                    return (
                      <li
                        key={segment.id}
                        id={`result-${segment.id}`}
                        className="results-card"
                        aria-labelledby={headingId}
                      >
                        <ResultSceneHead
                          segment={segment}
                          isMain={segment.id === mainId}
                          isComplete={done}
                          headingId={headingId}
                        />
                        <div className="results-card__form">
                          {segment.kind === "match" ? (
                            <MatchResultForm
                              segment={segment}
                              ratings={matchRatings}
                              result={draft.matches[segment.id] ?? { winningSide: null, ratingStars: null }}
                              titleHolderIds={
                                segment.title && titleHolders ? (titleHolders.get(segment.title.id) ?? []) : null
                              }
                              onChange={(changes) => updateMatchResult(segment.id, changes)}
                            />
                          ) : (
                            <PromoResultForm
                              segment={segment}
                              ratings={promoRatings}
                              result={draft.promos[segment.id]}
                              wrestlers={promoWrestlers}
                              financesEnabled={booking.finances_enabled}
                              fansEnabled={booking.fans_enabled}
                              onChange={(changes) => updatePromoResult(segment.id, changes)}
                            />
                          )}
                          <FeudResultsEditor
                            segment={segment}
                            feuds={feudContexts.get(segment.id) ?? feuds}
                            result={draft.feuds[segment.id]}
                            disabled={isClosing}
                            onResultChange={(result) => updateFeudResult(segment.id, result)}
                          />
                        </div>
                      </li>
                    );
                  })}
                </ol>
              )}
              <div className="results-foot">
                <span>
                  {leftCount
                    ? `${leftCount} ${leftCount === 1 ? "segment" : "segments"} left to record`
                    : "Every segment is recorded"}
                </span>
                <button
                  className="results-button is-primary"
                  type="button"
                  disabled={!allSegmentsComplete}
                  onClick={() => goToStep("show")}
                >
                  Show totals
                  <ArrowRight size={17} aria-hidden="true" />
                </button>
              </div>
            </fieldset>
          )}

          {!isLoading && !resultsError && currentStep === "show" && (
            <>
              <ShowResultsEditor
                showRating={showRating}
                ratedMatches={ratedMatches}
                result={draft.show}
                currentMoney={booking.budget_available}
                cardCost={booking.total_cost}
                currentFans={booking.fans_available}
                promoMoney={promoMoney}
                financesEnabled={booking.finances_enabled}
                fansEnabled={booking.fans_enabled}
                disabled={isClosing}
                onResultChange={updateShowResult}
              />
              <div className="results-foot">
                <button className="results-button" type="button" onClick={() => goToStep("segments")}>
                  <ChevronLeft size={17} aria-hidden="true" />
                  Segments
                </button>
                <span>
                  {isShowComplete
                    ? "Totals ready"
                    : "Enter the income and the fan change. Zero is allowed."}
                </span>
                <button
                  className="results-button is-primary"
                  type="button"
                  disabled={!canClose}
                  onClick={() => goToStep("review")}
                >
                  Review
                  <ArrowRight size={17} aria-hidden="true" />
                </button>
              </div>
            </>
          )}

          {!isLoading && !resultsError && currentStep === "review" && (
            <>
              <BookingResultsReview
                booking={booking}
                draft={draft}
                showRating={showRating}
                matchRatings={matchRatings}
                promoRatings={promoRatings}
                feuds={feuds}
                wrestlers={promoWrestlers}
                titleHolders={titleHolders}
                onEditSegment={jumpToSegment}
              />

              {closeError && (
                <div className="results-alert" role="alert">
                  <p>{closeError}</p>
                  <button
                    className="results-button"
                    type="button"
                    disabled={isClosing || isRefreshing}
                    onClick={() => {
                      setCurrentStep("show");
                      onReloadBooking();
                    }}
                  >
                    Reload booking & review totals
                  </button>
                </div>
              )}

              <div className="results-foot is-close" id="booking-results-close-notice">
                <p>
                  <b>Closing the show</b> saves these results, updates champions, rivalries
                  {booking.finances_enabled ? ", budget" : ""}
                  {booking.fans_enabled ? " and fans" : ""}, and moves the career on{" "}
                  <b>one week</b>. It can't be undone.
                </p>
                <button className="results-button" type="button" onClick={() => goToStep("show")}>
                  <ChevronLeft size={17} aria-hidden="true" />
                  Totals
                </button>
                <button
                  className="results-button is-primary"
                  type="button"
                  disabled={!canClose || isClosing}
                  aria-describedby="booking-results-close-notice"
                  onClick={() => setIsClosePromptOpen(true)}
                >
                  <Lock size={17} aria-hidden="true" />
                  Close Week {week}
                </button>
              </div>
            </>
          )}
        </div>

        {sheet}
      </div>

      {!isLoading && !resultsError && (
        <div className="results-dock">
          {currentStep === "segments" ? (
            <>
              <span className="results-dock__state">
                <b>
                  {completedCount} of {orderedSegments.length}
                </b>
                {leftCount ? `${leftCount} to record` : "All recorded"}
              </span>
              <button
                className="results-button is-primary"
                type="button"
                disabled={!allSegmentsComplete}
                onClick={() => goToStep("show")}
              >
                Totals
                <ArrowRight size={17} aria-hidden="true" />
              </button>
            </>
          ) : currentStep === "show" ? (
            <>
              <span className="results-dock__state">
                <b>{booking.finances_enabled ? (finalMoney ? formatMoney(finalMoney) : "—") : showRating?.toFixed(2)}</b>
                {booking.finances_enabled ? "Final budget" : "Show rating"}
              </span>
              <button
                className="results-button is-primary"
                type="button"
                disabled={!canClose}
                onClick={() => goToStep("review")}
              >
                Review
                <ArrowRight size={17} aria-hidden="true" />
              </button>
            </>
          ) : (
            <>
              <span className="results-dock__state">
                <b>{showRating?.toFixed(2)} ★</b>
                Ready to close
              </span>
              <button
                className="results-button is-primary"
                type="button"
                disabled={!canClose || isClosing}
                onClick={() => setIsClosePromptOpen(true)}
              >
                Close Week {week}
              </button>
            </>
          )}
        </div>
      )}

      {isClosePromptOpen && (
        <BookingDialog
          className="contract-modal booking-dialog is-small"
          labelledBy={closeHeadingId}
          isBusy={isClosing}
          initialFocus="[data-safe-choice]"
          onRequestClose={() => setIsClosePromptOpen(false)}
        >
          <header className="booking-dialog__head">
            <span className="contract-modal__handle" aria-hidden="true" />
            <h2 id={closeHeadingId}>
              <span>
                Season {season} · {showTypeLabels[booking.show_type]}
              </span>{" "}
              Close Week {week}?
            </h2>
            <button
              className="contract-modal__close"
              type="button"
              aria-label="Not yet"
              disabled={isClosing}
              onClick={() => setIsClosePromptOpen(false)}
            >
              <X size={20} aria-hidden="true" />
            </button>
          </header>
          <div className="contract-modal__scroll">
            <p className="contract-modal__intro">
              The results become part of your career's history and the week moves on. You can't edit
              them afterwards.
            </p>
            <ul className="results-close-list">
              <li>
                <Check size={16} aria-hidden="true" />
                {orderedSegments.length} segments recorded
              </li>
              {showRating !== null && (
                <li>
                  <Check size={16} aria-hidden="true" />
                  Show rating {showRating.toFixed(2)}
                </li>
              )}
              {booking.finances_enabled && finalMoney !== null && (
                <li>
                  <Check size={16} aria-hidden="true" />
                  Final budget {formatMoney(finalMoney)}
                </li>
              )}
            </ul>
          </div>
          <div className="contract-modal__actions">
            <button
              className="contract-modal__button"
              type="button"
              data-safe-choice
              disabled={isClosing}
              onClick={() => setIsClosePromptOpen(false)}
            >
              Not yet
            </button>
            <button
              className="contract-modal__button is-primary"
              type="button"
              disabled={isClosing || !canClose}
              onClick={() => void handleCloseShow()}
            >
              {isClosing ? (
                <LoaderCircle className="contract-modal__spinner" size={17} aria-hidden="true" />
              ) : (
                <Lock size={17} aria-hidden="true" />
              )}
              {isClosing ? "Closing show…" : `Close Week ${week}`}
            </button>
          </div>
        </BookingDialog>
      )}
    </>
  );
}

export default function BookingResultsScreen() {
  const careerPath = useMyGmCareerPath();
  const { career, refreshCareer } = useOutletContext<MyGmOutletContext>();
  const navigate = useNavigate();
  const headingId = useId();

  const { data: booking, isLoading, errorMessage, refreshBooking, isRefreshing, refreshError } =
    useMyGmBooking(career.id);

  const bookingPath = `${careerPath}/booking`;

  function handleShowClosed() {
    refreshCareer();
    navigate(`${careerPath}`, { replace: true });
  }

  if (!isLoading && !errorMessage && booking?.event.status === "draft") {
    return <Navigate to={bookingPath} replace />;
  }

  const period = booking ? formatPeriod(booking.event.tick) : null;

  return (
    <section className="results-screen" aria-labelledby={headingId}>
      <header className="results-screen__head">
        <h1 id={headingId}>Results</h1>
        {booking && period && (
          <span className="results-screen__sub">
            <span className={`results-screen__status is-${booking.event.status}`}>
              {booking.event.status === "completed" ? "Completed" : "Confirmed"}
            </span>
            <span>
              Season {period.season} · <b>Week {period.week}</b> · {showTypeLabels[booking.show_type]}
            </span>
          </span>
        )}
        <Link className="results-screen__back" to={bookingPath}>
          <ArrowLeft size={17} aria-hidden="true" />
          Booking
        </Link>
      </header>

      {isLoading && (
        <>
          <p className="results-sr" role="status">
            Loading show…
          </p>
          <div className="results-skeleton" aria-hidden="true">
            <span />
            <span />
          </div>
        </>
      )}

      {!isLoading && errorMessage && (
        <div className="results-alert" role="alert">
          <p>{errorMessage}</p>
          <button className="results-button" type="button" onClick={() => refreshBooking()}>
            Try again
          </button>
        </div>
      )}

      {!isLoading && !errorMessage && booking?.event.status === "confirmed" && (
        <BookingResultsFlow
          key={`${career.id}:${booking.event.id}`}
          careerId={career.id}
          booking={booking}
          onShowClosed={handleShowClosed}
          onReloadBooking={refreshBooking}
          isRefreshing={isRefreshing}
          refreshError={refreshError}
        />
      )}

      {!isLoading && !errorMessage && booking?.event.status === "completed" && (
        <div className="results-alert is-calm">
          <p>This show is already closed. Its results can't be edited.</p>
          <Link className="results-button" to={`${careerPath}/history/${booking.event.id}`}>
            View show results
            <ArrowRight size={17} aria-hidden="true" />
          </Link>
        </div>
      )}
    </section>
  );
}
