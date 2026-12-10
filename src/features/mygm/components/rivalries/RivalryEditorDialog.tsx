import { Fragment, useEffect, useId, useRef, useState } from "react";
import type { FormEvent } from "react";
import {
  Check,
  CircleAlert,
  LoaderCircle,
  Plus,
  Search,
  UserRound,
  X,
} from "lucide-react";

import { getCareerRoster } from "../../services/roster/careerRosterService";
import { saveRivalry } from "../../services/rivalries/rivalriesService";
import type {
  RivalryLevel,
  RivalryListItem,
  RivalryWrestler,
  SaveRivalryInput,
} from "../../types/rivalries/rivalries.types";
import type { CareerRosterGender } from "../../types/roster/careerRoster.types";
import CareerSetupArtwork from "../career-setup/CareerSetupArtwork";
import { formatShortTick } from "../roster/profile/profileFormat";
import { rivalryName } from "./rivalryFormat";

import "../market/ContractModal.scss";
import "./RivalryDialogs.scss";

interface RivalryEditorDialogProps {
  careerId: string;
  currentTick: number;
  rivalry: RivalryListItem | null;
  onClose: () => void;
  onSaved: () => void;
}

interface EditorWrestler extends RivalryWrestler {
  gender: CareerRosterGender | null;
}

// Slots 0-1 are side 1, slots 2-3 side 2; singles use 0 and 2
const LEVELS: RivalryLevel[] = [1, 2, 3, 4];

