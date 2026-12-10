import type { CSSProperties } from "react";

import type {
  SeasonDraftFlowStep,
  SeasonDraftStepId,
} from "../../types/season-draft/seasonDraftFlow.types";

import "../booking/BookingResultsStepper.scss";

interface SeasonDraftStepperProps {
  steps: SeasonDraftFlowStep[];
  details: Record<SeasonDraftStepId, string>;
  currentStep: SeasonDraftStepId;
  disabled?: boolean;
  onStepChange: (stepId: SeasonDraftStepId) => void;
}

const labels: Record<SeasonDraftStepId, string> = {
  retention: "Retain",
  draft: "Draft",
  balances: "Balances",
  review: "Review",
};

// The results flow's skewed steps (c-season.html): earlier steps open again, later ones
// open through the Save button of the step before
export default function SeasonDraftStepper({
  steps,
  details,
  currentStep,
  disabled = false,
  onStepChange,
}: SeasonDraftStepperProps) {
  const currentIndex = steps.findIndex((step) => step.id === currentStep);

  return (
    <nav
      className="results-steps"
      aria-label="Season change steps"
      style={{ "--steps": steps.length } as CSSProperties}
    >
      <ol>
        {steps.map((step, index) => (
          <li key={step.id}>
            <button
              type="button"
              className={step.isComplete ? "is-done" : undefined}
              disabled={disabled || index > currentIndex}
              aria-current={step.id === currentStep ? "step" : undefined}
              onClick={() => onStepChange(step.id)}
            >
              <span className="results-steps__n" aria-hidden="true">
                {String(index + 1).padStart(2, "0")}
              </span>
              <b>{labels[step.id]}</b>
              <small>{details[step.id]}</small>
            </button>
          </li>
        ))}
      </ol>
    </nav>
  );
}
