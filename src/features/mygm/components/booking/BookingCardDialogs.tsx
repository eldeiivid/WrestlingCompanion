import { useId } from "react";
import { Lock, LoaderCircle, Trash2, X } from "lucide-react";

import type {
  BookingSegmentSummary,
  MyGmBookingData,
} from "../../types/booking/booking.types";
import CareerSetupArtwork from "../career-setup/CareerSetupArtwork";
import BookingDialog from "./BookingDialog";
import {
  formatMoney,
  formatPeriod,
  mainEventId,
  segmentPeople,
  segmentTitle,
  showTypeLabels,
} from "./bookingPresentation";

import "../market/ContractModal.scss";
import "./BookingCardDialogs.scss";

function DialogHead({
  headingId,
  kicker,
  title,
  closeLabel,
  isBusy,
  onClose,
}: {
  headingId: string;
  kicker: string;
  title: string;
  closeLabel: string;
  isBusy: boolean;
  onClose: () => void;
}) {
  return (
    <header className="booking-dialog__head">
      <span className="contract-modal__handle" aria-hidden="true" />
      <h2 id={headingId}>
        <span>{kicker}</span> {title}
      </h2>
      <button
        className="contract-modal__close"
        type="button"
        aria-label={closeLabel}
        disabled={isBusy}
        onClick={onClose}
      >
        <X size={20} aria-hidden="true" />
      </button>
    </header>
  );
}

function Thumb({ segment }: { segment: BookingSegmentSummary }) {
  const person = segmentPeople(segment).lead[0];

  return (
    <span className="booking-dialog__thumb" aria-hidden="true">
      <CareerSetupArtwork src={person?.image_url ?? null} fallback={null} />
    </span>
  );
}

interface DeleteSegmentDialogProps {
  segment: BookingSegmentSummary;
  isDeleting: boolean;
  errorMessage: string;
  onClose: () => void;
  onConfirm: () => void;
}

// Delete a segment (c-booking.html ?dialog=delete): small danger dialog, "Keep it" focused first
export function DeleteSegmentDialog({
  segment,
  isDeleting,
  errorMessage,
  onClose,
  onConfirm,
}: DeleteSegmentDialogProps) {
  const headingId = useId();
  const descriptionId = useId();

  return (
    <BookingDialog
      className="contract-modal is-danger booking-dialog is-small"
      labelledBy={headingId}
      describedBy={descriptionId}
      isBusy={isDeleting}
      initialFocus="[data-safe-choice]"
      onRequestClose={onClose}
    >
      <DialogHead
        headingId={headingId}
        kicker={`Segment ${segment.position}`}
        title={`Delete ${segment.kind}?`}
        closeLabel="Close without deleting"
        isBusy={isDeleting}
        onClose={onClose}
      />

      <div className="contract-modal__scroll">
        <div className="booking-dialog__target">
          <Thumb segment={segment} />
          <span>
            <b>{segmentTitle(segment)}</b>
            <small>
              {segment.label}
              {segment.kind === "match" && segment.stipulation_name
                ? ` · ${segment.stipulation_name}`
                : ""}
            </small>
          </span>
        </div>
        <p id={descriptionId} className="contract-modal__intro">
          Its wrestlers become available again and the card cost goes down.
          This can't be undone.
        </p>
        {errorMessage && (
          <p className="contract-modal__error" role="alert">
            {errorMessage}
          </p>
        )}
      </div>

      <div className="contract-modal__actions">
        <button
          className="contract-modal__button"
          type="button"
          data-safe-choice
          disabled={isDeleting}
          onClick={onClose}
        >
          Keep it
        </button>
        <button
          className="contract-modal__button is-danger"
          type="button"
          disabled={isDeleting}
          onClick={onConfirm}
        >
          {isDeleting ? (
            <LoaderCircle
              className="contract-modal__spinner"
              size={17}
              aria-hidden="true"
            />
          ) : (
            <Trash2 size={17} aria-hidden="true" />
          )}
          {isDeleting ? "Deleting…" : `Delete ${segment.kind}`}
        </button>
      </div>
    </BookingDialog>
  );
}

