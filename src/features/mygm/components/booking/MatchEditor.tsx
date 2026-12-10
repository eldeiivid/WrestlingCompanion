import { useId, useRef, useState } from "react";
import type { FormEvent } from "react";
import { Check, Flame, Hand, Trophy, X } from "lucide-react";

import { useBookingMatchOptions } from "../../hooks/booking/useBookingMatchOptions";
import { getMatchFeudFits, getMatchFeudSuggestions } from "../../rules/booking/matchParticipantRules";
import type {
  MatchFeudSuggestion,
  MatchGenderFilter,
} from "../../rules/booking/matchParticipantRules";
import {
  getEligibleInterferenceAttackers,
  getEligibleMatchTitles,
  getSuggestedInterference,
  getSuggestedInterferenceTargetId,
} from "../../rules/booking/matchRules";
import { addMatch, updateMatch } from "../../services/booking/bookingService";
import type {
  AddBookingMatchInput,
  BookingEditableMatch,
  BookingMatchFormat,
  BookingMatchInterferenceInput,
  BookingMatchOptions,
  BookingMatchTitleOption,
} from "../../types/booking/booking.types";
import CareerSetupArtwork from "../career-setup/CareerSetupArtwork";
import BookingDialog from "./BookingDialog";
import {
  EditorFoot,
  EditorHead,
  EditorStep,
  WrestlerPickerDialog,
  WrestlerSlot,
} from "./BookingEditorParts";
import type { PickerWrestler } from "./BookingEditorParts";
import { formatMoney, nextEmptySlot } from "./bookingPresentation";

import "./BookingEditor.scss";

interface MatchEditorProps {
  careerId: string;
  eventId: string;
  segmentId?: string;
  position: number;
  financesEnabled: boolean;
  budgetAvailable: string;
  currentCardCost: string;
  onCancel: () => void;
  onSaved: () => void;
  onSavingChange?: (isSaving: boolean) => void;
}

interface MatchEditorFormProps extends MatchEditorProps {
  options: BookingMatchOptions;
  initialSegment: BookingEditableMatch | null;
}

type FormatGroup = "singles" | "tag" | "handicap";

const formatGroups: { id: FormatGroup; label: string }[] = [
  { id: "singles", label: "Singles" },
  { id: "tag", label: "Tag" },
  { id: "handicap", label: "Handicap" },
];

const emptyInterference: BookingMatchInterferenceInput = {
  wrestler_id: "",
  target_wrestler_id: "",
};

// Every side of one → singles (incl. triple threat, fatal 4-way); equal teams → tag; else handicap
function getFormatGroup(format: BookingMatchFormat): FormatGroup {
  const sizes = format.team_sizes;
  if (sizes.every((size) => size === 1)) return "singles";
  if (sizes.every((size) => size === sizes[0])) return "tag";
  return "handicap";
}

function getInitialParticipantIds(
  options: BookingMatchOptions,
  segment: BookingEditableMatch | null,
): string[] {
  if (!segment) return [];

  const format = options.formats.find((item) => item.id === segment.format_id);

  if (!format) return [];

  return format.team_sizes.flatMap((size, teamIndex) => {
    const members = segment.participants.filter(
      (participant) => participant.side === teamIndex + 1,
    );

    return Array.from(
      { length: size },
      (_, memberIndex) => members[memberIndex]?.wrestler_id ?? "",
    );
  });
}

function getInitialGenderFilter(
  options: BookingMatchOptions,
  segment: BookingEditableMatch | null,
): MatchGenderFilter {
  const ids = getInitialParticipantIds(options, segment);
  const selected = options.wrestlers.filter((wrestler) => ids.includes(wrestler.id));

  if (selected.length === 0) return "all";
  if (selected.every((wrestler) => wrestler.gender === "male")) return "male";
  if (selected.every((wrestler) => wrestler.gender === "female")) return "female";
  return "all";
}

// A title stays picked only while it is still compatible with the wrestlers
function resolveTitleSelection(
  eligibleTitles: BookingMatchTitleOption[],
  currentTitleId: string,
): string {
  return eligibleTitles.some((title) => title.id === currentTitleId) ? currentTitleId : "";
}

