import { useState } from "react";

import TerminateContractModal from "./TerminateContractModal";

import type { TerminateContractResult } from "../../types/market/marketContracts.types";

interface WrestlerTerminationActionProps {
  careerId: string;
  membershipId: string;
  wrestlerName: string;
  wrestlerImage?: string | null;
  hasChampionships: boolean;
  hasActiveRivalries: boolean;
  onTerminated: (result: TerminateContractResult) => void;
}

export default function WrestlerTerminationAction({
  careerId,
  membershipId,
  wrestlerName,
  wrestlerImage = null,
  hasChampionships,
  hasActiveRivalries,
  onTerminated,
}: WrestlerTerminationActionProps) {
  const [isOpen, setIsOpen] = useState(false);

  function handleTerminated(result: TerminateContractResult) {
    setIsOpen(false);
    onTerminated(result);
  }

  return (
    <>
      <button
        className="wrestler-contract-actions__button"
        type="button"
        aria-haspopup="dialog"
        onClick={() => setIsOpen(true)}
      >
        Release
      </button>

      {isOpen && (
        <TerminateContractModal
          careerId={careerId}
          membershipId={membershipId}
          wrestlerName={wrestlerName}
          wrestlerImage={wrestlerImage}
          hasChampionships={hasChampionships}
          hasActiveRivalries={hasActiveRivalries}
          onClose={() => setIsOpen(false)}
          onTerminated={handleTerminated}
        />
      )}
    </>
  );
}