// Create or edit a rivalry (c-rivalries.html §4): type, level, the face-off and a roster picker
export default function RivalryEditorDialog({
  careerId,
  currentTick,
  rivalry,
  onClose,
  onSaved,
}: RivalryEditorDialogProps) {
  const headingId = useId();
  const hintId = useId();
  const readinessId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const submittingRef = useRef(false);
  const mountedRef = useRef(false);
  const requestRef = useRef<{ signature: string; id: string } | null>(null);

  const currentSeason = Math.floor((currentTick - 1) / 50) + 1;
  const [kind, setKind] = useState<SaveRivalryInput["kind"]>(
    rivalry?.kind === "tag_team" ? "tag_team" : "singles",
  );
  const [level, setLevel] = useState<RivalryLevel>(rivalry?.level ?? 1);
  const [season, setSeason] = useState(
    String(rivalry?.started_season ?? currentSeason),
  );
  const [week, setWeek] = useState(rivalry ? String(rivalry.started_week) : "");
  const [selected, setSelected] = useState<string[]>(() =>
    ([1, 2] as const).flatMap((side) => {
      const members =
        rivalry?.members.filter((member) => member.side === side) ?? [];
      return [members[0]?.wrestler_id ?? "", members[1]?.wrestler_id ?? ""];
    }),
  );
  const [roster, setRoster] = useState<EditorWrestler[]>([]);
  const [gender, setGender] = useState<CareerRosterGender>("male");
  const [search, setSearch] = useState("");
  const [activeSlot, setActiveSlot] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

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
    mountedRef.current = true;
    document.body.style.overflow = "hidden";
    if (scrollContainer) scrollContainer.style.overflowY = "hidden";
    if (!dialog.open) dialog.showModal();
    return () => {
      mountedRef.current = false;
      if (dialog.open) dialog.close();
      document.body.style.overflow = previousBodyOverflow;
      if (scrollContainer)
        scrollContainer.style.overflowY = previousContentOverflow ?? "";
      if (previousFocus?.isConnected)
        previousFocus.focus({ preventScroll: true });
    };
  }, []);

  // The whole roster (20 per page), plus current participants whose contracts have expired
  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      const wrestlers = new Map<string, EditorWrestler>();
      let page = 1;
      let totalPages: number;
      do {
        const result = await getCareerRoster(
          {
            careerId,
            championsOnly: false,
            gender: "all",
            primaryClass: "all",
            role: "all",
            category: "all",
            search: "",
            sort: "name_asc",
            page,
            pageSize: 20,
          },
          controller.signal,
        );
        totalPages = result.total_pages;
        for (const wrestler of result.items) {
          wrestlers.set(wrestler.id, {
            wrestler_id: wrestler.id,
            name: wrestler.name,
            image_url: wrestler.image_url,
            gender: wrestler.gender,
          });
        }
        page += 1;
      } while (page <= totalPages);
      for (const member of rivalry?.members ?? []) {
        if (!wrestlers.has(member.wrestler_id))
          wrestlers.set(member.wrestler_id, { ...member, gender: null });
      }
      return [...wrestlers.values()].sort((first, second) =>
        first.name.localeCompare(second.name),
      );
    }
    load()
      .then((wrestlers) => {
        setRoster(wrestlers);
        setLoadError("");
        setLoading(false);
        // Start the picker on the gender of the rivalry being edited
        const first = wrestlers.find(
          (wrestler) =>
            wrestler.wrestler_id === rivalry?.members[0]?.wrestler_id,
        );
        if (first?.gender) setGender(first.gender);
      })
      .catch((cause: unknown) => {
        if (controller.signal.aborted) return;
        setLoadError(
          cause instanceof Error
            ? cause.message
            : "Participants could not be loaded.",
        );
        setLoading(false);
      });
    return () => controller.abort();
  }, [careerId, rivalry, attempt]);

  const slots = kind === "singles" ? [0, 2] : [0, 1, 2, 3];
  const participants = slots.map((slot) => ({
    wrestler_id: selected[slot],
    side: (slot < 2 ? 1 : 2) as 1 | 2,
  }));
  const chosen = slots.filter((slot) => selected[slot]).length;
  const startedTick =
    week === "" ? null : (Number(season) - 1) * 50 + Number(week);
  const lastTick = rivalry?.ended_tick ?? currentTick;
  const validDate =
    startedTick === null
      ? currentTick <= lastTick
      : Number.isSafeInteger(Number(season)) &&
        Number(season) >= 1 &&
        Number.isSafeInteger(Number(week)) &&
        Number(week) >= 1 &&
        Number(week) <= 50 &&
        Number.isSafeInteger(startedTick) &&
        startedTick >= 1 &&
        startedTick <= lastTick;
  const validParticipants =
    participants.every(
      (member) =>
        member.wrestler_id &&
        roster.some((wrestler) => wrestler.wrestler_id === member.wrestler_id),
    ) &&
    new Set(participants.map((member) => member.wrestler_id)).size ===
      participants.length;
  const canSubmit = !loading && !loadError && validDate && validParticipants;
  const query = search.trim().toLocaleLowerCase();
  const visibleRoster = roster.filter(
    (wrestler) =>
      wrestler.gender === gender &&
      wrestler.name.toLocaleLowerCase().includes(query),
  );
  const findWrestler = (id: string) =>
    roster.find((wrestler) => wrestler.wrestler_id === id) ??
    rivalry?.members.find((member) => member.wrestler_id === id);

  function chooseWrestler(wrestlerId: string) {
    if (submittingRef.current) return;
    // Tapping the wrestler already in the active slot clears it
    const value = selected[activeSlot] === wrestlerId ? "" : wrestlerId;
    if (
      value &&
      slots.some((slot) => slot !== activeSlot && selected[slot] === value)
    )
      return;
    const next = selected.map((current, slot) =>
      slot === activeSlot ? value : current,
    );
    setSelected(next);
    setError("");
    const nextSlot = value
      ? slots.find((slot) => slot !== activeSlot && !next[slot])
      : undefined;
    if (nextSlot !== undefined) setActiveSlot(nextSlot);
  }

  function close() {
    if (!submittingRef.current) onClose();
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canSubmit || submittingRef.current) return;
    submittingRef.current = true;
    setSaving(true);
    setError("");
    try {
      const values = {
        careerId,
        feudId: rivalry?.id ?? null,
        kind,
        level,
        startedTick,
        participants,
      };
      const signature = JSON.stringify(values);
      if (requestRef.current?.signature !== signature)
        requestRef.current = { signature, id: crypto.randomUUID() };
      await saveRivalry({ ...values, requestId: requestRef.current.id });
      if (mountedRef.current) onSaved();
    } catch (cause) {
      if (mountedRef.current)
        setError(
          cause instanceof Error
            ? cause.message
            : "The rivalry could not be saved.",
        );
    } finally {
      submittingRef.current = false;
      if (mountedRef.current) setSaving(false);
    }
  }

  const readiness = saving
    ? "Saving your rivalry…"
    : loading
      ? "Loading your roster…"
      : loadError
        ? "Load the roster again to continue."
        : !validParticipants
          ? `${chosen} of ${slots.length} wrestlers chosen`
          : !validDate
            ? "Choose a valid start."
            : rivalry
              ? "Ready to save"
              : "Ready to start the story";

  return (
    <dialog
      ref={dialogRef}
      className="contract-modal rivalry-dialog rivalry-editor"
      aria-labelledby={headingId}
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
    >
      <header className="rivalry-dialog__head">
        <span className="contract-modal__handle" aria-hidden="true" />
        <h2 id={headingId}>
          <span>{rivalry ? "Edit rivalry" : "Build your next story"}</span>{" "}
          {rivalry ? rivalryName(rivalry) : "Create rivalry"}
        </h2>
        <button
          className="contract-modal__close"
          type="button"
          aria-label="Close rivalry form"
          disabled={saving}
          onClick={close}
        >
          <X size={20} aria-hidden="true" />
        </button>
      </header>

      <form
        className="contract-modal__form"
        onSubmit={submit}
        aria-busy={saving || loading}
      >
        <div className="contract-modal__scroll">
          <fieldset className="rivalry-editor__block" disabled={saving}>
            <legend className="rivalry-dialog__label">Type</legend>
            <div className="rivalry-editor__seg">
              {(["singles", "tag_team"] as const).map((value) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={kind === value}
                  onClick={() => {
                    setKind(value);
                    setActiveSlot(0);
                    setError("");
                  }}
                >
                  {value === "singles" ? "Singles" : "Tag team"}
                </button>
              ))}
            </div>
          </fieldset>

          {/* The level picker is the meter itself, one slab per level */}
          <fieldset className="rivalry-editor__block" disabled={saving}>
            <legend className="rivalry-dialog__label">
              {rivalry ? "Level" : "Starting level"}
            </legend>
            <div className="rivalry-editor__levels">
              {LEVELS.map((value) => (
                <button
                  key={value}
                  type="button"
                  className={value <= level ? "is-on" : undefined}
                  aria-pressed={level === value}
                  onClick={() => {
                    setLevel(value);
                    setError("");
                  }}
                >
                  <i aria-hidden="true" />
                  Level {value}
                </button>
              ))}
            </div>
          </fieldset>

          <fieldset className="rivalry-editor__block" disabled={saving}>
            <legend className="rivalry-dialog__label">Face-off</legend>
            <div className="rivalry-editor__faceoff">
              {([1, 2] as const).map((side) => (
                <Fragment key={side}>
                  {side === 2 && (
                    <span className="rivalry-editor__vs" aria-hidden="true" />
                  )}
                  <div className="rivalry-editor__team">
                    <small>Side {side}</small>
                    {slots
                      .filter((slot) => (slot < 2 ? 1 : 2) === side)
                      .map((slot, index) => {
                        const wrestler = selected[slot]
                          ? findWrestler(selected[slot])
                          : undefined;
                        return (
                          <button
                            key={slot}
                            type="button"
                            className={`rivalry-editor__slot${wrestler ? "" : " is-empty"}`}
                            aria-pressed={activeSlot === slot}
                            aria-label={`Side ${side}${slots.length > 2 ? `, wrestler ${index + 1}` : ""}: ${wrestler?.name ?? "choose a wrestler"}`}
                            onClick={() => setActiveSlot(slot)}
                          >
                            <span
                              className="rivalry-editor__face"
                              aria-hidden="true"
                            >
                              {wrestler ? (
                                <CareerSetupArtwork
                                  src={wrestler.image_url}
                                  fallback={<UserRound size={20} />}
                                />
                              ) : (
                                <Plus size={20} />
                              )}
                            </span>
                            <span>{wrestler?.name ?? "Choose"}</span>
                          </button>
                        );
                      })}
                  </div>
                </Fragment>
              ))}
            </div>
          </fieldset>

          <fieldset
            className="rivalry-editor__picker"
            disabled={saving || loading || !!loadError}
          >
            <legend className="rivalry-dialog__sr">Choose wrestlers</legend>
            <div className="rivalry-editor__tools">
              <div
                className="rivalry-editor__seg"
                role="group"
                aria-label="Gender"
              >
                {(["male", "female"] as const).map((value) => (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={gender === value}
                    onClick={() => setGender(value)}
                  >
                    {value === "male" ? "Male" : "Female"}
                  </button>
                ))}
              </div>
              <label className="rivalry-editor__search">
                <span className="rivalry-dialog__sr">Search wrestlers</span>
                <Search size={18} aria-hidden="true" />
                <input
                  type="search"
                  placeholder="Search your roster"
                  autoComplete="off"
                  maxLength={200}
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                />
              </label>
            </div>
            <p className="rivalry-editor__hint" aria-live="polite">
              Choosing side {activeSlot < 2 ? 1 : 2}
              {slots.length > 2 ? `, wrestler ${(activeSlot % 2) + 1}` : ""}.
            </p>

            {loading ? (
              <ul className="rivalry-editor__picks" aria-hidden="true">
                {Array.from({ length: 6 }, (_, index) => (
                  <li key={index} className="rivalry-editor__skeleton" />
                ))}
              </ul>
            ) : loadError ? (
              <div className="rivalry-editor__load-error">
                <p className="contract-modal__error" role="alert">
                  {loadError}
                </p>
                <button
                  className="contract-modal__button"
                  type="button"
                  onClick={() => {
                    setLoading(true);
                    setAttempt((value) => value + 1);
                  }}
                >
                  Try again
                </button>
              </div>
            ) : (
              <ul
                className="rivalry-editor__picks"
                aria-label={`${gender === "male" ? "Male" : "Female"} wrestlers`}
              >
                {visibleRoster.map((wrestler) => {
                  const at = slots.find(
                    (slot) => selected[slot] === wrestler.wrestler_id,
                  );
                  return (
                    <li key={wrestler.wrestler_id}>
                      <button
                        className="rivalry-editor__pick"
                        type="button"
                        aria-pressed={at !== undefined}
                        disabled={at !== undefined && at !== activeSlot}
                        onClick={() => chooseWrestler(wrestler.wrestler_id)}
                      >
                        {at !== undefined && <b>Side {at < 2 ? 1 : 2}</b>}
                        <CareerSetupArtwork
                          src={wrestler.image_url}
                          fallback={
                            <span className="rivalry-editor__no-photo">
                              <UserRound size={28} strokeWidth={1.4} />
                            </span>
                          }
                        />
                        <span>{wrestler.name}</span>
                      </button>
                    </li>
                  );
                })}
                {visibleRoster.length === 0 && (
                  <li className="rivalry-editor__none">
                    {query
                      ? "No wrestlers match your search."
                      : `No ${gender} wrestlers on your roster.`}
                  </li>
                )}
              </ul>
            )}
          </fieldset>

          <fieldset className="contract-modal__fields" disabled={saving}>
            <legend className="rivalry-dialog__label">Started</legend>
            <label className="contract-modal__field">
              <span>Season</span>
              <span className="contract-modal__input">
                <input
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={currentSeason}
                  required={week !== ""}
                  disabled={week === ""}
                  value={season}
                  aria-invalid={!validDate}
                  onChange={(event) => {
                    setSeason(event.target.value);
                    setError("");
                  }}
                />
              </span>
            </label>
            <label className="contract-modal__field">
              <span>Week (optional)</span>
              <span className="contract-modal__input">
                <input
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={50}
                  value={week}
                  placeholder={String(((currentTick - 1) % 50) + 1)}
                  aria-invalid={!validDate}
                  aria-describedby={hintId}
                  onChange={(event) => {
                    setWeek(event.target.value);
                    setError("");
                  }}
                />
              </span>
            </label>
          </fieldset>
          <p className="contract-modal__hint" id={hintId}>
            Leave the week empty to start it this week (
            {formatShortTick(currentTick)}).
          </p>

          {!validDate && (
            <p className="contract-modal__error" role="alert">
              Choose a start between S1 · W1 and{" "}
              {rivalry?.ended_tick ? "the rivalry end" : "this week"}.
            </p>
          )}
          {error && (
            <p className="contract-modal__error" role="alert">
              {error}
            </p>
          )}
        </div>

        <footer className="contract-modal__actions rivalry-dialog__actions">
          <p
            className={`contract-modal__ready${canSubmit ? " is-ready" : ""}`}
            id={readinessId}
          >
            {canSubmit ? (
              <Check size={16} aria-hidden="true" />
            ) : (
              <CircleAlert size={16} aria-hidden="true" />
            )}
            {readiness}
          </p>
          <button
            className="contract-modal__button"
            type="button"
            disabled={saving}
            onClick={close}
          >
            Cancel
          </button>
          <button
            className="contract-modal__button is-primary"
            type="submit"
            disabled={!canSubmit || saving}
            aria-describedby={readinessId}
          >
            {saving && (
              <LoaderCircle
                className="rivalry-dialog__spinner"
                size={17}
                aria-hidden="true"
              />
            )}
            {saving ? "Saving…" : rivalry ? "Save changes" : "Create rivalry"}
          </button>
        </footer>
      </form>
    </dialog>
  );
}
