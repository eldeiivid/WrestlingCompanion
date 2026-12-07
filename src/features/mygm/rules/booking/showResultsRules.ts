import type { CloseBookingShowInput } from "../../types/booking/bookingResults.types";
export function getShowFinalBalance(
  currentBalance: string,
  change: string,
): string | null {
  if (!/^-?\d+$/.test(currentBalance) || !/^-?\d+$/.test(change)) {
    return null;
  }

  const current = BigInt(currentBalance);
  const difference = BigInt(change);

  const minimum = BigInt("-9223372036854775808");
  const maximum = BigInt("9223372036854775807");

  if (difference < minimum || difference > maximum) {
    return null;
  }

  const finalBalance = current + difference;

  if (finalBalance < BigInt(0) || finalBalance > maximum) {
    return null;
  }

  return finalBalance.toString();
}


export const SHOW_MONEY_MAX = 9223372036854775807n;

export function getShowFinances(openingBudget: string, cardCost: string, moneyIncome: string) {
  const values = [openingBudget, cardCost, moneyIncome];
  if (!values.every(value => typeof value === "string" && /^\d+$/.test(value))) return null;
  const [opening, cost, income] = values.map(value => BigInt(value));
  if ([opening, cost, income].some(value => value > SHOW_MONEY_MAX) || cost > opening) return null;
  const final = opening - cost + income;
  if (final > SHOW_MONEY_MAX) return null;
  return { openingBudget: opening.toString(), cardCost: cost.toString(), moneyIncome: income.toString(), netChange: (income - cost).toString(), finalMoney: final.toString() };
}

export function restoreShowIncome(version: unknown, show: unknown) {
  if (typeof show !== "object" || show === null) return { moneyIncome: "", fansChange: "" };
  const value = show as Record<string, unknown>;
  const fansChange = typeof value.fansChange === "string" && /^-?\d*$/.test(value.fansChange) ? value.fansChange : "";
  if (version !== 3) return { moneyIncome: "", fansChange, incomeNeedsReentry: true };
  return {
    moneyIncome: typeof value.moneyIncome === "string" && /^\d*$/.test(value.moneyIncome) ? value.moneyIncome : "",
    fansChange,
    incomeNeedsReentry: value.incomeNeedsReentry === true,
  };
}

export function buildShowResultsPayload(input: CloseBookingShowInput) {
  if (input.draft.eventId !== input.eventId) throw new Error("The results belong to a different show.");
  const finances = input.financesEnabled ? getShowFinances(input.currentMoney, input.cardCost, input.draft.show.moneyIncome) : null;
  if (input.financesEnabled && (!finances || input.draft.show.incomeNeedsReentry)) {
    throw new Error("Enter valid non-negative Show income. The opening budget must cover the card cost and all amounts must fit the supported range.");
  }
  const finalFans = input.fansEnabled ? getShowFinalBalance(input.currentFans, input.draft.show.fansChange) : null;
  if (input.fansEnabled && finalFans === null) throw new Error("Enter a valid fan change within the supported range.");
  return {
    version: 3,
    eventId: input.eventId,
    matches: input.draft.matches,
    promos: input.draft.promos,
    feuds: input.draft.feuds,
    show: {
      moneyIncome: finances?.moneyIncome ?? "",
      expectedMoney: finances?.openingBudget ?? "",
      expectedCardCost: finances?.cardCost ?? "",
      finalMoney: finances?.finalMoney ?? "",
      fansChange: input.fansEnabled ? input.draft.show.fansChange : "",
      finalFans: finalFans ?? "",
    },
  };
}
