import { useId, useState } from "react";
import type { ReactNode } from "react";
import { Banknote, Users } from "lucide-react";

import SeasonStepBar from "./SeasonStepBar";
import { useSaveSeasonBalances } from "../../hooks/season-draft/useSaveSeasonBalances";

import type {
  SaveSeasonBalancesResult,
  SeasonTransitionData,
} from "../../types/season-draft/seasonDraft.types";

import "./SeasonDraftSteps.scss";

interface SeasonBalancesStepProps {
  data: SeasonTransitionData;
  retainedCount: number;
  draftedCount: number;
  onBack: () => void;
  onSaved: (result: SaveSeasonBalancesResult) => void;
}

const numberFormatter = new Intl.NumberFormat("en-US");
const moneyFormatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

// Whole numbers up to PostgreSQL's bigint
function isValidBalance(value: string): boolean {
  return /^\d{1,19}$/.test(value) && BigInt(value) <= 9223372036854775807n;
}

interface LedgerProps {
  icon: ReactNode;
  label: string;
  unit: string;
  value: string;
  hint: string;
  format: (value: bigint) => string;
  season: number;
  onChange: (value: string) => void;
}

function Ledger({ icon, label, unit, value, hint, format, season, onChange }: LedgerProps) {
  const hintId = useId();
  const isValid = isValidBalance(value);
  const isWrong = value !== "" && !isValid;

  return (
    <div className="season-ledger">
      <h3>
        {icon}
        {label}
      </h3>
      <label className="season-ledger__field">
        <span aria-hidden="true">{unit}</span>
        <span className="season-step__sr">{label} total</span>
        <input
          type="text"
          inputMode="numeric"
          autoComplete="off"
          maxLength={19}
          placeholder="0"
          value={value}
          aria-invalid={isWrong}
          aria-describedby={hintId}
          onChange={(event) => onChange(event.target.value.trim())}
        />
      </label>
      <p id={hintId} className={isWrong ? "season-ledger__bad" : "season-ledger__as"}>
        {isWrong ? (
          "Whole numbers only, without separators."
        ) : isValid ? (
          <>
            Season {season} starts with <b>{format(BigInt(value))}</b>
          </>
        ) : (
          hint
        )}
      </p>
    </div>
  );
}

// Step 3 (c-season.html): the money and fan totals the game shows after the draft
export default function SeasonBalancesStep({
  data,
  retainedCount,
  draftedCount,
  onBack,
  onSaved,
}: SeasonBalancesStepProps) {
  const headingId = useId();
  const [money, setMoney] = useState(data.starting_money ?? "");
  const [fans, setFans] = useState(data.starting_fans ?? "");

  const { isSaving, errorMessage, save, clearError } = useSaveSeasonBalances();

  const isReady =
    (!data.finances_enabled || isValidBalance(money)) &&
    (!data.fans_enabled || isValidBalance(fans));
  const season = data.transition.to_season;
  const both = data.finances_enabled && data.fans_enabled;

  async function handleSave() {
    if (!isReady) return;
    const result = await save({
      careerId: data.career_id,
      transitionId: data.transition.id,
      startingMoney: data.finances_enabled ? BigInt(money).toString() : null,
      startingFans: data.fans_enabled ? BigInt(fans).toString() : null,
    });
    if (result) onSaved(result);
  }

  return (
    <section className="season-step" aria-labelledby={headingId}>
      <header className="season-step__head">
        <h2 id={headingId}>Starting balances</h2>
        <p>
          Type the {both ? "totals" : "total"} the game shows <b>after the draft</b>.{" "}
          {both
            ? `They become your Season ${season} starting money and fans.`
            : `It becomes your Season ${season} starting ${data.finances_enabled ? "money" : "fans"}.`}
        </p>
      </header>

      <form
        className="season-step__ledgers"
        aria-busy={isSaving}
        onSubmit={(event) => {
          event.preventDefault();
          void handleSave();
        }}
      >
        <fieldset disabled={isSaving}>
          <legend className="season-step__sr">Season {season} starting totals</legend>
          {data.finances_enabled && (
            <Ledger
              icon={<Banknote size={22} aria-hidden="true" />}
              label="Money"
              unit="$"
              value={money}
              hint="The full money total from the game"
              format={(value) => moneyFormatter.format(value)}
              season={season}
              onChange={(value) => {
                setMoney(value);
                clearError();
              }}
            />
          )}
          {data.fans_enabled && (
            <Ledger
              icon={<Users size={22} aria-hidden="true" />}
              label="Fans"
              unit="#"
              value={fans}
              hint="The full fan total from the game"
              format={(value) => numberFormatter.format(value)}
              season={season}
              onChange={(value) => {
                setFans(value);
                clearError();
              }}
            />
          )}
        </fieldset>
      </form>

      {errorMessage && (
        <p className="season-step__error" role="alert">
          {errorMessage}
        </p>
      )}

      <SeasonStepBar
        status={
          isReady
            ? both
              ? "Both totals entered"
              : "Total entered"
            : both
              ? "Enter both totals to continue"
              : "Enter the total to continue"
        }
        retainedCount={retainedCount}
        draftedCount={draftedCount}
        backLabel="Back to draft"
        nextLabel="Save and review"
        dockLabel="Review"
        disabled={!isReady}
        busy={isSaving}
        onBack={onBack}
        onNext={() => void handleSave()}
      />
    </section>
  );
}
