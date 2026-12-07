import { useState } from "react";
import type { CSSProperties, FormEvent, ReactNode } from "react";
import { Banknote, Check, Minus, Plus, UsersRound } from "lucide-react";

import type { CareerConfigurationDraft } from "../../types/career-setup/careerDraft.types";
import type { CareerSetupCatalogs } from "../../types/career-setup/careerSetup.types";
import { readableInk, validBrandColor } from "../../rules/brandColor";
import CareerSetupArtwork from "./CareerSetupArtwork";

import "./CareerConfigurationStep.scss";

// The action bar's Next button submits this form from outside it.
export const careerConfigurationFormId = "career-configuration-form";

const maxAmountDigits = 15;

// The catalogue comes sorted by name; show it from easiest to hardest, as in the game.
const difficultyOrder = ["easy", "normal", "hard", "extreme", "immortal"];
function difficultyRank(name: string) {
  const rank = difficultyOrder.indexOf(name.toLocaleLowerCase());
  return rank === -1 ? difficultyOrder.length : rank;
}

interface CareerConfigurationStepProps {
  catalogs: CareerSetupCatalogs;
  configuration: CareerConfigurationDraft;
  validationError: string;
  onFieldChange: <K extends keyof CareerConfigurationDraft>(
    field: K,
    value: CareerConfigurationDraft[K],
  ) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}

// Whole numbers only; shown with thousands separators. BigInt keeps large totals exact.
function formatAmount(value: string) {
  return /^\d+$/.test(value) ? BigInt(value).toLocaleString("en-US") : value;
}

function digitsOnly(value: string) {
  return value
    .replace(/\D/g, "")
    .replace(/^0+(?=\d)/, "")
    .slice(0, maxAmountDigits);
}

function BlockTitle({ number, children }: { number: string; children: ReactNode }) {
  return (
    <>
      <span className="career-configuration__number">{number}</span> {children}
    </>
  );
}

interface TrackingCardProps {
  id: string;
  title: string;
  description: string;
  icon: ReactNode;
  enabled: boolean;
  amountLabel: string;
  amount: string;
  prefix?: string;
  onToggle: (enabled: boolean) => void;
  onAmountChange: (value: string) => void;
}

function TrackingCard({
  id,
  title,
  description,
  icon,
  enabled,
  amountLabel,
  amount,
  prefix,
  onToggle,
  onAmountChange,
}: TrackingCardProps) {
  return (
    <div className="career-configuration__track" data-on={enabled}>
      <div className="career-configuration__track-head">
        {icon}
        <h4 id={`${id}-title`}>{title}</h4>
        <button
          className="career-configuration__switch"
          type="button"
          role="switch"
          aria-checked={enabled}
          aria-labelledby={`${id}-title`}
          aria-describedby={`${id}-hint`}
          onClick={() => onToggle(!enabled)}
        />
      </div>
      <p id={`${id}-hint`}>{description}</p>
      {enabled && (
        <label className="career-configuration__field career-configuration__amount">
          {prefix && (
            <span className="career-configuration__prefix" aria-hidden="true">
              {prefix}
            </span>
          )}
          <span className="career-configuration__sr">{amountLabel}</span>
          <input
            id={`${id}-amount`}
            type="text"
            inputMode="numeric"
            autoComplete="off"
            value={formatAmount(amount)}
            onChange={(event) => onAmountChange(digitsOnly(event.target.value))}
            required
          />
        </label>
      )}
    </div>
  );
}