function getSaveErrorMessage(error: unknown): string {
  return typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === "P0001" &&
    "message" in error &&
    typeof error.message === "string"
    ? error.message
    : "Unable to save the match. Please try again.";
}

export default function MatchEditor(props: MatchEditorProps) {
  const headingId = useId();
  const { data, segment, isLoading, errorMessage, retry } = useBookingMatchOptions(
    props.careerId,
    props.eventId,
    props.segmentId,
  );

  const canRenderForm = data !== null && (!props.segmentId || segment !== null);

  return (
    <BookingDialog
      className="booking-editor"
      labelledBy={headingId}
      onRequestClose={props.onCancel}
    >
      {canRenderForm && data ? (
        <MatchEditorForm
          key={`${props.careerId}:${props.eventId}:${props.segmentId ?? "new"}`}
          {...props}
          headingId={headingId}
          options={data}
          initialSegment={segment}
        />
      ) : (
        <>
          <EditorHead
            headingId={headingId}
            kind="match"
            kicker={`Segment ${props.position} · ${props.segmentId ? "Edit match" : "New match"}`}
            title={props.segmentId ? "Edit match" : "New match"}
            isEmpty
            meta="Format · stipulation · title"
            sides={[]}
            isBusy={false}
            onClose={props.onCancel}
          />
          <div className="booking-editor__body">
            {isLoading && (
              <p className="booking-editor__state" role="status">
                {props.segmentId ? "Loading match…" : "Loading match options…"}
              </p>
            )}
            {errorMessage && (
              <div className="booking-editor__state">
                <p role="alert">{errorMessage}</p>
                <button className="booking-editor__button" type="button" onClick={retry}>
                  Try again
                </button>
              </div>
            )}
          </div>
        </>
      )}
    </BookingDialog>
  );
}

