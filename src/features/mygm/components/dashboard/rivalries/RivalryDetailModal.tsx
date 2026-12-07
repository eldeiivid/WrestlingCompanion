import { useCallback, useEffect, useId, useRef } from "react";
import type { MouseEvent, PointerEvent } from "react";
import { X } from "lucide-react";

import { useRivalryDetail } from "../../../hooks/rivalries/useRivalryDetail";

import type {
  RivalryDetail,
  RivalryKind,
  RivalryMember,
  RivalryStatus,
} from "../../../types/rivalries/rivalries.types";

import CareerSetupArtwork from "../../career-setup/CareerSetupArtwork";
import RivalryLevelMeter from "./RivalryLevelMeter";
import RivalryRecentHistory from "./RivalryRecentHistory";

import "./RivalryDetailModal.scss";

interface RivalryDetailModalProps {
  careerId: string;
  feudId: string | null;
  onClose: () => void;
}

const kindLabels: Record<RivalryKind, string> = {
  singles: "Singles",
  tag_team: "Tag team",
  stable: "Stable",
};

const statusLabels: Record<RivalryStatus, string> = {
  active: "Active",
  resolved: "Resolved",
  stale: "Inactive",
};

// Faces shown per side on the stage; the rest are counted
const STAGE_FACES = 3;

function sideOf(rivalry: RivalryDetail, side: 1 | 2): RivalryMember[] {
  return rivalry.members.filter((member) => member.side === side);
}

function getMatchup(rivalry: RivalryDetail): string {
  const first = sideOf(rivalry, 1)
    .map((member) => member.name)
    .join(" & ");
  const second = sideOf(rivalry, 2)
    .map((member) => member.name)
    .join(" & ");

  return first && second ? `${first} vs ${second}` : "";
}

function getInitials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0))
    .join("")
    .toUpperCase();
}

function formatTick(tick: number): string {
  const season = Math.floor((tick - 1) / 50) + 1;
  const week = ((tick - 1) % 50) + 1;

  return `S${season} · W${week}`;
}

