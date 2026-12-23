import { useEffect, useRef, useState } from "react";
import type { CSSProperties, FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ChevronLeft, ChevronRight, LoaderCircle, X } from "lucide-react";

import { useCareerSetupCatalogs } from "../../hooks/career-setup/useCareerSetupCatalogs";
import { useCreateMyGmCareer } from "../../hooks/career-setup/useCreateMyGmCareer";
import type { CareerConfigurationDraft } from "../../types/career-setup/careerDraft.types";
import type { RosterWrestler } from "../../types/career-setup/roster.types";
import type { ChampionshipsDraft } from "../../types/career-setup/championships.types";

import CareerConfigurationStep, {
  careerConfigurationFormId,
} from "../../components/career-setup/CareerConfigurationStep";
import RosterStep from "../../components/career-setup/RosterStep";
import ChampionshipsStep, {
  championshipsFormId,
} from "../../components/career-setup/ChampionshipsStep";
import SummaryStep from "../../components/career-setup/SummaryStep";
import CareerSetupStepper from "../../components/career-setup/CareerSetupStepper";
import CareerSetupArtwork from "../../components/career-setup/CareerSetupArtwork";
import { readableInk, validBrandColor } from "../../rules/brandColor";
import { myGmCareerPath } from "../../routes/mygmPaths";

import brandLogo from "../../../../assets/brand/logo-flat-gold.svg";
import deskDesktop from "../../../../assets/backgrounds/lobby-mygm-dekstop.webp";
import deskMobile from "../../../../assets/backgrounds/lobby-mygm-mobile.webp";

import "./NewCareerScreen.scss";

const steps = ["Configuration", "Roster", "Championships", "Summary"];
const stepTaglines = [
  "Your debut as GM",
  "Build your locker room",
  "Put the gold in place",
  "Ready for the opening bell",
];
const nextLabels = [
  "Choose your roster",
  "Put the gold in place",
  "Review your career",
  "Create career",
];
// Phones share the bar with the selection count
const shortNextLabels = ["Choose your roster", "Championships", "Review", "Create career"];

function isNonNegativeInteger(value: string): boolean {
  return /^\d+$/.test(value) && Number.isSafeInteger(Number(value)) && Number(value) >= 0;
}