function MatchEditorForm({
  careerId,
  eventId,
  position,
  financesEnabled,
  budgetAvailable,
  currentCardCost,
  onCancel,
  onSaved,
  onSavingChange,
  options,
  initialSegment,
  headingId,
}: MatchEditorFormProps & { headingId: string }) {
  const isEditing = initialSegment !== null;
  const readinessId = useId();
  const switchId = useId();

  const [segmentId] = useState(() => initialSegment?.id ?? crypto.randomUUID());
  const [formatId, setFormatId] = useState(initialSegment?.format_id ?? "");
  const [group, setGroup] = useState<FormatGroup>(() => {
    const format = options.formats.find((item) => item.id === initialSegment?.format_id);
    return format ? getFormatGroup(format) : "singles";
  });
  const [stipulationId, setStipulationId] = useState(initialSegment?.stipulation_id ?? "");
  const [participantIds, setParticipantIds] = useState<string[]>(() =>
    getInitialParticipantIds(options, initialSegment),
  );
  const [genderFilter, setGenderFilter] = useState<MatchGenderFilter>(() =>
    getInitialGenderFilter(options, initialSegment),
  );
  const [rivalrySuggestions, setRivalrySuggestions] = useState<MatchFeudSuggestion[]>([]);
  const [rivalryNotice, setRivalryNotice] = useState("");
  const [titleId, setTitleId] = useState(initialSegment?.title_id ?? "");
  const [interferenceEnabled, setInterferenceEnabled] = useState(
    Boolean(initialSegment?.interference),
  );
  const [attackerId, setAttackerId] = useState(initialSegment?.interference?.wrestler_id ?? "");
  const [targetId, setTargetId] = useState(
    initialSegment?.interference?.target_wrestler_id ?? "",
  );
  const [pickingSlot, setPickingSlot] = useState<number | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const savingRef = useRef(false);

  const groupsPresent = formatGroups.filter((item) =>
    options.formats.some((format) => getFormatGroup(format) === item.id),
  );
  const wrestlerCount = (format: BookingMatchFormat) =>
    format.team_sizes.reduce((total, size) => total + size, 0);
  const groupFormats = options.formats
    .filter((format) => getFormatGroup(format) === group)
    .sort((first, second) => wrestlerCount(first) - wrestlerCount(second));
  const selectedFormat = options.formats.find((format) => format.id === formatId);
  const availableStipulations = options.stipulations.filter((stipulation) =>
    stipulation.format_ids.includes(formatId),
  );
  const selectedStipulation = availableStipulations.find(
    (stipulation) => stipulation.id === stipulationId,
  );

  const participantSlots =
    selectedFormat?.team_sizes.flatMap((size, teamIndex) =>
      Array.from({ length: size }, (_, memberIndex) => ({
        side: teamIndex + 1,
        member: memberIndex + 1,
        size,
      })),
    ) ?? [];

  function hasValidParticipantSelection(ids: string[]) {
    return (
      participantSlots.length > 0 &&
      ids.length === participantSlots.length &&
      new Set(ids).size === participantSlots.length &&
      ids.every((id) =>
        options.wrestlers.some((wrestler) => wrestler.id === id && wrestler.is_available),
      )
    );
  }

  const hasValidParticipants = hasValidParticipantSelection(participantIds);
  const filledCount = participantIds.filter(Boolean).length;

  const eligibleTitles = getEligibleMatchTitles({
    format: selectedFormat,
    participantIds,
    wrestlers: options.wrestlers,
    titles: options.titles,
  });
  const selectedTitle = eligibleTitles.find((title) => title.id === titleId);
  const hasValidTitle = titleId === "" || selectedTitle !== undefined;

  const eligibleAttackers = getEligibleInterferenceAttackers({
    participantIds,
    wrestlers: options.wrestlers,
  });
  const hasValidInterference =
    !interferenceEnabled ||
    (hasValidParticipants &&
      eligibleAttackers.some((wrestler) => wrestler.id === attackerId) &&
      participantIds.includes(targetId) &&
      attackerId !== targetId);

  const cardWithoutThis =
    BigInt(currentCardCost) - (initialSegment ? BigInt(initialSegment.cost) : 0n);
  const budget = BigInt(budgetAvailable);
  const interferenceCost =
    financesEnabled && interferenceEnabled ? BigInt(options.interference_cost) : 0n;
  const stipulationCost =
    financesEnabled && selectedStipulation ? BigInt(selectedStipulation.cost) : 0n;
  const matchCost = stipulationCost + interferenceCost;
  const projectedCost = cardWithoutThis + matchCost;
  const exceedsBudget = financesEnabled && projectedCost > budget;

  const canSave =
    Boolean(selectedFormat) &&
    Boolean(selectedStipulation) &&
    hasValidParticipants &&
    hasValidTitle &&
    hasValidInterference &&
    !exceedsBudget;

  const todo = !selectedFormat
    ? "Choose a match format"
    : !hasValidParticipants
      ? `Fill ${participantSlots.length - filledCount || "every"} wrestler ${participantSlots.length - filledCount === 1 ? "slot" : "slots"}`
      : !selectedStipulation
        ? "Choose a stipulation"
        : !hasValidTitle
          ? "Choose a compatible title or No title"
          : !hasValidInterference
            ? "Choose the attacker and the target"
            : exceedsBudget
              ? "Bring the card under the budget"
              : "";

  // Wrestlers sharing an active rivalry with someone already in the match
  const rivalsOfSelection = new Set(
    options.feuds
      .filter((feud) => feud.members.some((member) => participantIds.includes(member.wrestler_id)))
      .flatMap((feud) => feud.members.map((member) => member.wrestler_id)),
  );

  // Rivalries that can go straight into the empty slots
  const isMultiWay = (selectedFormat?.team_sizes.length ?? 0) > 2;
  const feudFits = getMatchFeudFits({
    format: selectedFormat,
    participantIds,
    genderFilter,
    wrestlers: options.wrestlers,
    feuds: options.feuds,
  });

  function applyFeudFit(fit: MatchFeudSuggestion) {
    applyParticipantSelection(fit.participantIds);
    setRivalrySuggestions([]);

    const first = options.wrestlers.find((wrestler) => wrestler.id === fit.participantIds[0]);
    if (first && (first.gender === "male" || first.gender === "female") &&
        fit.participantIds.every((id) => options.wrestlers.find((w) => w.id === id)?.gender === first.gender)) {
      setGenderFilter(first.gender);
    }

    setRivalryNotice(
      `${isMultiWay ? "Added" : "Booked"} ${fit.label} from an active rivalry. You can change these picks.`,
    );
  }

  function applyInterferenceSelection(selection: BookingMatchInterferenceInput) {
    setAttackerId(selection.wrestler_id);
    setTargetId(selection.target_wrestler_id);
  }

  function resolveInterferenceSelection(nextIds: string[]): BookingMatchInterferenceInput {
    if (!hasValidParticipantSelection(nextIds)) return emptyInterference;

    const nextAttackers = getEligibleInterferenceAttackers({
      participantIds: nextIds,
      wrestlers: options.wrestlers,
    });

    if (nextAttackers.some((wrestler) => wrestler.id === attackerId)) {
      return {
        wrestler_id: attackerId,
        target_wrestler_id: nextIds.includes(targetId)
          ? targetId
          : (getSuggestedInterferenceTargetId({
              attackerId,
              participantIds: nextIds,
              feuds: options.feuds,
            }) ?? ""),
      };
    }

    return (
      getSuggestedInterference({
        participantIds: nextIds,
        wrestlers: options.wrestlers,
        feuds: options.feuds,
      }) ?? emptyInterference
    );
  }

  function applyParticipantSelection(nextIds: string[]) {
    setParticipantIds(nextIds);

    if (titleId) {
      const nextEligibleTitles = getEligibleMatchTitles({
        format: selectedFormat,
        participantIds: nextIds,
        wrestlers: options.wrestlers,
        titles: options.titles,
      });
      setTitleId(resolveTitleSelection(nextEligibleTitles, titleId));
    }

    if (interferenceEnabled) {
      applyInterferenceSelection(resolveInterferenceSelection(nextIds));
    }

    setSaveError("");
  }

  function applyRivalrySuggestion(suggestion: MatchFeudSuggestion) {
    applyParticipantSelection(suggestion.participantIds);
    setRivalrySuggestions([]);

    const addedNames = suggestion.addedWrestlerIds
      .map((id) => options.wrestlers.find((wrestler) => wrestler.id === id)?.name ?? "Unknown wrestler")
      .join(", ");

    setRivalryNotice(`Added ${addedNames} from an active rivalry. You can change these picks.`);
  }

  function handleFormatChange(nextFormatId: string) {
    if (nextFormatId === formatId) return;

    const nextFormat = options.formats.find((format) => format.id === nextFormatId);
    const participantCount = nextFormat?.team_sizes.reduce((total, size) => total + size, 0) ?? 0;

    setFormatId(nextFormatId);
    setStipulationId("");
    setParticipantIds(Array<string>(participantCount).fill(""));
    setTitleId("");
    setRivalrySuggestions([]);
    setRivalryNotice("");
    applyInterferenceSelection(emptyInterference);
    setSaveError("");
  }

  function handleGenderFilterChange(value: MatchGenderFilter) {
    setGenderFilter(value);
    setRivalrySuggestions([]);
    setRivalryNotice("");
  }

  function handleParticipantChange(index: number, wrestlerId: string): string[] | null {
    if (index < 0 || index >= participantSlots.length) return null;

    const wrestler = options.wrestlers.find((item) => item.id === wrestlerId);

    if (
      wrestlerId &&
      (!wrestler?.is_available ||
        participantIds.some((id, currentIndex) => id === wrestlerId && currentIndex !== index))
    ) {
      return null;
    }

    const nextIds = participantSlots.map((_, currentIndex) =>
      currentIndex === index ? wrestlerId : (participantIds[currentIndex] ?? ""),
    );

    let nextGenderFilter = genderFilter;

    if (
      wrestler &&
      !participantIds.some(Boolean) &&
      (wrestler.gender === "male" || wrestler.gender === "female")
    ) {
      nextGenderFilter = wrestler.gender;
      setGenderFilter(nextGenderFilter);
    }

    setRivalryNotice("");
    setRivalrySuggestions([]);

    if (!wrestlerId) {
      applyParticipantSelection(nextIds);
      return nextIds;
    }

    const suggestions = getMatchFeudSuggestions({
      format: selectedFormat,
      participantIds: nextIds,
      changedIndex: index,
      genderFilter: nextGenderFilter,
      wrestlers: options.wrestlers,
      feuds: options.feuds,
    });

    if (suggestions.length === 1) {
      applyRivalrySuggestion(suggestions[0]);
      return suggestions[0].participantIds;
    }

    applyParticipantSelection(nextIds);

    if (suggestions.length > 1) setRivalrySuggestions(suggestions);

    return nextIds;
  }

  function handleInterferenceChange(enabled: boolean) {
    setInterferenceEnabled(enabled);
    applyInterferenceSelection(enabled ? resolveInterferenceSelection(participantIds) : emptyInterference);
    setSaveError("");
  }

  function handleAttackerChange(nextAttackerId: string) {
    setAttackerId(nextAttackerId);

    if (!nextAttackerId) {
      setTargetId("");
    } else {
      const suggestedTargetId = getSuggestedInterferenceTargetId({
        attackerId: nextAttackerId,
        participantIds,
        feuds: options.feuds,
      });
      setTargetId(suggestedTargetId ?? (participantIds.includes(targetId) ? targetId : ""));
    }

    setSaveError("");
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!canSave || savingRef.current) return;

    savingRef.current = true;
    setIsSaving(true);
    onSavingChange?.(true);
    setSaveError("");

    try {
      const input: AddBookingMatchInput = {
        careerId,
        eventId,
        segmentId,
        formatId,
        stipulationId,
        titleId: titleId || null,
        interference: interferenceEnabled
          ? { wrestler_id: attackerId, target_wrestler_id: targetId }
          : null,
        participants: participantSlots.map((slot, index) => ({
          wrestler_id: participantIds[index] ?? "",
          side: slot.side,
        })),
      };

      if (isEditing) {
        await updateMatch(input);
      } else {
        await addMatch(input);
      }

      onSaved();
    } catch (error: unknown) {
      setSaveError(getSaveErrorMessage(error));
    } finally {
      savingRef.current = false;
      setIsSaving(false);
      onSavingChange?.(false);
    }
  }

  function wrestlerById(id: string | undefined) {
    return id ? options.wrestlers.find((wrestler) => wrestler.id === id) : undefined;
  }

  // ── Head preview ──
  const sides = (selectedFormat?.team_sizes ?? []).map((_, sideIndex) =>
    participantSlots
      .map((slot, index) => ({ slot, wrestler: wrestlerById(participantIds[index]) }))
      .filter(({ slot, wrestler }) => slot.side === sideIndex + 1 && wrestler)
      .map(({ wrestler }) => wrestler!),
  );
  const filledSides = sides.filter((side) => side.length > 0);
  const headTitle =
    filledSides.length === 0 ? (
      isEditing ? "Edit match" : "New match"
    ) : sides.length > 2 ? (
      selectedFormat?.name
    ) : (
      sides.map((side, index) => (
        <span key={index}>
          {index > 0 && <span className="booking-editor__vs-word"> vs </span>}
          {side.length ? side.map((wrestler) => wrestler.name).join(" & ") : "TBD"}
        </span>
      ))
    );
  const meta = [
    selectedFormat?.name ?? "Format",
    selectedStipulation?.name ?? "stipulation",
    selectedTitle ? selectedTitle.name : "no title",
  ].join(" · ");

  // ── Picker list for the slot being filled ──
  const pickerWrestlers: PickerWrestler[] =
    pickingSlot === null
      ? []
      : options.wrestlers.map((wrestler) => {
          const slotIndex = participantIds.indexOf(wrestler.id);
          const state: PickerWrestler["state"] =
            slotIndex === pickingSlot
              ? "here"
              : slotIndex >= 0 || !wrestler.is_available
                ? "blocked"
                : "free";

          return {
            id: wrestler.id,
            name: wrestler.name,
            image_url: wrestler.image_url,
            gender: wrestler.gender === "male" || wrestler.gender === "female" ? wrestler.gender : undefined,
            state,
            reason: slotIndex >= 0 && slotIndex !== pickingSlot ? "In this match" : !wrestler.is_available ? "Booked" : undefined,
            isBooked: !wrestler.is_available && slotIndex < 0,
            inRivalry: rivalsOfSelection.has(wrestler.id),
          };
        });

  function slotLabel(slot: { side: number; member: number; size: number }) {
    const isTeam = slot.size > 1;
    return isTeam ? `Team ${slot.side} · Wrestler ${slot.member}` : `Side ${slot.side}`;
  }

  return (
    <>
      <form className="booking-editor__form" onSubmit={handleSubmit} aria-busy={isSaving}>
        <EditorHead
          headingId={headingId}
          kind="match"
          kicker={`Segment ${position} · ${isEditing ? "Edit match" : "New match"}`}
          title={headTitle}
          isEmpty={filledSides.length === 0}
          meta={meta}
          sides={sides.map((side) => side.map((wrestler) => ({ id: wrestler.id, image_url: wrestler.image_url })))}
          isBusy={isSaving}
          onClose={onCancel}
        />

        <fieldset className="booking-editor__body" disabled={isSaving}>
          <legend className="booking-editor__sr">Match</legend>

          <EditorStep
            number={1}
            title="Format"
            note={selectedFormat?.name ?? "How many wrestlers and sides"}
            isDone={Boolean(selectedFormat)}
          >
            {groupsPresent.length > 1 && (
              <div className="booking-editor__tabs" role="group" aria-label="Format type">
                {groupsPresent.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={group === item.id}
                    onClick={() => setGroup(item.id)}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            )}
            <div className="booking-editor__formats" role="radiogroup" aria-label="Match format">
              {groupFormats.map((format) => {
                const wrestlers = format.team_sizes.reduce((total, size) => total + size, 0);
                const isTeams = format.team_sizes.some((size) => size > 1);

                return (
                  <button
                    key={format.id}
                    type="button"
                    role="radio"
                    aria-checked={formatId === format.id}
                    className="booking-editor__tile"
                    onClick={() => handleFormatChange(format.id)}
                  >
                    <span className="booking-editor__diagram" aria-hidden="true">
                      {format.team_sizes.map((size, index) => (
                        <span key={index}>
                          {index > 0 && <em>vs</em>}
                          {Array.from({ length: size }, (_, dot) => (
                            <i key={dot} />
                          ))}
                        </span>
                      ))}
                    </span>
                    <b>{format.name}</b>
                    <small>
                      {wrestlers} wrestlers · {format.team_sizes.length} {isTeams ? "teams" : "sides"}
                    </small>
                  </button>
                );
              })}
            </div>
          </EditorStep>

          <EditorStep
            number={2}
            title="Wrestlers"
            note={
              selectedFormat
                ? `${filledCount} / ${participantSlots.length} picked`
                : "Choose a format first"
            }
            isDone={hasValidParticipants}
          >
            {!selectedFormat ? (
              <p className="booking-editor__hint">The slots appear once you pick a format.</p>
            ) : (
              <>
                <div
                  className={`booking-editor__sides${selectedFormat.team_sizes.length === 2 ? " is-duel" : ""}`}
                >
                  {selectedFormat.team_sizes.map((_, sideIndex) => (
                    <div key={sideIndex} className="booking-editor__side">
                      {sideIndex > 0 && selectedFormat.team_sizes.length === 2 && (
                        <span className="booking-editor__side-vs" aria-hidden="true">
                          VS
                        </span>
                      )}
                      {participantSlots.map((slot, index) =>
                        slot.side !== sideIndex + 1 ? null : (
                          <WrestlerSlot
                            key={index}
                            wrestler={wrestlerById(participantIds[index])}
                            label={slotLabel(slot)}
                            note={
                              participantIds[index] && rivalsOfSelection.has(participantIds[index]) &&
                              options.feuds.some(
                                (feud) =>
                                  feud.members.some((m) => m.wrestler_id === participantIds[index]) &&
                                  feud.members.some(
                                    (m) => m.wrestler_id !== participantIds[index] && participantIds.includes(m.wrestler_id),
                                  ),
                              )
                                ? `${slotLabel(slot)} · Rivalry`
                                : undefined
                            }
                            disabled={isSaving}
                            onPick={() => setPickingSlot(index)}
                            onClear={() => handleParticipantChange(index, "")}
                          />
                        ),
                      )}
                    </div>
                  ))}
                </div>

                {feudFits.length > 0 && (
                  <div className="booking-editor__assist">
                    <p>
                      <Flame size={16} aria-hidden="true" />
                      {!isMultiWay
                        ? "Active rivalries that fit:"
                        : filledCount > 0
                          ? "Add another rivalry to the empty sides:"
                          : "Add active rivalries, two sides each:"}
                    </p>
                    <div>
                      {feudFits.map((fit) => (
                        <button
                          key={fit.feudId}
                          type="button"
                          disabled={isSaving}
                          onClick={() => applyFeudFit(fit)}
                        >
                          {fit.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {rivalrySuggestions.length > 1 && (
                  <div className="booking-editor__assist">
                    <p>
                      <Flame size={16} aria-hidden="true" />
                      Several active rivalries fit. Fill the empty slots with one:
                    </p>
                    <div>
                      {rivalrySuggestions.map((suggestion) => (
                        <button
                          key={suggestion.feudId}
                          type="button"
                          onClick={() => applyRivalrySuggestion(suggestion)}
                        >
                          {suggestion.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {rivalryNotice && (
                  <p className="booking-editor__notice" role="status">
                    <Flame size={16} aria-hidden="true" />
                    {rivalryNotice}
                  </p>
                )}
              </>
            )}
          </EditorStep>

          <EditorStep
            number={3}
            title="Stipulation"
            note={selectedStipulation?.name ?? (selectedFormat ? `${availableStipulations.length} for this format` : "Choose a format first")}
            isDone={Boolean(selectedStipulation)}
          >
            {!selectedFormat ? (
              <p className="booking-editor__hint">Each format has its own stipulations.</p>
            ) : availableStipulations.length === 0 ? (
              <p className="booking-editor__hint">No stipulations are available for this format.</p>
            ) : (
              <div className="booking-editor__stips" role="radiogroup" aria-label="Stipulation">
                {availableStipulations.map((stipulation) => {
                  const isOver =
                    financesEnabled &&
                    stipulation.id !== stipulationId &&
                    cardWithoutThis + interferenceCost + BigInt(stipulation.cost) > budget;

                  return (
                    <button
                      key={stipulation.id}
                      type="button"
                      role="radio"
                      aria-checked={stipulationId === stipulation.id}
                      className={`booking-editor__stip${isOver ? " is-over" : ""}`}
                      onClick={() => {
                        setStipulationId(stipulation.id);
                        setSaveError("");
                      }}
                    >
                      <span className="booking-editor__stip-art" aria-hidden="true">
                        <CareerSetupArtwork src={stipulation.image_url} fallback={null} />
                      </span>
                      {stipulationId === stipulation.id && (
                        <span className="booking-editor__check" aria-hidden="true">
                          <Check size={14} />
                        </span>
                      )}
                      <b>{stipulation.name}</b>
                      {financesEnabled && (
                        <small>
                          {BigInt(stipulation.cost) === 0n ? "Free" : formatMoney(stipulation.cost)}
                          {isOver && <span> · over budget</span>}
                        </small>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </EditorStep>

          <EditorStep
            number={4}
            title="On the line"
            note={selectedTitle ? selectedTitle.name : "Title and interference"}
            isDone={hasValidParticipants && hasValidTitle && hasValidInterference}
          >
            {!hasValidParticipants ? (
              <p className="booking-editor__hint">
                Fill every wrestler slot to see the titles they can fight for.
              </p>
            ) : (
              <div className="booking-editor__belts" role="radiogroup" aria-label="Championship">
                <button
                  type="button"
                  role="radio"
                  aria-checked={titleId === ""}
                  className="booking-editor__belt is-none"
                  onClick={() => {
                    setTitleId("");
                    setSaveError("");
                  }}
                >
                  <span className="booking-editor__belt-art" aria-hidden="true">
                    <X size={26} strokeWidth={1.5} />
                  </span>
                  <b>No title</b>
                  <small>Non-title match</small>
                </button>
                {eligibleTitles.map((title) => (
                  <button
                    key={title.id}
                    type="button"
                    role="radio"
                    aria-checked={titleId === title.id}
                    className="booking-editor__belt"
                    onClick={() => {
                      setTitleId(title.id);
                      setSaveError("");
                    }}
                  >
                    <span className="booking-editor__belt-art" aria-hidden="true">
                      <CareerSetupArtwork
                        src={title.image_url}
                        fallback={<Trophy size={28} strokeWidth={1.3} />}
                      />
                    </span>
                    <b>{title.name}</b>
                    <small>
                      {title.is_vacant
                        ? "Vacant"
                        : title.holders.length
                          ? title.holders.map((holder) => holder.name).join(" & ")
                          : "Holder unavailable"}
                    </small>
                  </button>
                ))}
                {eligibleTitles.length === 0 && (
                  <p className="booking-editor__hint">
                    No championship fits this format and these wrestlers.
                  </p>
                )}
              </div>
            )}

            <div className={`booking-editor__switch${interferenceEnabled ? " is-on" : ""}`}>
              <label htmlFor={switchId}>
                <Hand size={20} aria-hidden="true" />
                <span>
                  <b>Interference</b>
                  <small>Someone off the card attacks a wrestler in the match.</small>
                </span>
                {financesEnabled && (
                  <em>+{formatMoney(options.interference_cost)}</em>
                )}
              </label>
              <input
                id={switchId}
                type="checkbox"
                role="switch"
                checked={interferenceEnabled}
                onChange={(event) => handleInterferenceChange(event.target.checked)}
              />
            </div>

            {interferenceEnabled &&
              (!hasValidParticipants ? (
                <p className="booking-editor__hint">Fill every wrestler slot first.</p>
              ) : eligibleAttackers.length === 0 ? (
                <p className="booking-editor__hint">
                  Nobody is free to interfere. Turn off Interference or change the card.
                </p>
              ) : (
                <div className="booking-editor__attack">
                  <label>
                    <span>Attacker</span>
                    <select
                      value={attackerId}
                      required
                      onChange={(event) => handleAttackerChange(event.target.value)}
                    >
                      <option value="">Choose the attacker</option>
                      {eligibleAttackers.map((wrestler) => (
                        <option key={wrestler.id} value={wrestler.id}>
                          {wrestler.name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <span className="booking-editor__arrow" aria-hidden="true">
                    →
                  </span>
                  <label>
                    <span>Target</span>
                    <select
                      value={targetId}
                      required
                      onChange={(event) => {
                        setTargetId(event.target.value);
                        setSaveError("");
                      }}
                    >
                      <option value="">Choose the target</option>
                      {participantIds.map((id) => {
                        const wrestler = wrestlerById(id);
                        return wrestler ? (
                          <option key={id} value={id}>
                            {wrestler.name}
                          </option>
                        ) : null;
                      })}
                    </select>
                  </label>
                  <p className="booking-editor__hint">
                    The attacker can't wrestle, cut a promo or interfere anywhere else on this show.
                  </p>
                </div>
              ))}
          </EditorStep>

          {saveError && (
            <p className="booking-editor__error" role="alert">
              {saveError}
            </p>
          )}
        </fieldset>

        <EditorFoot
          kind="match"
          financesEnabled={financesEnabled}
          segmentCost={matchCost}
          cardTotal={projectedCost}
          budget={budget}
          todo={todo}
          isSaving={isSaving}
          isEditing={isEditing}
          canSave={canSave}
          readinessId={readinessId}
          onCancel={onCancel}
        />
      </form>

      {pickingSlot !== null && participantSlots[pickingSlot] && (
        <WrestlerPickerDialog
          kicker={slotLabel(participantSlots[pickingSlot])}
          wrestlers={pickerWrestlers}
          genderFilter={genderFilter}
          onGenderFilterChange={handleGenderFilterChange}
          progress={`${filledCount} / ${participantSlots.length} picked`}
          onPick={(id) => {
            const index = pickingSlot;
            const isUnpick = participantIds[index] === id;
            const applied = handleParticipantChange(index, isUnpick ? "" : id);
            setPickingSlot(isUnpick || !applied ? null : nextEmptySlot(applied, index));
          }}
          onClose={() => setPickingSlot(null)}
        />
      )}
    </>
  );
}
