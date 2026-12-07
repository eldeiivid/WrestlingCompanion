import { useState } from "react";

import SignWrestlerModal from "./SignWrestlerModal";

import type {
  SigningWrestlerReference,
  SignWrestlerResult,
} from "../../types/market/marketContracts.types";
import type { MyGmCareerDetails } from "../../types/mygm.types";

import "./WrestlerContractActions.scss";

interface WrestlerSigningActionProps {
  career: MyGmCareerDetails;
  wrestler: SigningWrestlerReference;
  wrestlerName: string;
  wrestlerImage?: string | null;
  onSigned: (result: SignWrestlerResult) => void;
}

export default function WrestlerSigningAction({
  career,
  wrestler,
  wrestlerName,
  wrestlerImage = null,
  onSigned,
}: WrestlerSigningActionProps) {
  const [isOpen, setIsOpen] = useState(false);

  function handleSigned(result: SignWrestlerResult) {
    setIsOpen(false);
    onSigned(result);
  }

  return (
    <>
      <button
        className="wrestler-contract-actions__button is-primary"
        type="button"
        aria-haspopup="dialog"
        onClick={() => setIsOpen(true)}
      >
        Sign wrestler
      </button>

      {isOpen && (
        <SignWrestlerModal
          careerId={career.id}
          wrestler={wrestler}
          wrestlerName={wrestlerName}
          wrestlerImage={wrestlerImage}
          currentTick={career.current_tick}
          financesEnabled={career.finances_enabled}
          budgetAvailable={career.budget_total}
          onClose={() => setIsOpen(false)}
          onSigned={handleSigned}
        />
      )}
    </>
  );
}
