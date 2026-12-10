import { useOutletContext, useParams } from "react-router-dom";

import WrestlerSigningAction from "../../components/market/WrestlerSigningAction";
import WrestlerProfileView from "../../components/roster/profile/WrestlerProfileView";
import { useWrestlerProfile } from "../../hooks/roster/useWrestlerProfile";
import WrestlerContractActions from "../../components/market/WrestlerContractActions";
import type { MyGmOutletContext } from "../../types/mygm.types";

import "./WrestlerProfileScreen.scss";

interface WrestlerProfileScreenProps {
  origin?: "roster" | "market";
}

export default function WrestlerProfileScreen({
  origin = "roster",
}: WrestlerProfileScreenProps) {
  const {
    career,
    careerPath,
    refreshCareer,
    wrestlerId: rosterWrestlerId,
  } = useOutletContext<MyGmOutletContext>();
  const { wrestlerId: marketWrestlerId } = useParams<{ wrestlerId: string }>();
  const wrestlerId =
    origin === "market" ? marketWrestlerId : (rosterWrestlerId ?? undefined);

  const { data, isLoading, errorMessage, retry } = useWrestlerProfile(
    career.id,
    wrestlerId,
  );

  function handleContractChanged() {
    refreshCareer();
    retry();
  }

  return (
    <WrestlerProfileView
      careerId={career.id}
      backPath={`${careerPath}/${origin}`}
      backLabel={origin === "market" ? "Market" : "Roster"}
      data={data}
      championshipHistory={data?.championship_history}
      isLoading={isLoading}
      errorMessage={errorMessage}
      canRefresh={Boolean(wrestlerId)}
      onRetry={retry}
      contractHistoryWrestlerId={data?.wrestler.id}
      actions={
        data ? (
          data.wrestler.is_on_roster ? (
            data.wrestler.membership ? (
              <WrestlerContractActions
                key={data.wrestler.membership.id}
                career={career}
                profile={data}
                onChanged={handleContractChanged}
              />
            ) : null
          ) : (
            <WrestlerSigningAction
              key={`${career.id}:${data.wrestler.id}`}
              career={career}
              wrestler={{
                source: "career",
                wrestlerId: data.wrestler.id,
              }}
              wrestlerName={data.wrestler.name}
              wrestlerImage={data.wrestler.image_url}
              onSigned={handleContractChanged}
            />
          )
        ) : null
      }
    />
  );
}
