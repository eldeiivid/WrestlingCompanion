import { useState } from "react";

import ExtendContractModal from "./ExtendContractModal";
import WrestlerTerminationAction from "./WrestlerTerminationAction";

import type { MyGmCareerDetails } from "../../types/mygm.types";
import type { WrestlerProfileData } from "../../types/roster/wrestlerProfile.types";

import "./WrestlerContractActions.scss";

interface WrestlerContractActionsProps {
  career: MyGmCareerDetails;
  profile: WrestlerProfileData;
  onChanged: () => void;
}

export default function WrestlerContractActions({
  career,
  profile,
  onChanged,
}: WrestlerContractActionsProps) {
  const [isExtensionOpen, setIsExtensionOpen] = useState(false);

  const { wrestler } = profile;
  const membership = wrestler.membership;

  if (!wrestler.is_on_roster || !membership) {
    return null;
  }

  const endTick = membership.contract_end_tick;
  const canExtend = endTick !== null && endTick >= profile.current_tick;

  function handleExtended() {
    setIsExtensionOpen(false);
    onChanged();
  }

  return (
    // Buttons only: the contract strip in the profile spotlight gives the context
    <div
      className="wrestler-contract-actions"
      role="group"
      aria-label="Manage contract"
    >
      {canExtend && (
        <button
          className="wrestler-contract-actions__button is-primary"
          type="button"
          aria-haspopup="dialog"
          onClick={() => setIsExtensionOpen(true)}
        >
          Extend
        </button>
      )}

      <WrestlerTerminationAction
        key={`terminate:${membership.id}`}
        careerId={career.id}
        membershipId={membership.id}
        wrestlerName={wrestler.name}
        wrestlerImage={wrestler.image_url}
        hasChampionships={profile.championships.length > 0}
        hasActiveRivalries={profile.rivalries.length > 0}
        onTerminated={onChanged}
      />

      {isExtensionOpen && canExtend && endTick !== null && (
        <ExtendContractModal
          key={`extend:${membership.id}`}
          careerId={career.id}
          membershipId={membership.id}
          wrestlerName={wrestler.name}
          wrestlerImage={wrestler.image_url}
          currentTick={profile.current_tick}
          contractEndTick={endTick}
          financesEnabled={career.finances_enabled}
          budgetAvailable={career.budget_total}
          onClose={() => setIsExtensionOpen(false)}
          onExtended={handleExtended}
        />
      )}
    </div>
  );
}
