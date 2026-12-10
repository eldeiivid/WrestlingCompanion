import { useCallback, useId, useMemo, useRef, useState } from "react";
import type { CSSProperties } from "react";
import { Navigate, useOutletContext } from "react-router-dom";

import arenaBackground from "../../../../assets/backgrounds/news-arena-destkop.webp";
import CareerSetupArtwork from "../../components/career-setup/CareerSetupArtwork";
import SeasonBalancesStep from "../../components/season-draft/SeasonBalancesStep";
import SeasonDraftReviewStep from "../../components/season-draft/SeasonDraftReviewStep";
import SeasonDraftStep from "../../components/season-draft/SeasonDraftStep";
import SeasonDraftStepper from "../../components/season-draft/SeasonDraftStepper";
import SeasonRetentionStep from "../../components/season-draft/SeasonRetentionStep";
import SeasonRosterSheet from "../../components/season-draft/SeasonRosterSheet";
import type { SeasonSheetPerson } from "../../components/season-draft/SeasonRosterSheet";
import { useMyGmCareerPath } from "../../hooks/useMyGmCareerPath";
import { useSeasonDraftReview } from "../../hooks/season-draft/useSeasonDraftReview";
import { useSeasonTransition } from "../../hooks/season-draft/useSeasonTransition";

import type { MyGmCareerDetails, MyGmOutletContext } from "../../types/mygm.types";
import type { SeasonTransitionData } from "../../types/season-draft/seasonDraft.types";
import type {
  SeasonDraftFlowStep,
  SeasonDraftStepId,
} from "../../types/season-draft/seasonDraftFlow.types";
import type { SeasonDraftOption } from "../../types/season-draft/seasonDraftOptions.types";

import "./SeasonDraftScreen.scss";

type StageStyle = CSSProperties & { "--season-stage": string };

interface SeenWrestler {
  name: string;
  image_url: string | null;
}

function savedRetention(data: SeasonTransitionData) {
  return new Set(
    data.candidates
      .filter((candidate) => candidate.is_retained)
      .map((candidate) => candidate.membership_id),
  );
}

function sameSet(a: Set<string>, b: Set<string>) {
  return a.size === b.size && [...a].every((value) => b.has(value));
}

interface ContentProps {
  career: MyGmCareerDetails;
  refreshCareer: () => void;
}