interface LockCardDialogProps {
  data: MyGmBookingData;
  isConfirming: boolean;
  canConfirm: boolean;
  errorMessage: string;
  onClose: () => void;
  onConfirm: () => void;
}

// Review before locking the card (c-booking.html ?dialog=review): tiles and the final running order
export function LockCardDialog({
  data,
  isConfirming,
  canConfirm,
  errorMessage,
  onClose,
  onConfirm,
}: LockCardDialogProps) {
  const headingId = useId();
  const { season, week } = formatPeriod(data.event.tick);
  const matches = data.segments.filter((s) => s.kind === "match").length;
  const mainId = mainEventId(data.segments);
  const budgetAfter = BigInt(data.budget_available) - BigInt(data.total_cost);

  return (
    <BookingDialog
      className="contract-modal booking-dialog is-wide"
      labelledBy={headingId}
      isBusy={isConfirming}
      onRequestClose={onClose}
    >
      <DialogHead
        headingId={headingId}
        kicker={`Season ${season} · Week ${week} · ${showTypeLabels[data.show_type]}`}
        title="Lock the card"
        closeLabel="Back to editing"
        isBusy={isConfirming}
        onClose={onClose}
      />

      <div className="contract-modal__scroll">
        <dl className="booking-dialog__tiles">
          <div>
            <dt>Matches</dt>
            <dd>{matches}</dd>
          </div>
          <div>
            <dt>Promos</dt>
            <dd>{data.segments.length - matches}</dd>
          </div>
          {data.finances_enabled && (
            <>
              <div>
                <dt>Card cost</dt>
                <dd>{formatMoney(data.total_cost)}</dd>
              </div>
              <div>
                <dt>Budget after</dt>
                <dd>{formatMoney(budgetAfter)}</dd>
              </div>
            </>
          )}
        </dl>

        <ol className="booking-dialog__order" aria-label="Final running order">
          {data.segments.map((segment) => {
            const isMain = segment.id === mainId;
            const details = [
              isMain ? "Main event" : "",
              segment.label,
              segment.kind === "match" ? segment.stipulation_name : "",
              segment.kind === "match" ? segment.title?.name : "",
              segment.kind === "match" && segment.interference
                ? `${segment.interference.wrestler_name} interferes`
                : "",
            ].filter(Boolean);

            return (
              <li key={segment.id} className={isMain ? "is-main" : undefined}>
                <span className="booking-dialog__pos">{segment.position}</span>
                <Thumb segment={segment} />
                <span className="booking-dialog__line">
                  <b>{segmentTitle(segment)}</b>
                  <small>{details.join(" · ")}</small>
                </span>
                {data.finances_enabled && (
                  <span className="booking-dialog__cost">
                    {BigInt(segment.cost) === 0n
                      ? "Free"
                      : formatMoney(segment.cost)}
                  </span>
                )}
              </li>
            );
          })}
        </ol>

        <p className="contract-modal__intro">
          Locking doesn't charge anything or advance the week. The cost is
          charged when the show closes, and until you record results you can
          reopen the card and change anything.
        </p>

        {errorMessage && (
          <p className="contract-modal__error" role="alert">
            {errorMessage}
          </p>
        )}
      </div>

      <div className="contract-modal__actions">
        <button
          className="contract-modal__button"
          type="button"
          disabled={isConfirming}
          onClick={onClose}
        >
          Keep editing
        </button>
        <button
          className="contract-modal__button is-primary"
          type="button"
          disabled={!canConfirm || isConfirming}
          onClick={onConfirm}
        >
          {isConfirming ? (
            <LoaderCircle
              className="contract-modal__spinner"
              size={17}
              aria-hidden="true"
            />
          ) : (
            <Lock size={17} aria-hidden="true" />
          )}
          {isConfirming ? "Confirming…" : "Confirm card"}
        </button>
      </div>
    </BookingDialog>
  );
}