function prefersReducedMotion(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function isOutsideDialog(
  dialog: HTMLDialogElement,
  clientX: number,
  clientY: number,
): boolean {
  const bounds = dialog.getBoundingClientRect();

  return (
    clientX < bounds.left ||
    clientX > bounds.right ||
    clientY < bounds.top ||
    clientY > bounds.bottom
  );
}

function StageSide({
  members,
  side,
}: {
  members: RivalryMember[];
  side: 1 | 2;
}) {
  const extra = members.length - STAGE_FACES;

  return (
    <span className={`rivalry-modal__side rivalry-modal__side--${side}`}>
      {members.slice(0, STAGE_FACES).map((member) => (
        <span key={member.wrestler_id} className="rivalry-modal__ph">
          <CareerSetupArtwork
            src={member.image_url}
            fallback={
              <span className="rivalry-modal__initials">
                {getInitials(member.name) || "?"}
              </span>
            }
          />
        </span>
      ))}
      {extra > 0 && <span className="rivalry-modal__extra">+{extra}</span>}
    </span>
  );
}

// Rivalry detail (STYLE-GUIDE §7): the matchup on a stage, the story so far and recent activity.
export default function RivalryDetailModal({
  careerId,
  feudId,
  onClose,
}: RivalryDetailModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const animationRef = useRef<Animation | null>(null);
  const isClosingRef = useRef(false);
  const startedOutsideRef = useRef(false);
  const onCloseRef = useRef(onClose);

  const headingId = useId();

  const isOpen = feudId !== null;

  const { data, isLoading, errorMessage, retry } = useRivalryDetail(
    careerId,
    feudId,
  );

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  const finishClose = useCallback(() => {
    animationRef.current?.cancel();
    animationRef.current = null;
    isClosingRef.current = false;
    startedOutsideRef.current = false;

    const dialog = dialogRef.current;

    if (dialog?.open) {
      dialog.close();
    }

    dialog?.classList.remove("is-closing");

    onCloseRef.current();
  }, []);

  const requestClose = useCallback(() => {
    const dialog = dialogRef.current;

    if (!dialog?.open || isClosingRef.current) return;

    if (prefersReducedMotion() || typeof dialog.animate !== "function") {
      finishClose();
      return;
    }

    isClosingRef.current = true;

    const computed = window.getComputedStyle(dialog);

    const currentFrame = {
      opacity: computed.opacity,
      transform: computed.transform,
    };

    animationRef.current?.cancel();
    dialog.classList.add("is-closing");

    const isDesktop = window.matchMedia("(min-width: 576px)").matches;

    const animation = dialog.animate(
      [
        currentFrame,
        {
          opacity: 0,
          transform: isDesktop
            ? "translateY(16px) scale(0.985)"
            : "translateY(32px)",
        },
      ],
      {
        duration: 180,
        easing: "cubic-bezier(0.4, 0, 1, 1)",
        fill: "both",
      },
    );

    animationRef.current = animation;

    void animation.finished.then(
      () => {
        if (animationRef.current === animation) {
          finishClose();
        }
      },
      () => {
        // Cancellation is expected when the modal unmounts.
      },
    );
  }, [finishClose]);

  useEffect(() => {
    const dialog = dialogRef.current;

    if (!dialog || !isOpen) return;

    const previousFocus = document.activeElement;

    const careerScroller =
      dialog.closest<HTMLElement>(".mygm-layout__content") ??
      dialog
        .closest(".mygm-layout")
        ?.querySelector<HTMLElement>(".mygm-layout__content");

    const previousBodyOverflow = document.body.style.overflowY;
    const previousCareerOverflow = careerScroller?.style.overflowY;

    document.body.style.overflowY = "hidden";

    if (careerScroller) {
      careerScroller.style.overflowY = "hidden";
    }

    isClosingRef.current = false;
    startedOutsideRef.current = false;
    dialog.classList.remove("is-closing");

    if (!dialog.open) {
      dialog.showModal();
    }

    contentRef.current?.scrollTo({
      top: 0,
      behavior: "instant",
    });

    if (!prefersReducedMotion() && typeof dialog.animate === "function") {
      const isDesktop = window.matchMedia("(min-width: 576px)").matches;

      const animation = dialog.animate(
        [
          {
            opacity: 0,
            transform: isDesktop
              ? "translateY(18px) scale(0.985)"
              : "translateY(48px)",
          },
          {
            opacity: 1,
            transform: "translateY(0) scale(1)",
          },
        ],
        {
          duration: 280,
          easing: "cubic-bezier(0.16, 1, 0.3, 1)",
          fill: "both",
        },
      );

      animationRef.current = animation;

      void animation.finished.then(
        () => {
          if (animationRef.current === animation) {
            animationRef.current = null;
            animation.cancel();
          }
        },
        () => {
          // Closing may interrupt the opening animation.
        },
      );
    }

    return () => {
      animationRef.current?.cancel();
      animationRef.current = null;
      isClosingRef.current = false;

      if (dialog.open) {
        dialog.close();
      }

      dialog.classList.remove("is-closing");

      document.body.style.overflowY = previousBodyOverflow;

      if (careerScroller) {
        careerScroller.style.overflowY = previousCareerOverflow ?? "";
      }

      if (
        previousFocus instanceof HTMLElement &&
        previousFocus.isConnected &&
        previousFocus.getClientRects().length > 0
      ) {
        previousFocus.focus({ preventScroll: true });
      }
    };
  }, [isOpen, careerId, feudId]);

  function handlePointerDown(event: PointerEvent<HTMLDialogElement>) {
    startedOutsideRef.current =
      event.target === event.currentTarget &&
      isOutsideDialog(event.currentTarget, event.clientX, event.clientY);
  }

  function handleBackdropClick(event: MouseEvent<HTMLDialogElement>) {
    const shouldClose =
      startedOutsideRef.current &&
      event.target === event.currentTarget &&
      isOutsideDialog(event.currentTarget, event.clientX, event.clientY);

    startedOutsideRef.current = false;

    if (shouldClose) {
      requestClose();
    }
  }

  const rivalry = !isLoading && !errorMessage ? (data?.rivalry ?? null) : null;
  const matchup = rivalry ? getMatchup(rivalry) : "";
  const customName = rivalry?.name?.trim() ?? "";

  const winnerNames =
    rivalry?.winning_side == null
      ? ""
      : rivalry.members
          .filter((member) => member.side === rivalry.winning_side)
          .map((member) => member.name)
          .join(" & ");

  return (
    <dialog
      ref={dialogRef}
      className="rivalry-modal"
      aria-labelledby={headingId}
      onCancel={(event) => {
        event.preventDefault();
        requestClose();
      }}
      onPointerDown={handlePointerDown}
      onPointerCancel={() => {
        startedOutsideRef.current = false;
      }}
      onClick={handleBackdropClick}
    >
      <button
        className="rivalry-modal__close"
        type="button"
        aria-label="Close rivalry details"
        autoFocus
        onClick={requestClose}
      >
        <X size={20} aria-hidden="true" />
      </button>

      <div
        ref={contentRef}
        className="rivalry-modal__content"
        aria-busy={isLoading}
      >
        {!rivalry && (
          <h2 id={headingId} className="rivalry-modal__sr">
            Rivalry details
          </h2>
        )}

        {isLoading && (
          <>
            <span className="rivalry-modal__skeleton" aria-hidden="true" />
            <p className="rivalry-modal__sr" role="status">
              Loading rivalry details…
            </p>
          </>
        )}

        {!isLoading && errorMessage && (
          <div className="rivalry-modal__state">
            <p role="alert">{errorMessage}</p>
            <button type="button" onClick={retry}>
              Try again
            </button>
          </div>
        )}

        {rivalry && data && (
          <>
            <section className="rivalry-modal__stage">
              <span className="rivalry-modal__photos" aria-hidden="true">
                <StageSide members={sideOf(rivalry, 1)} side={1} />
                <span className="rivalry-modal__vs" />
                <StageSide members={sideOf(rivalry, 2)} side={2} />
              </span>

              <span className="rivalry-modal__pills">
                <span className="rivalry-modal__pill">
                  {kindLabels[rivalry.kind]}
                </span>
                <span
                  className={`rivalry-modal__pill${
                    rivalry.status === "active" ? " is-hot" : ""
                  }`}
                >
                  {statusLabels[rivalry.status]}
                </span>
              </span>

              <h2 id={headingId}>
                {customName || matchup || "Rivalry details"}
              </h2>
              {customName && matchup && (
                <p className="rivalry-modal__matchup">{matchup}</p>
              )}

              <span className="rivalry-modal__level">
                <RivalryLevelMeter level={rivalry.level} large />
                <span>
                  Level {rivalry.level} / 4
                  {rivalry.level === 4 && rivalry.status === "active"
                    ? " · ready for a finale"
                    : ""}
                </span>
              </span>
            </section>

            <dl className="rivalry-modal__facts" aria-label="The story so far">
              <div>
                <dt>Started</dt>
                <dd>
                  S{rivalry.started_season} · W{rivalry.started_week}
                </dd>
              </div>

              <div>
                <dt>Duration</dt>
                <dd>
                  {rivalry.weeks_active}{" "}
                  {rivalry.weeks_active === 1 ? "week" : "weeks"}
                </dd>
              </div>

              {rivalry.ended_tick !== null && (
                <div>
                  <dt>Ended</dt>
                  <dd>{formatTick(rivalry.ended_tick)}</dd>
                </div>
              )}

              {rivalry.status === "resolved" && (
                <div className="rivalry-modal__winner">
                  <dt>Rivalry winner</dt>
                  <dd>{winnerNames || "No winner assigned"}</dd>
                </div>
              )}
            </dl>

            <div className="rivalry-modal__history">
              <RivalryRecentHistory
                history={data.history}
                onNavigate={requestClose}
              />
            </div>
          </>
        )}
      </div>
    </dialog>
  );
}