export default function CareerConfigurationStep({
  catalogs,
  configuration,
  validationError,
  onFieldChange,
  onSubmit,
}: CareerConfigurationStepProps) {
  const [showAllManagers, setShowAllManagers] = useState(false);

  const week = Number(configuration.startWeek);
  const validWeek = Number.isInteger(week) && week >= 1 && week <= 50 ? week : 1;

  function changeWeek(delta: number) {
    onFieldChange("startWeek", String(Math.min(50, Math.max(1, validWeek + delta))));
  }

  return (
    <form
      className="career-configuration"
      id={careerConfigurationFormId}
      onSubmit={onSubmit}
      noValidate
      aria-labelledby="career-configuration-title"
      aria-describedby={validationError ? "career-configuration-error" : undefined}
    >
      <header className="career-configuration__heading">
        <h2 id="career-configuration-title">Make this career yours.</h2>
        <p>Match these details to your WWE 2K26 save.</p>
      </header>

      <div className="career-configuration__block">
        <h3>
          <BlockTitle number="01">Career name</BlockTitle>
        </h3>
        <p className="career-configuration__hint" id="career-name-hint">
          How it will appear in your library.
        </p>
        <label className="career-configuration__field career-configuration__field--big">
          <span className="career-configuration__sr">Career name</span>
          <input
            id="career-name"
            name="careerName"
            type="text"
            placeholder="RAW: A new era"
            autoComplete="off"
            value={configuration.name}
            onChange={(event) => onFieldChange("name", event.target.value)}
            maxLength={80}
            aria-describedby="career-name-hint career-name-count"
            required
          />
          <span className="career-configuration__count" id="career-name-count">
            {configuration.name.length} / 80
          </span>
        </label>
      </div>

      <fieldset className="career-configuration__block">
        <legend>
          <BlockTitle number="02">Your show</BlockTitle>
        </legend>
        <p className="career-configuration__hint">
          The brand you will lead. Its colour becomes your career&apos;s colour.
        </p>
        <div className="career-configuration__brands">
          {catalogs.brands.map((brand) => {
            const color = validBrandColor(brand.primary_color);
            const tileStyle = {
              "--tile-color": color,
              "--tile-on": readableInk(color),
              "--tile-bg": brand.background_url
                ? `url(${JSON.stringify(brand.background_url)})`
                : undefined,
            } as CSSProperties;

            return (
              <label className="career-configuration__brand" key={brand.id} style={tileStyle}>
                <input
                  type="radio"
                  name="careerBrand"
                  value={brand.id}
                  checked={configuration.brandId === brand.id}
                  onChange={() => onFieldChange("brandId", brand.id)}
                  required
                />
                <span className="career-configuration__tile">
                  <span className="career-configuration__brand-logo" aria-hidden="true">
                    <CareerSetupArtwork src={brand.logo_url} fallback={null} />
                  </span>
                  <span className="career-configuration__tile-name">{brand.name}</span>
                  <span className="career-configuration__check" aria-hidden="true">
                    <Check size={14} strokeWidth={3} />
                  </span>
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>

      <fieldset className="career-configuration__block">
        <legend>
          <BlockTitle number="03">Your General Manager</BlockTitle>
        </legend>
        <p className="career-configuration__hint">Who will guide your brand through the season?</p>
        <div
          className="career-configuration__managers"
          id="career-manager-options"
          data-collapsed={!showAllManagers}
        >
          {catalogs.managers.map((manager) => (
            <label className="career-configuration__manager" key={manager.id}>
              <input
                type="radio"
                name="careerManager"
                value={manager.id}
                checked={configuration.managerId === manager.id}
                onChange={() => onFieldChange("managerId", manager.id)}
                required
              />
              <span className="career-configuration__tile">
                <span className="career-configuration__manager-photo" aria-hidden="true">
                  <CareerSetupArtwork src={manager.image_url} fallback={null} />
                </span>
                <span className="career-configuration__tile-name">{manager.name}</span>
                <span className="career-configuration__check" aria-hidden="true">
                  <Check size={13} strokeWidth={3} />
                </span>
              </span>
            </label>
          ))}
        </div>
        {catalogs.managers.length > 6 && (
          <button
            className="career-configuration__link"
            type="button"
            aria-expanded={showAllManagers}
            aria-controls="career-manager-options"
            onClick={() => setShowAllManagers((previous) => !previous)}
          >
            {showAllManagers ? "Show fewer ‹" : `Show all ${catalogs.managers.length} GMs ›`}
          </button>
        )}
      </fieldset>

      <div className="career-configuration__block">
        <h3>
          <BlockTitle number="04">Season setup</BlockTitle>
        </h3>
        <p className="career-configuration__hint">Use the difficulty and week from your game.</p>
        <div className="career-configuration__duo">
          <fieldset className="career-configuration__plain">
            <legend className="career-configuration__sub">Difficulty</legend>
            <div className="career-configuration__pills">
              {[...catalogs.difficulties]
                .sort((a, b) => difficultyRank(a.name) - difficultyRank(b.name))
                .map((difficulty) => (
                  <label key={difficulty.id}>
                    <input
                      type="radio"
                      name="careerDifficulty"
                      value={difficulty.id}
                      checked={configuration.difficultyId === difficulty.id}
                      onChange={() => onFieldChange("difficultyId", difficulty.id)}
                      required
                    />
                    <span>{difficulty.name}</span>
                  </label>
                ))}
            </div>
          </fieldset>

          <div>
            <span className="career-configuration__sub" id="career-week-label">
              Starting week
            </span>
            <div
              className="career-configuration__stepper"
              role="group"
              aria-labelledby="career-week-label"
            >
              <button
                type="button"
                aria-label="Previous week"
                disabled={validWeek <= 1}
                onClick={() => changeWeek(-1)}
              >
                <Minus size={18} aria-hidden="true" />
              </button>
              <input
                id="career-week"
                type="text"
                inputMode="numeric"
                autoComplete="off"
                maxLength={2}
                aria-label="Starting week, 1 to 50"
                value={configuration.startWeek}
                onChange={(event) =>
                  onFieldChange("startWeek", event.target.value.replace(/\D/g, "").slice(0, 2))
                }
                required
              />
              <button
                type="button"
                aria-label="Next week"
                disabled={validWeek >= 50}
                onClick={() => changeWeek(1)}
              >
                <Plus size={18} aria-hidden="true" />
              </button>
              <small>of 50</small>
            </div>
          </div>
        </div>
      </div>

      <div className="career-configuration__block">
        <h3>
          <BlockTitle number="05">What would you like to track?</BlockTitle>
        </h3>
        <p className="career-configuration__hint">
          Turn on the totals you want to record. Enter them as they are in your save.
        </p>
        <div className="career-configuration__tracks">
          <TrackingCard
            id="career-finances"
            title="Finances"
            description="Income, expenses and budget after every show."
            icon={<Banknote size={22} aria-hidden="true" />}
            enabled={configuration.financesEnabled}
            amountLabel="Starting budget"
            amount={configuration.initialMoney}
            prefix="$"
            onToggle={(enabled) => onFieldChange("financesEnabled", enabled)}
            onAmountChange={(value) => onFieldChange("initialMoney", value)}
          />
          <TrackingCard
            id="career-fans"
            title="Fans"
            description="Your audience gains and losses each week."
            icon={<UsersRound size={22} aria-hidden="true" />}
            enabled={configuration.fansEnabled}
            amountLabel="Starting fans"
            amount={configuration.initialFans}
            onToggle={(enabled) => onFieldChange("fansEnabled", enabled)}
            onAmountChange={(value) => onFieldChange("initialFans", value)}
          />
        </div>
      </div>
    </form>
  );
}
