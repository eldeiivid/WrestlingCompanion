import { useEffect, useId, useRef } from "react";
import { Link } from "react-router-dom";
import { ChevronLeft, ChevronRight, Trophy, UserRound, X } from "lucide-react";

import { useMyGmCareerPath } from "../../../hooks/useMyGmCareerPath";
import { useReignDefenses } from "../../../hooks/championships/useReignDefenses";
import type {
  ChampionshipDefense,
  ChampionshipDefenseParticipant,
} from "../../../types/championships/championshipDetail.types";
import CareerSetupArtwork from "../../career-setup/CareerSetupArtwork";
import { formatShortTick, plural } from "../../roster/profile/profileFormat";
import type { DefensesReign } from "./TitleDetailSections";
import { holderNames } from "./titleDetailFormat";

import "../../market/ContractModal.scss";
import "./TitleDefensesDialog.scss";

// The API serves at most 20 defenses per page
const PAGE_SIZE = 20;

interface TitleDefensesDialogProps {
  careerId: string;
  titleId: string;
  titleName: string;
  beltImage: string | null;
  reign: DefensesReign;
  onClose: () => void;
}

function isOutsideDialog(
  dialog: HTMLDialogElement,
  clientX: number,
  clientY: number,
) {
  const rect = dialog.getBoundingClientRect();
  return (
    clientX < rect.left ||
    clientX > rect.right ||
    clientY < rect.top ||
    clientY > rect.bottom
  );
}

// "Seth Rollins vs CM Punk": sides in order, partners joined with "&"
function matchLabel(participants: ChampionshipDefenseParticipant[]) {
  const sides = new Map<number, string[]>();
  participants.forEach((participant) => {
    sides.set(participant.side, [
      ...(sides.get(participant.side) ?? []),
      participant.name,
    ]);
  });

  return (
    [...sides.entries()]
      .sort(([first], [second]) => first - second)
      .map(([, names]) => names.join(" & "))
      .join(" vs ") || "Participants not recorded"
  );
}

function outcomeLabel(outcome: ChampionshipDefense["outcome"]) {
  if (outcome === "draw") return "Draw";
  if (outcome === "no_contest") return "No contest";
  return "Retained";
}

