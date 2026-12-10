import type { CSSProperties } from "react";
import { Briefcase, Trophy, UserRound } from "lucide-react";

import { useChampionshipCatalog } from "../../hooks/career-setup/useChampionshipCatalog";
import { championshipSlots } from "../../rules/championshipSlots";
import type { CareerConfigurationDraft } from "../../types/career-setup/careerDraft.types";
import type { CareerSetupCatalogs } from "../../types/career-setup/careerSetup.types";
import type { ChampionshipsDraft } from "../../types/career-setup/championships.types";
import type { RosterWrestler } from "../../types/career-setup/roster.types";
import CareerSetupArtwork from "./CareerSetupArtwork";

import "./SummaryStep.scss";

interface SummaryStepProps {
  configuration: CareerConfigurationDraft;
  catalogs: CareerSetupCatalogs;
  selectedWrestlers: RosterWrestler[];
  championships: ChampionshipsDraft;
  isCreating: boolean;
  onEdit: (step: 1 | 2 | 3) => void;
}

// Whole numbers kept as strings in the draft; BigInt keeps large totals exact.
function formatWhole(value: string) {
  return /^\d+$/.test(value) ? BigInt(value).toLocaleString("en-US") : value;
}

function ReviewHeader({
  title,
  count,
  label,
  disabled,
  onEdit,
}: {
  title: string;
  count?: string;
  label: string;
  disabled: boolean;
  onEdit: () => void;
}) {
  return (
    <header className="summary-step__review-head">
      <h4>
        {title} {count && <small>{count}</small>}
      </h4>
      <button
        className="summary-step__edit"
        type="button"
        disabled={disabled}
        aria-label={label}
        onClick={onEdit}
      >
        Edit ›
      </button>
    </header>
  );
}

// Step 04 · Summary (STYLE-GUIDE §7). "Create career" lives in the setup action bar.
export default function SummaryStep({
  configuration,
  catalogs,
  selectedWrestlers,
  championships,
  isCreating,
  onEdit,
}: SummaryStepProps) {
  const { titles, isLoading, errorMessage, retry } = useChampionshipCatalog();

  const brand = catalogs.brands.find((item) => item.id === configuration.brandId);
  const manager = catalogs.managers.find((item) => item.id === configuration.managerId);
  const difficulty = catalogs.difficulties.find((item) => item.id === configuration.difficultyId);

  const selectedSlots = championshipSlots.filter(
    (slot) => championships.selections[slot.key].titleId,
  );

  const heroStyle = {
    "--summary-brand-bg": brand?.background_url
      ? `url(${JSON.stringify(brand.background_url)})`
      : undefined,
  } as CSSProperties;

  return (
    <section className="summary-step" aria-labelledby="career-summary-title">
      <header className="summary-step__heading">
        <h2 id="career-summary-title">Your next chapter is ready.</h2>
        <p>Take one last look before the opening bell. You can still change anything.</p>
      </header>

      <article className="summary-step__hero" style={heroStyle}>
        <div className="summary-step__hero-bg" aria-hidden="true" />
        {manager?.image_url && (
          <span className="summary-step__hero-gm" aria-hidden="true">
            <CareerSetupArtwork src={manager.image_url} fallback={null} />
          </span>
        )}
        {brand?.logo_url ? (
          <span className="summary-step__hero-logo">
            <CareerSetupArtwork src={brand.logo_url} fallback={<b>{brand.name}</b>} />
          </span>
        ) : (
          <b className="summary-step__hero-brand">{brand?.name ?? "Unavailable brand"}</b>
        )}
        <h3>{configuration.name.trim()}</h3>
        <p>
          GM {manager?.name ?? "unavailable"} · Season 1 · Week {configuration.startWeek}
        </p>
      </article>

      <div className="summary-step__reviews">
        <section className="summary-step__review" aria-label="Starting setup">
          <ReviewHeader
            title="Starting setup"
            label="Edit starting setup"
            disabled={isCreating}
            onEdit={() => onEdit(1)}
          />
          <dl className="summary-step__chips">
            <div>
              <dt>Difficulty</dt>
              <dd>{difficulty?.name ?? "—"}</dd>
            </div>
            <div>
              <dt>Starting week</dt>
              <dd>W{configuration.startWeek} of 50</dd>
            </div>
            <div>
              <dt>Budget</dt>
              <dd>
                {configuration.financesEnabled
                  ? `$${formatWhole(configuration.initialMoney)}`
                  : "Not tracked"}
              </dd>
            </div>
            <div>
              <dt>Fans</dt>
              <dd>
                {configuration.fansEnabled ? formatWhole(configuration.initialFans) : "Not tracked"}
              </dd>
            </div>
          </dl>
        </section>

        <section className="summary-step__review" aria-label="Starting roster">
          <ReviewHeader
            title="Roster"
            count={String(selectedWrestlers.length)}
            label="Edit starting roster"
            disabled={isCreating}
            onEdit={() => onEdit(2)}
          />
          <ul className="summary-step__faces">
            {selectedWrestlers.map((wrestler) => (
              <li key={wrestler.id} title={wrestler.name}>
                <CareerSetupArtwork src={wrestler.image_url} fallback={<UserRound size={22} />} />
                <span className="summary-step__sr">{wrestler.name}</span>
              </li>
            ))}
          </ul>
        </section>

        <section
          className="summary-step__review summary-step__review--wide"
          aria-label="Championships"
          aria-busy={isLoading}
        >
          <ReviewHeader
            title="Championships"
            count={`${selectedSlots.length}/6`}
            label="Edit championships"
            disabled={isCreating}
            onEdit={() => onEdit(3)}
          />

          {errorMessage ? (
            <div className="summary-step__problem">
              <p role="alert">{errorMessage}</p>
              <button type="button" onClick={retry}>
                Try again
              </button>
            </div>
          ) : selectedSlots.length === 0 ? (
            <p className="summary-step__note">
              No championships. You can still add them later in your career.
            </p>
          ) : (
            <ul className="summary-step__titles">
              {selectedSlots.map((slot) => {
                const selection = championships.selections[slot.key];
                const title = titles.find((item) => item.id === selection.titleId);
                const holders = selection.championIds.map(
                  (id) => selectedWrestlers.find((wrestler) => wrestler.id === id)?.name ?? "—",
                );

                return (
                  <li key={slot.key}>
                    <span className="summary-step__belt" aria-hidden="true">
                      {isLoading ? (
                        <span className="summary-step__skeleton" />
                      ) : (
                        <CareerSetupArtwork
                          src={title?.image_url ?? null}
                          fallback={<Trophy size={24} />}
                        />
                      )}
                    </span>
                    <span>
                      <small>{slot.shortLabel}</small>
                      <b>{holders.length > 0 ? holders.join(" & ") : "Vacant"}</b>
                      {isLoading ? (
                        <span className="summary-step__skeleton summary-step__skeleton--line">
                          <span className="summary-step__sr">Loading championship</span>
                        </span>
                      ) : (
                        <span>{title?.name ?? "Unavailable championship"}</span>
                      )}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}

          <p className="summary-step__mitb" data-on={championships.mitbEnabled}>
            <Briefcase size={18} aria-hidden="true" />
            <span>
              <b>Money in the Bank</b>{" "}
              {championships.mitbEnabled
                ? "· Men's and women's briefcases, no holders yet"
                : "· Not enabled"}
            </span>
          </p>
        </section>
      </div>
    </section>
  );
}
