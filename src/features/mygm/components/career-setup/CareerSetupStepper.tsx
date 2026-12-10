import "./CareerSetupStepper.scss";

interface CareerSetupStepperProps {
  steps: readonly string[];
  currentStep: number;
  disabled?: boolean;
  onSelect: (step: number) => void;
}

// Four skewed slabs (STYLE-GUIDE §4). Finished steps can be revisited; later ones stay locked.
export default function CareerSetupStepper({
  steps,
  currentStep,
  disabled = false,
  onSelect,
}: CareerSetupStepperProps) {
  return (
    <nav className="career-setup-stepper" aria-label="Career creation progress">
      <ol className="career-setup-stepper__list">
        {steps.map((step, index) => {
          const number = index + 1;
          const state = number < currentStep ? "done" : number === currentStep ? "current" : "next";

          return (
            <li key={step}>
              <button
                type="button"
                className="career-setup-stepper__step"
                data-state={state}
                disabled={disabled || number >= currentStep}
                aria-current={state === "current" ? "step" : undefined}
                onClick={() => onSelect(number)}
              >
                <span className="career-setup-stepper__label">
                  <small>0{number}</small>
                  <span className="career-setup-stepper__name">{step}</span>
                  {state === "done" && (
                    <span className="career-setup-stepper__sr">, completed</span>
                  )}
                </span>
                <span className="career-setup-stepper__bar" aria-hidden="true" />
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
