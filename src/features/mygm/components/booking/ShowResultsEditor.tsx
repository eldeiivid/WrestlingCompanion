import { useId, useState } from "react";
import { Coins, Users } from "lucide-react";

import { getShowFinalBalance, getShowFinances } from "../../rules/booking/showResultsRules";
import type { BookingShowResultDraft } from "../../types/booking/bookingResults.types";
import { formatCount, formatMoney } from "./bookingPresentation";
import { MiniStars } from "./BookingResultForms";

import "./ShowResultsEditor.scss";

interface RatedMatch {
  id: string;
  title: string;
  stars: number;
}

interface ShowResultsEditorProps {
  showRating: number | null;
  ratedMatches: RatedMatch[];
  result: BookingShowResultDraft;
  currentMoney: string;
  cardCost: string;
  currentFans: string;
  // Money reported by Ad Break promos: already part of the show income
  promoMoney: bigint;
  financesEnabled: boolean;
  fansEnabled: boolean;
  disabled?: boolean;
  onResultChange: (changes: Partial<BookingShowResultDraft>) => void;
}

const isWhole = (value: string) => /^-?\d+$/.test(value);

function signed(value: bigint, money: boolean) {
  const abs = value < 0n ? -value : value;
  const text = money ? formatMoney(abs) : formatCount(abs);
  return value > 0n ? `+${text}` : value < 0n ? `−${text}` : text;
}

