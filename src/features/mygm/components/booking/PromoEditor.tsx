import { useId, useRef, useState } from "react";
import type { FormEvent } from "react";
import { Check, Flame, Info, Mic2 } from "lucide-react";

import { useBookingCardFeuds } from "../../hooks/booking/useBookingCardFeuds";
import { useBookingPromoOptions } from "../../hooks/booking/useBookingPromoOptions";
import { getPromoFeudFits, getPromoParticipantSlots } from "../../rules/booking/promoRules";
import type { PromoFeudFit } from "../../rules/booking/promoRules";
import { addPromo, updatePromo } from "../../services/booking/bookingService";
import type {
  AddBookingPromoInput,
  BookingEditablePromo,
  BookingPromoOptions,
  BookingPromoTypeId,
  BookingPromoWrestler,
} from "../../types/booking/booking.types";
import BookingDialog from "./BookingDialog";
import {
  EditorFoot,
  EditorHead,
  EditorStep,
  WrestlerPickerDialog,
  WrestlerSlot,
} from "./BookingEditorParts";
import type { PickerWrestler } from "./BookingEditorParts";
import { formatMoney, promoPresentation, nextEmptySlot } from "./bookingPresentation";

import "./BookingEditor.scss";

interface PromoEditorProps {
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

interface PromoEditorFormProps extends PromoEditorProps {
  options: BookingPromoOptions;
  initialSegment: BookingEditablePromo | null;
  headingId: string;
}

function getInitialParticipantIds(segment: BookingEditablePromo | null): string[] {
  if (!segment) return [];

  const initiators = segment.participants.filter((p) => p.role === "initiator");
  const targets = segment.participants.filter((p) => p.role === "target");
  let initiatorIndex = 0;
  let targetIndex = 0;

  return getPromoParticipantSlots(segment.promo_type_id).map((slot) => {
    if (slot.role === "initiator") {
      const id = initiators[initiatorIndex]?.wrestler_id ?? "";
      initiatorIndex += 1;
      return id;
    }

    const id = targets[targetIndex]?.wrestler_id ?? "";
    targetIndex += 1;
    return id;
  });
}

export default function PromoEditor(props: PromoEditorProps) {
  const headingId = useId();
  const { data, segment, isLoading, errorMessage, retry } = useBookingPromoOptions(
    props.careerId,
    props.eventId,
    props.segmentId,
  );

  const canRenderForm =
    !isLoading && !errorMessage && data !== null && (!props.segmentId || segment !== null);

  return (
    <BookingDialog className="booking-editor" labelledBy={headingId} onRequestClose={props.onCancel}>
      {canRenderForm && data ? (
        <PromoEditorForm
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
            kind="promo"
            kicker={`Segment ${props.position} · ${props.segmentId ? "Edit promo" : "New promo"}`}
            title={props.segmentId ? "Edit promo" : "New promo"}
            isEmpty
            meta="Type · who takes the mic"
            sides={[]}
            isBusy={false}
            onClose={props.onCancel}
          />
          <div className="booking-editor__body">
            {isLoading && (
              <p className="booking-editor__state" role="status">
                {props.segmentId ? "Loading promo…" : "Loading promo options…"}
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

function PromoEditorForm({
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
}: PromoEditorFormProps) {
  const isEditing = initialSegment !== null;
  const readinessId = useId();

  const [segmentId] = useState(() => initialSegment?.id ?? crypto.randomUUID());
  const [promoTypeId, setPromoTypeId] = useState<BookingPromoTypeId | "">(
    initialSegment?.promo_type_id ?? "",
  );
  const [participantIds, setParticipantIds] = useState<string[]>(() =>
    getInitialParticipantIds(initialSegment),
  );
  const [pickingSlot, setPickingSlot] = useState<number | null>(null);
  const [rivalryNotice, setRivalryNotice] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const savingRef = useRef(false);

  // Rivalries only speed up picking; if they fail to load the editor still works.
  const feuds = useBookingCardFeuds(careerId, eventId);

  const selectedType = options.types.find((type) => type.id === promoTypeId);
  const slots = selectedType ? getPromoParticipantSlots(selectedType.id) : [];

  const cardWithoutThis =
    BigInt(currentCardCost) - (initialSegment ? BigInt(initialSegment.cost) : 0n);
  const budget = BigInt(budgetAvailable);
  const promoCost = financesEnabled && selectedType ? BigInt(selectedType.cost) : 0n;
  const projectedCost = cardWithoutThis + promoCost;
  const exceedsBudget = financesEnabled && projectedCost > budget;

  const participantsAreValid =
    slots.length > 0 &&
    participantIds.length === slots.length &&
    new Set(participantIds).size === slots.length &&
    participantIds.every((id, index) => {
      const wrestler = options.wrestlers.find((item) => item.id === id);

      if (!wrestler) return false;
      if (slots[index].role === "initiator" && !wrestler.can_initiate) return false;
      return promoTypeId !== "class_change" || wrestler.can_swap_classes;
    });

  const canSave = Boolean(selectedType) && participantsAreValid && !exceedsBudget;
  const missing = slots.length - participantIds.filter(Boolean).length;

  const todo = !selectedType
    ? "Choose a promo type"
    : !participantsAreValid
      ? missing > 0
        ? `Fill ${missing} wrestler ${missing === 1 ? "slot" : "slots"}`
        : "Choose an eligible wrestler for every slot"
      : exceedsBudget
        ? "Bring the card under the budget"
        : "";

  function getUnavailableReason(wrestler: BookingPromoWrestler, index: number): string {
    if (participantIds.some((id, selectedIndex) => id === wrestler.id && selectedIndex !== index)) {
      return "In this promo";
    }

    if (slots[index]?.role === "initiator" && !wrestler.can_initiate) return "Booked";

    if (promoTypeId === "class_change" && !wrestler.can_swap_classes) return "Can't change class";

    return "";
  }

  function handleTypeChange(nextId: BookingPromoTypeId) {
    if (savingRef.current || nextId === promoTypeId) return;

    setPromoTypeId(nextId);
    setParticipantIds(getPromoParticipantSlots(nextId).map(() => ""));
    setRivalryNotice("");
    setSaveError("");
  }

  function handleParticipantChange(index: number, wrestlerId: string): string[] | null {
    if (savingRef.current || index < 0 || index >= slots.length) return null;

    if (wrestlerId) {
      const wrestler = options.wrestlers.find((item) => item.id === wrestlerId);
      if (!wrestler || getUnavailableReason(wrestler, index)) return null;
    }

    const nextIds = slots.map((_, currentIndex) =>
      currentIndex === index ? wrestlerId : (participantIds[currentIndex] ?? ""),
    );

    setRivalryNotice("");
    setSaveError("");

    // One rivalry fits the pick: fill the rest of the Call Out with it.
    const fits = wrestlerId
      ? getPromoFeudFits({ typeId: promoTypeId, participantIds: nextIds, wrestlers: options.wrestlers, feuds })
      : [];

    if (fits.length === 1) {
      applyFeudFit(fits[0]);
      return fits[0].participantIds;
    }

    setParticipantIds(nextIds);
    return nextIds;
  }

  function applyFeudFit(fit: PromoFeudFit) {
    if (savingRef.current) return;

    setParticipantIds(fit.participantIds);
    setRivalryNotice(`Booked ${fit.label} from an active rivalry. You can change these picks.`);
    setSaveError("");
  }

  // Rivalries that can fill the whole Call Out while no slot is picked yet
  const feudFits = participantIds.some(Boolean)
    ? []
    : getPromoFeudFits({ typeId: promoTypeId, participantIds, wrestlers: options.wrestlers, feuds });

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!canSave || !selectedType || savingRef.current) return;

    savingRef.current = true;
    setIsSaving(true);
    onSavingChange?.(true);
    setSaveError("");

    try {
      const input: AddBookingPromoInput = {
        careerId,
        eventId,
        segmentId,
        promoTypeId: selectedType.id,
        participants: slots.map((slot, index) => ({
          wrestler_id: participantIds[index] ?? "",
          role: slot.role,
        })),
      };

      if (isEditing) {
        await updatePromo(input);
      } else {
        await addPromo(input);
      }

      onSaved();
    } catch (error: unknown) {
      const message =
        typeof error === "object" &&
        error !== null &&
        "code" in error &&
        error.code === "P0001" &&
        "message" in error &&
        typeof error.message === "string"
          ? error.message
          : "Unable to save the promo. Please try again.";

      setSaveError(message);
    } finally {
      savingRef.current = false;
      setIsSaving(false);
      onSavingChange?.(false);
    }
  }

  const wrestlerById = (id: string | undefined) =>
    id ? options.wrestlers.find((wrestler) => wrestler.id === id) : undefined;

  const speakers = slots
    .map((slot, index) => ({ slot, wrestler: wrestlerById(participantIds[index]) }))
    .filter(({ slot, wrestler }) => slot.role === "initiator" && wrestler)
    .map(({ wrestler }) => wrestler!);
  const targets = slots
    .map((slot, index) => ({ slot, wrestler: wrestlerById(participantIds[index]) }))
    .filter(({ slot, wrestler }) => slot.role === "target" && wrestler)
    .map(({ wrestler }) => wrestler!);

  const headTitle =
    speakers.length === 0 && targets.length === 0 ? (
      selectedType?.name ?? (isEditing ? "Edit promo" : "New promo")
    ) : (
      <>
        {speakers.map((wrestler) => wrestler.name).join(" & ") || "TBD"}
        {targets.length > 0 && (
          <span className="booking-editor__vs-word"> → {targets.map((w) => w.name).join(" & ")}</span>
        )}
      </>
    );

  const pickerWrestlers: PickerWrestler[] =
    pickingSlot === null
      ? []
      : options.wrestlers.map((wrestler) => {
          const isHere = participantIds[pickingSlot] === wrestler.id;
          const reason = isHere ? "" : getUnavailableReason(wrestler, pickingSlot);

          return {
            id: wrestler.id,
            name: wrestler.name,
            image_url: wrestler.image_url,
            state: isHere ? "here" : reason ? "blocked" : "free",
            reason: reason || undefined,
            isBooked: reason === "Booked",
          };
        });

  const SelectedIcon = selectedType ? promoPresentation[selectedType.id].icon : Mic2;

  return (
    <>
      <form className="booking-editor__form" onSubmit={handleSubmit} aria-busy={isSaving}>
        <EditorHead
          headingId={headingId}
          kind="promo"
          kicker={`Segment ${position} · ${selectedType?.name ?? (isEditing ? "Edit promo" : "New promo")}`}
          title={headTitle}
          isEmpty={speakers.length === 0 && targets.length === 0}
          meta={selectedType ? promoPresentation[selectedType.id].description : "Type · who takes the mic"}
          sides={[speakers, targets].map((side) => side.map((w) => ({ id: w.id, image_url: w.image_url })))}
          isBusy={isSaving}
          onClose={onCancel}
        />

        <fieldset className="booking-editor__body" disabled={isSaving}>
          <legend className="booking-editor__sr">Promo</legend>

          <EditorStep
            number={1}
            title="Promo type"
            note={selectedType?.name ?? "What happens on the mic"}
            isDone={Boolean(selectedType)}
          >
            {options.types.length === 0 ? (
              <p className="booking-editor__hint">No promo types are available for this show.</p>
            ) : (
              <div className="booking-editor__types" role="radiogroup" aria-label="Promo type">
                {options.types.map((type) => {
                  const { icon: Icon, description } = promoPresentation[type.id];
                  const isOver =
                    financesEnabled &&
                    type.id !== promoTypeId &&
                    cardWithoutThis + BigInt(type.cost) > budget;

                  return (
                    <button
                      key={type.id}
                      type="button"
                      role="radio"
                      aria-checked={promoTypeId === type.id}
                      className={`booking-editor__type${isOver ? " is-over" : ""}`}
                      onClick={() => handleTypeChange(type.id)}
                    >
                      <span className="booking-editor__type-icon" aria-hidden="true">
                        <Icon size={22} strokeWidth={1.6} />
                      </span>
                      <span className="booking-editor__type-copy">
                        <b>{type.name}</b>
                        <small>{description}</small>
                      </span>
                      {financesEnabled && (
                        <em>
                          {BigInt(type.cost) === 0n ? "Free" : formatMoney(type.cost)}
                          {isOver && <span> · over budget</span>}
                        </em>
                      )}
                      {promoTypeId === type.id && (
                        <span className="booking-editor__check" aria-hidden="true">
                          <Check size={14} />
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </EditorStep>

          <EditorStep
            number={2}
            title="Wrestlers"
            note={selectedType ? `${slots.length - missing} / ${slots.length} picked` : "Choose a type first"}
            isDone={participantsAreValid}
          >
            {!selectedType ? (
              <p className="booking-editor__hint">The slots depend on the promo type.</p>
            ) : (
              <>
                <div className={`booking-editor__sides${slots.some((s) => s.role === "target") ? " is-duel" : ""}`}>
                  {(["initiator", "target"] as const).map((role) =>
                    slots.some((slot) => slot.role === role) ? (
                      <div key={role} className="booking-editor__side">
                        {role === "target" && (
                          <span className="booking-editor__side-vs" aria-hidden="true">
                            →
                          </span>
                        )}
                        {slots.map((slot, index) =>
                          slot.role !== role ? null : (
                            <WrestlerSlot
                              key={index}
                              wrestler={wrestlerById(participantIds[index])}
                              label={slot.label}
                              disabled={isSaving}
                              onPick={() => setPickingSlot(index)}
                              onClear={() => handleParticipantChange(index, "")}
                            />
                          ),
                        )}
                      </div>
                    ) : null,
                  )}
                </div>
                {feudFits.length > 0 && (
                  <div className="booking-editor__assist">
                    <p>
                      <Flame size={16} aria-hidden="true" />
                      Active rivalries that fit:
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
                {rivalryNotice && (
                  <p className="booking-editor__notice" role="status">
                    <Flame size={16} aria-hidden="true" />
                    {rivalryNotice}
                  </p>
                )}
                <p className="booking-editor__hint">
                  A wrestler can perform one promo and still be the target of another Call Out.
                </p>
                {(promoTypeId === "class_change" || promoTypeId === "turn") && (
                  <p className="booking-editor__notice">
                    <SelectedIcon size={16} aria-hidden="true" />
                    {promoTypeId === "class_change"
                      ? "Needs an in-ring level of at least 15 and two different classes. The classes swap when the show closes."
                      : "The wrestler's role changes when the show closes."}
                  </p>
                )}
              </>
            )}
          </EditorStep>

          {saveError && (
            <p className="booking-editor__error" role="alert">
              <Info size={16} aria-hidden="true" />
              {saveError}
            </p>
          )}
        </fieldset>

        <EditorFoot
          kind="promo"
          financesEnabled={financesEnabled}
          segmentCost={promoCost}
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

      {pickingSlot !== null && slots[pickingSlot] && (
        <WrestlerPickerDialog
          kicker={slots[pickingSlot].label}
          wrestlers={pickerWrestlers}
          progress={`${slots.length - missing} / ${slots.length} picked`}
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