// Season change (c-season.html): the season that ended on the brand's stage, four steps with the
// Season roster beside them, and a confirm dialog that opens the new season. Picks live here
// until each step saves them, so moving between steps keeps them.
function SeasonDraftScreenContent({ career, refreshCareer }: ContentProps) {
  const careerPath = useMyGmCareerPath();
  const headingId = useId();
  const stepsRef = useRef<HTMLDivElement>(null);

  const transition = useSeasonTransition(career.id);
  const [shownData, setShownData] = useState<SeasonTransitionData | null>(null);
  // Keep the last loaded transition on screen while a save reloads it
  if (transition.data && transition.data !== shownData) setShownData(transition.data);
  const data = transition.data ?? shownData;

  const review = useSeasonDraftReview(career.id, data?.transition.id ?? "");

  const [currentStep, setCurrentStep] = useState<SeasonDraftStepId>("retention");
  const [isCompleted, setIsCompleted] = useState(false);
  const [retainedEdit, setRetainedEdit] = useState<Set<string> | null>(null);
  const [draftEdit, setDraftEdit] = useState<Set<string> | null>(null);
  const [seen, setSeen] = useState<Map<string, SeenWrestler>>(() => new Map());

  const savedRetained = useMemo(
    () => (data ? savedRetention(data) : new Set<string>()),
    [data],
  );
  const savedDraft = useMemo(() => new Set(data?.draft_keys ?? []), [data]);
  const retained = retainedEdit ?? savedRetained;
  const drafted = draftEdit ?? savedDraft;

  const rememberSeen = useCallback((items: SeasonDraftOption[]) => {
    setSeen((previous) => {
      const fresh = items.filter((item) => !previous.has(item.draft_key));
      if (fresh.length === 0) return previous;
      const next = new Map(previous);
      fresh.forEach((item) =>
        next.set(item.draft_key, { name: item.name, image_url: item.image_url }),
      );
      return next;
    });
  }, []);

  if (isCompleted) return <Navigate to={careerPath} replace />;

  if (transition.isReady && !transition.isLoading && !transition.errorMessage && !transition.data) {
    return <Navigate to={careerPath} replace />;
  }

  const hasBalances = Boolean(data?.finances_enabled || data?.fans_enabled);
  const activeStep: SeasonDraftStepId =
    currentStep === "balances" && data && !hasBalances ? "review" : currentStep;
  const order: SeasonDraftStepId[] = [
    "retention",
    "draft",
    ...(hasBalances ? (["balances"] as const) : []),
    "review",
  ];
  const currentIndex = order.indexOf(activeStep);
  const steps: SeasonDraftFlowStep[] = order.map((id, index) => ({
    id,
    label: id,
    isComplete: index < currentIndex,
  }));

  const from = data?.transition.from_season ?? Math.floor((career.current_tick - 1) / 50) + 1;
  const to = data?.transition.to_season ?? from + 1;

  // Faces for the sheet: retained from Season data, picks from the pool or the saved review
  const reviewPeople = new Map(
    (review.data?.roster ?? []).map((person) => [person.selection_key, person]),
  );
  const people: SeasonSheetPerson[] = [
    ...(data?.candidates ?? [])
      .filter((candidate) => retained.has(candidate.membership_id))
      .map((candidate) => ({
        key: candidate.membership_id,
        name: candidate.name,
        image_url: candidate.image_url,
        isDraft: false,
      })),
    ...[...drafted].map((key) => {
      const known = seen.get(key) ?? reviewPeople.get(key);
      return {
        key,
        name: known?.name ?? "Draft pick",
        image_url: known?.image_url ?? null,
        isDraft: true,
      };
    }),
  ];
  const hasUnsaved =
    !sameSet(retained, savedRetained) || !sameSet(drafted, savedDraft);

  function go(step: SeasonDraftStepId) {
    setCurrentStep(step);
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    stepsRef.current?.scrollIntoView({
      block: "start",
      behavior: reduceMotion ? "instant" : "smooth",
    });
  }

  // Reload the saved state, then open the next step
  function saved(step: SeasonDraftStepId) {
    transition.retry();
    review.retry();
    go(step);
  }

  const afterDraft: SeasonDraftStepId = hasBalances ? "balances" : "review";
  const stageStyle: StageStyle = {
    "--season-stage": `url(${JSON.stringify(career.brand_background_url || arenaBackground)})`,
  };

  return (
    <section className="season-screen" aria-labelledby={headingId} style={stageStyle}>
      <header className="season-screen__stage">
        <div className="season-screen__lead">
          {career.brand_logo_url && (
            <span className="season-screen__brand">
              <CareerSetupArtwork src={career.brand_logo_url} fallback={null} />
            </span>
          )}
          <span className="season-screen__kick">Season {from} complete · Draft night</span>
          <h1 id={headingId}>
            Build your<span>Season {to} roster</span>
          </h1>
          <p className="season-screen__line">
            <b>50 / 50 weeks</b> Season {from} is in the books. Your stories stay on the record.
          </p>
          <span className="season-screen__weeks" aria-hidden="true">
            {Array.from({ length: 50 }, (_, index) => (
              <i key={index} />
            ))}
          </span>
        </div>

        {data && (
          <dl className="season-screen__count" aria-label={`Season ${to} roster so far`}>
            <div>
              <dt>Retained</dt>
              <dd>{retained.size}</dd>
            </div>
            <div>
              <dt>Drafted</dt>
              <dd>{drafted.size}</dd>
            </div>
            <div className="is-total">
              <dt>Roster</dt>
              <dd>{retained.size + drafted.size}</dd>
            </div>
          </dl>
        )}
      </header>

      {!data ? (
        transition.isLoading || !transition.errorMessage ? (
          <div className="season-screen__loading" aria-busy="true">
            <div className="season-screen__skeleton" aria-hidden="true" />
            <p className="season-screen__sr" role="status">
              Loading the season change…
            </p>
          </div>
        ) : (
          <div className="season-screen__state">
            <p role="alert">{transition.errorMessage}</p>
            <button type="button" onClick={transition.retry}>
              Try again
            </button>
          </div>
        )
      ) : (
        <>
          <div ref={stepsRef} className="season-screen__steps">
            <SeasonDraftStepper
              steps={steps}
              currentStep={activeStep}
              details={{
                retention: `${retained.size} kept`,
                draft: `${drafted.size} ${drafted.size === 1 ? "pick" : "picks"}`,
                balances:
                  data.finances_enabled && data.fans_enabled
                    ? "Money and fans"
                    : data.finances_enabled
                      ? "Money"
                      : "Fans",
                review: "Confirm and start",
              }}
              onStepChange={go}
            />
          </div>

          <div className="season-screen__board">
            <div className="season-screen__main">
              {activeStep === "retention" && (
                <SeasonRetentionStep
                  data={data}
                  selected={retained}
                  draftedCount={drafted.size}
                  onSelectedChange={(update) =>
                    setRetainedEdit((previous) => update(previous ?? savedRetained))
                  }
                  onSaved={(result) => {
                    setRetainedEdit(new Set(result.retained_membership_ids));
                    saved("draft");
                  }}
                />
              )}

              {activeStep === "draft" && (
                <SeasonDraftStep
                  data={data}
                  retainedCount={retained.size}
                  selected={drafted}
                  hasBalances={hasBalances}
                  onSelectedChange={(update) =>
                    setDraftEdit((previous) => update(previous ?? savedDraft))
                  }
                  onSeen={rememberSeen}
                  onSaved={(result, destination) => {
                    setDraftEdit(new Set(result.draft_keys));
                    saved(destination === "back" ? "retention" : afterDraft);
                  }}
                />
              )}

              {activeStep === "balances" && (
                <SeasonBalancesStep
                  data={data}
                  retainedCount={retained.size}
                  draftedCount={drafted.size}
                  onBack={() => go("draft")}
                  onSaved={() => saved("review")}
                />
              )}

              {activeStep === "review" && (
                <SeasonDraftReviewStep
                  careerId={career.id}
                  review={review}
                  hasBalances={hasBalances}
                  onEdit={go}
                  onBack={() => go(afterDraft === "balances" ? "balances" : "draft")}
                  onConfirmed={() => {
                    setIsCompleted(true);
                    refreshCareer();
                  }}
                />
              )}
            </div>

            <SeasonRosterSheet
              season={to}
              people={people}
              retainedCount={retained.size}
              draftedCount={drafted.size}
              hasUnsaved={hasUnsaved}
            />
          </div>
        </>
      )}
    </section>
  );
}

export default function SeasonDraftScreen() {
  const { career, refreshCareer } = useOutletContext<MyGmOutletContext>();

  return (
    <SeasonDraftScreenContent
      key={career.id}
      career={career}
      refreshCareer={refreshCareer}
    />
  );
}