// Show totals (c-booking-results.html §2): the rating from the matches, then the money and fans
// ledgers with what the game reported
export default function ShowResultsEditor({
  showRating,
  ratedMatches,
  result,
  currentMoney,
  cardCost,
  currentFans,
  promoMoney,
  financesEnabled,
  fansEnabled,
  disabled = false,
  onResultChange,
}: ShowResultsEditorProps) {
  const fieldId = useId();
  const [fansLost, setFansLost] = useState(() => result.fansChange.startsWith("-"));

  const finances = getShowFinances(currentMoney, cardCost, result.moneyIncome);
  const finalMoney = finances?.finalMoney ?? null;
  const finalFans = getShowFinalBalance(currentFans, result.fansChange);
  const invalidMoney = result.moneyIncome !== "" && finalMoney === null;
  const invalidFans = result.fansChange !== "" && result.fansChange !== "-" && finalFans === null;
  const fansAmount = result.fansChange.replace(/^-/, "");
  const income = isWhole(result.moneyIncome) ? BigInt(result.moneyIncome) : 0n;
  const fansChange = isWhole(result.fansChange) ? BigInt(result.fansChange) : 0n;
  const rounded = showRating === null ? null : Math.round(showRating * 2) / 2;

  function setFans(amount: string, lost: boolean) {
    if (disabled || !/^\d*$/.test(amount)) return;
    onResultChange({ fansChange: amount === "" ? "" : `${lost && amount !== "0" ? "-" : ""}${amount}` });
  }

  return (
    <fieldset className="show-totals" disabled={disabled}>
      <legend className="show-totals__sr">Show totals</legend>

      <section className="show-totals__rating" aria-labelledby={`${fieldId}-rating`}>
        <output className="show-totals__big" aria-labelledby={`${fieldId}-rating`}>
          {showRating === null ? "—" : showRating.toFixed(2)}
          <small> / 5</small>
        </output>
        <div>
          <h3 id={`${fieldId}-rating`} className="show-totals__kick">
            Show rating
          </h3>
          {rounded !== null && <MiniStars value={rounded} />}
          <ul>
            {ratedMatches.map((match) => (
              <li key={match.id}>
                <MiniStars value={match.stars} />
                <b>{match.title}</b>
              </li>
            ))}
          </ul>
          <p className="show-totals__note">Average of the match ratings. Promos don't count.</p>
        </div>
      </section>

      {financesEnabled && (
        <section className="show-totals__ledger" aria-labelledby={`${fieldId}-money-title`}>
          <h3 id={`${fieldId}-money-title`}>
            <Coins size={20} aria-hidden="true" />
            Money
          </h3>
          <div className="show-totals__field">
            <label htmlFor={`${fieldId}-money`}>Show income · what the game paid after the show</label>
            <span className="show-totals__input">
              <span aria-hidden="true">$</span>
              <input
                id={`${fieldId}-money`}
                type="text"
                inputMode="numeric"
                autoComplete="off"
                spellCheck={false}
                placeholder="0"
                value={result.moneyIncome}
                aria-invalid={invalidMoney}
                aria-describedby={invalidMoney ? `${fieldId}-money-error` : undefined}
                onChange={(event) => {
                  if (/^\d*$/.test(event.target.value)) onResultChange({ moneyIncome: event.target.value });
                }}
              />
            </span>
          </div>
          <button
            className="show-totals__quick"
            type="button"
            aria-label="Set show income to zero"
            onClick={() => onResultChange({ moneyIncome: "0" })}
          >
            No income this week
          </button>
          {invalidMoney && (
            <p className="show-totals__error" id={`${fieldId}-money-error`} role="alert">
              Enter a whole number within the supported range. The opening budget must cover the card cost.
            </p>
          )}
          {result.incomeNeedsReentry && (
            <p className="show-totals__error" role="alert">
              This draft used a net money change. Enter the show income again before closing.
            </p>
          )}
          <dl aria-live="polite">
            <div>
              <dt>Opening budget</dt>
              <dd>{formatMoney(currentMoney)}</dd>
            </div>
            <div>
              <dt>Card cost</dt>
              <dd>−{formatMoney(cardCost)}</dd>
            </div>
            <div>
              <dt>Show income</dt>
              <dd className={income > 0n ? "is-up" : undefined}>+{formatMoney(income)}</dd>
            </div>
            {promoMoney > 0n && (
              <div className="is-sub">
                <dt>Of which, Ad Break · already in the income</dt>
                <dd>{formatMoney(promoMoney)}</dd>
              </div>
            )}
            <div className="is-final">
              <dt>Final budget</dt>
              <dd>{finalMoney === null ? "—" : formatMoney(finalMoney)}</dd>
            </div>
          </dl>
        </section>
      )}

      {fansEnabled && (
        <section className="show-totals__ledger" aria-labelledby={`${fieldId}-fans-title`}>
          <h3 id={`${fieldId}-fans-title`}>
            <Users size={20} aria-hidden="true" />
            Fans
          </h3>
          <div className="show-totals__field">
            <span id={`${fieldId}-fans-label`}>Fan change · as the game reported it</span>
            <div className="show-totals__sign" role="group" aria-label="Gained or lost">
              {[false, true].map((lost) => (
                <button
                  key={String(lost)}
                  type="button"
                  aria-pressed={fansLost === lost}
                  onClick={() => {
                    setFansLost(lost);
                    setFans(fansAmount, lost);
                  }}
                >
                  {lost ? "Lost" : "Gained"}
                </button>
              ))}
            </div>
            <span className="show-totals__input">
              <span aria-hidden="true">{fansLost ? "−" : "+"}</span>
              <input
                type="text"
                inputMode="numeric"
                autoComplete="off"
                spellCheck={false}
                placeholder="0"
                value={fansAmount}
                aria-label={`Fans ${fansLost ? "lost" : "gained"}`}
                aria-invalid={invalidFans}
                aria-describedby={invalidFans ? `${fieldId}-fans-error` : undefined}
                onChange={(event) => setFans(event.target.value, fansLost)}
              />
            </span>
          </div>
          <button
            className="show-totals__quick"
            type="button"
            aria-label="Set fan change to zero"
            onClick={() => setFans("0", fansLost)}
          >
            No change in fans
          </button>
          {invalidFans && (
            <p className="show-totals__error" id={`${fieldId}-fans-error`} role="alert">
              The fan total can't go below zero or past the supported range.
            </p>
          )}
          <dl aria-live="polite">
            <div>
              <dt>Current fans</dt>
              <dd>{formatCount(currentFans)}</dd>
            </div>
            <div>
              <dt>Change</dt>
              <dd className={fansChange > 0n ? "is-up" : fansChange < 0n ? "is-bad" : undefined}>
                {signed(fansChange, false)}
              </dd>
            </div>
            <div className="is-final">
              <dt>New total</dt>
              <dd>{finalFans === null ? "—" : formatCount(finalFans)}</dd>
            </div>
          </dl>
        </section>
      )}
    </fieldset>
  );
}
