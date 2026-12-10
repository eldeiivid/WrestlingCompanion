import type {
  BookingPromoRole,
  BookingPromoTypeId,
} from "../../types/booking/booking.types";

interface PromoParticipantSlot {
  label: string;
  role: BookingPromoRole;
}

export function getPromoParticipantSlots(
  typeId: BookingPromoTypeId,
): PromoParticipantSlot[] {
  if (typeId === "call_out") {
    return [
      { label: "Calling wrestler", role: "initiator" },
      { label: "Target wrestler", role: "target" },
    ];
  }

  if (typeId === "tag_call_out") {
    return [
      { label: "Calling team · Wrestler 1", role: "initiator" },
      { label: "Calling team · Wrestler 2", role: "initiator" },
      { label: "Target team · Wrestler 1", role: "target" },
      { label: "Target team · Wrestler 2", role: "target" },
    ];
  }

  return [{ label: "Wrestler", role: "initiator" }];
}

export interface PromoFeudFit {
  feudId: string;
  label: string;
  participantIds: string[];
}

interface PromoFeudFitsInput {
  typeId: BookingPromoTypeId | "";
  participantIds: string[];
  wrestlers: { id: string; name: string; can_initiate: boolean }[];
  feuds: { id: string; members: { wrestler_id: string; side: number }[] }[];
}

// Active rivalries that can fill a Call Out: one side calls, the other is the
// target. Fits must agree with every slot already picked.
export function getPromoFeudFits({
  typeId,
  participantIds,
  wrestlers,
  feuds,
}: PromoFeudFitsInput): PromoFeudFit[] {
  if (typeId !== "call_out" && typeId !== "tag_call_out") {
    return [];
  }

  const slots = getPromoParticipantSlots(typeId);
  const callerSlots = slots.flatMap((slot, index) => (slot.role === "initiator" ? [index] : []));
  const targetSlots = slots.flatMap((slot, index) => (slot.role === "target" ? [index] : []));
  const byId = new Map(wrestlers.map((wrestler) => [wrestler.id, wrestler]));
  const nameOf = (id: string) => byId.get(id)?.name ?? "Unknown wrestler";

  // Place a group into its slots, keeping wrestlers already picked in place.
  function place(next: string[], indexes: number[], members: string[]): boolean {
    const free = members.filter((id) => !indexes.some((index) => next[index] === id));

    for (const index of indexes) {
      if (next[index]) {
        if (!members.includes(next[index])) return false;
        continue;
      }

      const id = free.shift();
      if (!id) return false;
      next[index] = id;
    }

    return free.length === 0;
  }

  const fits: PromoFeudFit[] = [];

  for (const feud of feuds) {
    const sides = [1, 2].map((side) =>
      feud.members.filter((member) => member.side === side).map((member) => member.wrestler_id),
    );

    if (
      feud.members.some((member) => member.side !== 1 && member.side !== 2) ||
      sides.some((ids) => ids.length !== callerSlots.length) ||
      !feud.members.every((member) => byId.has(member.wrestler_id))
    ) {
      continue;
    }

    for (const [callers, targets] of [
      [sides[0], sides[1]],
      [sides[1], sides[0]],
    ]) {
      if (!callers.every((id) => byId.get(id)?.can_initiate)) continue;

      const next = slots.map((_, index) => participantIds[index] ?? "");

      if (!place(next, callerSlots, callers) || !place(next, targetSlots, targets)) continue;
      if (next.every((id, index) => id === (participantIds[index] ?? ""))) continue;

      fits.push({
        feudId: feud.id,
        label: `${callers.map(nameOf).join(" & ")} → ${targets.map(nameOf).join(" & ")}`,
        participantIds: next,
      });
      break;
    }
  }

  return fits;
}
