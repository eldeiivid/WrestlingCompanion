import type {
  BookingResultsStep,
  BookingResultsStepId,
} from "../../types/booking/bookingResults.types";

import "./BookingResultsStepper.scss";

interface BookingResultsStepperProps {
  steps: BookingResultsStep[];
  details: Record<BookingResultsStepId, string>;
  currentStep: BookingResultsStepId;
  disabled?: boolean;
  onStepChange: (stepId: BookingResultsStepId) => void;
}

// Three skewed steps; each opens once the one before it is complete
export default function BookingResultsStepper({
  steps,
  details,
  currentStep,
  disabled = false,
  onStepChange,
}: BookingResultsStepperProps) {
  return (
    <nav className="results-steps" aria-label="Results steps">
      <ol>
        {steps.map((step, index) => (
          <li key={step.id}>
            <button
              type="button"
              className={step.isComplete ? "is-done" : undefined}
              disabled={disabled || !step.isAvailable}
              aria-current={step.id === currentStep ? "step" : undefined}
              onClick={() => onStepChange(step.id)}
            >
              <span className="results-steps__n" aria-hidden="true">
                {index + 1}
              </span>
              <b>{step.label}</b>
              <small>{details[step.id]}</small>
            </button>
          </li>
        ))}
      </ol>
    </nav>
  );
}