// Career setup (STYLE-GUIDE §2.3, §7, §9). Gold until a show is picked; from then on the whole
// flow wears that show's colour, the way the career will look once it is created.
export default function NewCareerScreen() {
  const { catalogs, isLoading, errorMessage, retry } = useCareerSetupCatalogs();

  const [currentStep, setCurrentStep] = useState(1);
  const [validationError, setValidationError] = useState("");
  const paneRef = useRef<HTMLDivElement>(null);
  const previousStep = useRef(currentStep);

  useEffect(() => {
    if (previousStep.current === currentStep) return;
    previousStep.current = currentStep;
    const heading = paneRef.current?.querySelector("h2");
    if (heading) {
      heading.tabIndex = -1;
      heading.focus({ preventScroll: true });
    }
    paneRef.current?.scrollIntoView({ block: "start", behavior: "instant" });
  }, [currentStep]);

  const [selectedWrestlers, setSelectedWrestlers] = useState<RosterWrestler[]>([]);

  const navigate = useNavigate();

  const [creationId] = useState(() => crypto.randomUUID());

  const { createCareer, isCreating, creationError } = useCreateMyGmCareer();

  const [championships, setChampionships] = useState<ChampionshipsDraft>({
    selections: {
      worldMale: { titleId: "", championIds: [] },
      worldFemale: { titleId: "", championIds: [] },
      midcardMale: { titleId: "", championIds: [] },
      midcardFemale: { titleId: "", championIds: [] },
      tagMale: { titleId: "", championIds: [] },
      tagFemale: { titleId: "", championIds: [] },
    },
    mitbEnabled: false,
  });

  const [draftConfiguration, setConfiguration] = useState<CareerConfigurationDraft>({
    name: "",
    brandId: "",
    managerId: "",
    difficultyId: "",
    financesEnabled: false,
    initialMoney: "0",
    fansEnabled: false,
    initialFans: "0",
    startWeek: "1",
  });

  // Most saves run on Normal: start there so one less choice is needed.
  const normalDifficultyId = catalogs?.difficulties.find(
    (item) => item.name.toLocaleLowerCase() === "normal",
  )?.id;
  const configuration: CareerConfigurationDraft = {
    ...draftConfiguration,
    difficultyId: draftConfiguration.difficultyId || normalDifficultyId || "",
  };

  function updateField<K extends keyof CareerConfigurationDraft>(
    field: K,
    value: CareerConfigurationDraft[K],
  ) {
    setConfiguration((previous) => ({
      ...previous,
      [field]: value,
    }));

    setValidationError("");
  }

  function handleNext(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!catalogs) return;

    if (!configuration.name.trim()) {
      setValidationError("Please enter a career name.");
      return;
    }

    const hasValidSelections =
      catalogs.brands.some((brand) => brand.id === configuration.brandId) &&
      catalogs.managers.some((manager) => manager.id === configuration.managerId) &&
      catalogs.difficulties.some((difficulty) => difficulty.id === configuration.difficultyId);

    if (!hasValidSelections) {
      setValidationError("Please select a brand, manager, and difficulty.");
      return;
    }

    if (configuration.financesEnabled && !isNonNegativeInteger(configuration.initialMoney)) {
      setValidationError("Initial money must be a non-negative whole number.");
      return;
    }

    if (configuration.fansEnabled && !isNonNegativeInteger(configuration.initialFans)) {
      setValidationError("Initial fans must be a non-negative whole number.");
      return;
    }

    const week = Number(configuration.startWeek);

    if (
      !/^\d+$/.test(configuration.startWeek) ||
      !Number.isInteger(week) ||
      week < 1 ||
      week > 50
    ) {
      setValidationError("Starting week must be between 1 and 50.");
      return;
    }

    setValidationError("");
    setCurrentStep(2);
  }

  async function handleCreateCareer() {
    const careerSlug = await createCareer({
      requestId: creationId,
      configuration,
      wrestlerIds: selectedWrestlers.map((wrestler) => wrestler.id),
      championships,
    });

    if (careerSlug) {
      navigate(myGmCareerPath(careerSlug), { replace: true });
    }
  }

  function goToStep(step: number) {
    if (isCreating || step >= currentStep) return;
    setValidationError("");
    setCurrentStep(step);
  }

  function handleRosterNext() {
    if (selectedWrestlers.length === 0) {
      setValidationError("Pick at least one wrestler to continue.");
      return;
    }
    setValidationError("");
    setCurrentStep(3);
  }

  const brand = catalogs?.brands.find((item) => item.id === configuration.brandId);
  const manager = catalogs?.managers.find((item) => item.id === configuration.managerId);
  const selectedTitleCount = Object.values(championships.selections).filter(
    (item) => item.titleId,
  ).length;
  const careerName = configuration.name.trim();
  const startWeek = /^\d+$/.test(configuration.startWeek) ? configuration.startWeek : "—";
  const weekNumber = Number(configuration.startWeek);
  const seasonProgress =
    Number.isInteger(weekNumber) && weekNumber >= 1 && weekNumber <= 50 ? (weekNumber - 1) / 50 : 0;

  const accent = brand ? validBrandColor(brand.primary_color) : null;
  const theme = {
    "--setup-desk": `url("${deskDesktop}")`,
    "--setup-desk-mobile": `url("${deskMobile}")`,
    "--setup-brand-bg": brand?.background_url
      ? `url(${JSON.stringify(brand.background_url)})`
      : undefined,
    "--season-progress": seasonProgress,
    ...(accent ? { "--accent": accent, "--accent-on": readableInk(accent) } : {}),
  } as CSSProperties;

  return (
    <div className={`new-career${accent ? " has-brand" : ""}`} style={theme}>
      <a className="new-career__skip" href="#new-career-pane">
        Skip to the setup
      </a>

      <header className="new-career__header">
        <div className="new-career__wrap new-career__header-inner">
          <Link
            className="new-career__logo"
            to="/mygm"
            aria-label="Back to your careers"
            onClick={(event) => {
              if (isCreating) event.preventDefault();
            }}
          >
            <img src={brandLogo} alt="" />
          </Link>
          <span className="new-career__crumb">
            My GM · <b>New career</b>
          </span>
          <Link
            className="new-career__cancel"
            to="/mygm"
            aria-disabled={isCreating}
            onClick={(event) => {
              if (isCreating) event.preventDefault();
            }}
          >
            <X size={17} aria-hidden="true" />
            Cancel
          </Link>
        </div>
      </header>

      <section className="new-career__stage" aria-label="Career identity">
        <div className="new-career__stage-bg" aria-hidden="true" />
        <div className="new-career__wrap new-career__stage-inner">
          <div className="new-career__stage-copy">
            <p className="new-career__eyebrow">
              Step {currentStep} of {steps.length} · {stepTaglines[currentStep - 1]}
            </p>
            <h1>
              {careerName || (
                <>
                  Your brand <span>starts here.</span>
                </>
              )}
            </h1>
            <ul className="new-career__ids" aria-label="Career so far">
              <li className={brand ? "is-set" : undefined}>{brand?.name ?? "Choose your show"}</li>
              <li className={manager ? undefined : "is-ghost"}>
                {manager ? `GM ${manager.name}` : "No GM yet"}
              </li>
              <li className="is-ghost">Season 1 · Week {startWeek}</li>
            </ul>
          </div>

          <div className="new-career__stage-art" aria-hidden="true">
            {brand?.logo_url && (
              <span className="new-career__stage-logo">
                <CareerSetupArtwork src={brand.logo_url} fallback={null} />
              </span>
            )}
            {manager?.image_url && (
              <span className="new-career__stage-gm">
                <CareerSetupArtwork src={manager.image_url} fallback={null} />
              </span>
            )}
          </div>
        </div>
      </section>

      <CareerSetupStepper
        steps={steps}
        currentStep={currentStep}
        disabled={isCreating}
        onSelect={goToStep}
      />

      <div className="new-career__wrap new-career__layout">
        <main className="new-career__pane" id="new-career-pane" ref={paneRef} key={currentStep}>
          {isLoading ? (
            <div className="new-career__loading" role="status">
              <span className="new-career__sr">Loading setup options…</span>
              <span className="new-career__skeleton new-career__skeleton--title" />
              <span className="new-career__skeleton new-career__skeleton--line" />
              <span className="new-career__skeleton new-career__skeleton--field" />
              <span className="new-career__skeleton-row" aria-hidden="true">
                {Array.from({ length: 5 }, (_, index) => (
                  <span key={index} className="new-career__skeleton" />
                ))}
              </span>
              <span
                className="new-career__skeleton-row new-career__skeleton-row--gms"
                aria-hidden="true"
              >
                {Array.from({ length: 5 }, (_, index) => (
                  <span key={index} className="new-career__skeleton" />
                ))}
              </span>
            </div>
          ) : errorMessage ? (
            <section className="new-career__problem">
              <p role="alert">{errorMessage}</p>
              <button className="new-career__button cut-s" type="button" onClick={retry}>
                Try again
              </button>
            </section>
          ) : catalogs ? (
            currentStep === 1 ? (
              <CareerConfigurationStep
                catalogs={catalogs}
                configuration={configuration}
                validationError={validationError}
                onFieldChange={updateField}
                onSubmit={handleNext}
              />
            ) : currentStep === 2 ? (
              <RosterStep
                selectedWrestlers={selectedWrestlers}
                onSelectionChange={(wrestlers) => {
                  setSelectedWrestlers(wrestlers);
                  setValidationError("");
                }}
              />
            ) : currentStep === 3 ? (
              <ChampionshipsStep
                draft={championships}
                brandName={brand?.name}
                selectedWrestlers={selectedWrestlers}
                onChange={setChampionships}
                onNext={() => setCurrentStep(4)}
                onValidationError={setValidationError}
              />
            ) : (
              <SummaryStep
                configuration={configuration}
                catalogs={catalogs}
                selectedWrestlers={selectedWrestlers}
                championships={championships}
                isCreating={isCreating}
                onEdit={goToStep}
              />
            )
          ) : null}
        </main>

        {/* Live preview: the card as it will sit in the career library */}
        <aside className="new-career__side" aria-label="Career card preview">
          <div className="new-career__side-sticky">
            <span className="new-career__sub">In your library</span>
            <article className="new-career__card">
              <div className="new-career__card-bg" aria-hidden="true" />
              <div className="new-career__card-top">
                {brand?.logo_url ? (
                  <span className="new-career__card-logo">
                    <CareerSetupArtwork src={brand.logo_url} fallback={<b>{brand.name}</b>} />
                  </span>
                ) : (
                  <b className="new-career__card-placeholder">{brand?.name ?? "Your show"}</b>
                )}
                <span className="new-career__card-when">S1 · W{startWeek}</span>
              </div>
              <div>
                <span className="new-career__card-kick">{brand?.name ?? "My GM career"}</span>
                <h3>{careerName || "Untitled career"}</h3>
                <p>{manager ? `GM ${manager.name}` : "GM not chosen"}</p>
                <span className="new-career__card-meter" aria-hidden="true">
                  <i />
                </span>
              </div>
            </article>
            <dl className="new-career__snap">
              <div>
                <dt>Roster</dt>
                <dd>{selectedWrestlers.length}</dd>
              </div>
              <div>
                <dt>Titles</dt>
                <dd>{selectedTitleCount}/6</dd>
              </div>
              <div>
                <dt>Start</dt>
                <dd>W{startWeek}</dd>
              </div>
            </dl>
            <p className="new-career__note">
              Everything here is entered by you to match your save. Nothing is imported from the
              game.
            </p>
          </div>
        </aside>
      </div>

      {catalogs && (
        <footer className="new-career__actions">
          {(validationError || (currentStep === 4 && creationError)) && (
            <p
              className="new-career__error new-career__wrap"
              id="career-configuration-error"
              role="alert"
            >
              {validationError || creationError}
            </p>
          )}
          <div className="new-career__wrap new-career__actions-inner">
            {currentStep > 1 && (
              <button
                className="new-career__button new-career__back cut-s"
                type="button"
                disabled={isCreating}
                onClick={() => goToStep(currentStep - 1)}
              >
                <ChevronLeft size={18} aria-hidden="true" />
                <span>Back</span>
              </button>
            )}
            {currentStep === 2 && (
              <p className="new-career__tray" aria-live="polite">
                {selectedWrestlers.length > 0 && (
                  <span className="new-career__faces" aria-hidden="true">
                    {selectedWrestlers.slice(-5).map((wrestler) => (
                      <span key={wrestler.id}>
                        <CareerSetupArtwork src={wrestler.image_url} fallback={null} />
                      </span>
                    ))}
                  </span>
                )}
                <span>
                  <b>{selectedWrestlers.length}</b> selected
                </span>
              </p>
            )}
            {currentStep === 3 && (
              <p className="new-career__tray">
                <span>
                  <b>{selectedTitleCount}</b>/6 titles
                  {championships.mitbEnabled && " · MITB"}
                </span>
              </p>
            )}
            {currentStep === 4 && (
              <p className="new-career__tray new-career__tray--hint">
                Nothing is saved until you create it.
              </p>
            )}
            <button
              className="new-career__button new-career__next cut-s"
              type={currentStep === 2 || currentStep === 4 ? "button" : "submit"}
              disabled={isCreating}
              aria-busy={isCreating}
              form={
                currentStep === 1
                  ? careerConfigurationFormId
                  : currentStep === 3
                    ? championshipsFormId
                    : undefined
              }
              onClick={
                currentStep === 2
                  ? handleRosterNext
                  : currentStep === 4
                    ? () => void handleCreateCareer()
                    : undefined
              }
            >
              {isCreating ? (
                <>
                  <LoaderCircle className="new-career__spinner" size={18} aria-hidden="true" />
                  Creating career…
                </>
              ) : (
                <>
                  <span className="new-career__next-long">{nextLabels[currentStep - 1]}</span>
                  <span className="new-career__next-short" aria-hidden="true">
                    {shortNextLabels[currentStep - 1]}
                  </span>
                  <ChevronRight size={18} aria-hidden="true" />
                </>
              )}
            </button>
          </div>
        </footer>
      )}
    </div>
  );
}