// Defenses of one reign (c-title-detail.html §4), in the frame of the contract dialogs
export default function TitleDefensesDialog({
  careerId,
  titleId,
  titleName,
  beltImage,
  reign,
  onClose,
}: TitleDefensesDialogProps) {
  const careerPath = useMyGmCareerPath();
  const headingId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const backdropPointerRef = useRef(false);
  const { data, page, isLoading, errorMessage, goToPage, retry } =
    useReignDefenses(careerId, titleId, reign.id, PAGE_SIZE);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const previousFocus =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    const scrollContainer = dialog.closest<HTMLElement>(
      ".mygm-layout__content",
    );
    const previousBodyOverflow = document.body.style.overflow;
    const previousContentOverflow = scrollContainer?.style.overflowY;

    document.body.style.overflow = "hidden";
    if (scrollContainer) scrollContainer.style.overflowY = "hidden";
    if (!dialog.open) dialog.showModal();

    return () => {
      if (dialog.open) dialog.close();
      document.body.style.overflow = previousBodyOverflow;
      if (scrollContainer)
        scrollContainer.style.overflowY = previousContentOverflow ?? "";
      if (previousFocus?.isConnected) previousFocus.focus();
    };
  }, []);

  function changePage(next: number) {
    if (isLoading || !data || next < 1 || next > data.total_pages) return;
    listRef.current?.scrollTo({ top: 0 });
    goToPage(next);
  }

  const names = holderNames(reign.holders);
  const period =
    reign.lost_tick === null
      ? `Since ${formatShortTick(reign.won_tick)} · ${plural(reign.duration_weeks, "week")} and counting`
      : `${formatShortTick(reign.won_tick)} – ${formatShortTick(reign.lost_tick)} · ${plural(reign.duration_weeks, "week")}`;

  return (
    <dialog
      ref={dialogRef}
      className="contract-modal title-defenses"
      aria-labelledby={headingId}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onPointerDown={(event) => {
        backdropPointerRef.current =
          event.target === event.currentTarget &&
          isOutsideDialog(event.currentTarget, event.clientX, event.clientY);
      }}
      onClick={(event) => {
        const clickedBackdrop =
          backdropPointerRef.current &&
          event.target === event.currentTarget &&
          isOutsideDialog(event.currentTarget, event.clientX, event.clientY);
        backdropPointerRef.current = false;
        if (clickedBackdrop) onClose();
      }}
    >
      <header className="title-defenses__head">
        <span className="contract-modal__handle" aria-hidden="true" />
        <span className="title-defenses__photos" aria-hidden="true">
          {/* No decoding="async": Chrome may skip painting images inserted into an open dialog */}
          {reign.holders
            .slice(0, 2)
            .map((holder) =>
              holder.image_url ? (
                <img key={holder.id} src={holder.image_url} alt="" />
              ) : null,
            )}
        </span>
        <h2 id={headingId}>
          <span>Defenses · {titleName}</span> {names}
        </h2>
        <span className="title-defenses__belt" aria-hidden="true">
          <CareerSetupArtwork
            src={beltImage}
            fallback={<Trophy size={36} strokeWidth={1.2} />}
          />
        </span>
        <button
          className="contract-modal__close"
          type="button"
          aria-label="Close defenses"
          onClick={onClose}
        >
          <X size={20} aria-hidden="true" />
        </button>
      </header>

      <div
        ref={listRef}
        className="contract-modal__scroll title-defenses__body"
        aria-busy={isLoading}
      >
        <p className="title-defenses__summary">
          {period} · {plural(reign.defenses, "successful defense")}
        </p>

        {isLoading ? (
          <ul className="title-defenses__list" aria-label="Loading defenses">
            {[0, 1, 2].map((item) => (
              <li key={item} className="title-defenses__skeleton" />
            ))}
          </ul>
        ) : errorMessage ? (
          <div className="title-defenses__state">
            <p role="alert">{errorMessage}</p>
            <button
              className="contract-modal__button"
              type="button"
              onClick={retry}
            >
              Try again
            </button>
          </div>
        ) : !data || data.items.length === 0 ? (
          <p className="title-defenses__state">
            No defenses have been recorded for this reign.
          </p>
        ) : (
          <ol className="title-defenses__list">
            {data.items.map((defense) => (
              <li key={defense.segment_id} className="title-defense">
                <span className="title-defense__kick">
                  {formatShortTick(defense.tick)} ·{" "}
                  <Link to={`${careerPath}/history/${defense.event_id}`}>
                    {defense.event_name}
                  </Link>
                </span>
                <h3>{matchLabel(defense.participants)}</h3>
                <span className="title-defense__meta">
                  {[
                    defense.format_name,
                    defense.stipulation_name,
                    outcomeLabel(defense.outcome),
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </span>
                <span className="title-defense__faces" aria-hidden="true">
                  {defense.participants.slice(0, 6).map((participant) => (
                    <span key={participant.wrestler_id}>
                      {participant.image_url ? (
                        <img src={participant.image_url} alt="" />
                      ) : (
                        <UserRound size={16} strokeWidth={1.6} />
                      )}
                    </span>
                  ))}
                </span>
                <span className="title-defense__rating">
                  {defense.rating === null ? (
                    <small>Not rated</small>
                  ) : (
                    <>
                      <b>
                        {defense.rating}
                        <span className="title-detail-sr"> out of 5</span>
                      </b>
                      <small>Rating</small>
                    </>
                  )}
                </span>
              </li>
            ))}
          </ol>
        )}
      </div>

      {data && data.total_pages > 1 && !errorMessage && (
        <nav
          className="contract-modal__actions title-defenses__pages"
          aria-label="Defense pages"
        >
          <button
            className="contract-modal__button"
            type="button"
            aria-label="Previous page"
            disabled={isLoading || page <= 1}
            onClick={() => changePage(page - 1)}
          >
            <ChevronLeft size={18} aria-hidden="true" />
          </button>
          <span>
            Page {page} of {data.total_pages}
          </span>
          <button
            className="contract-modal__button"
            type="button"
            aria-label="Next page"
            disabled={isLoading || page >= data.total_pages}
            onClick={() => changePage(page + 1)}
          >
            <ChevronRight size={18} aria-hidden="true" />
          </button>
        </nav>
      )}
    </dialog>
  );
}
