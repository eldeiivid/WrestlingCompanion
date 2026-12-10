import { useId, useState } from "react";
import { useNavigate, useOutletContext } from "react-router-dom";
import { RefreshCw } from "lucide-react";

import CareerDangerZone from "../../components/settings/CareerDangerZone";
import CareerRulesOverview from "../../components/settings/CareerRulesOverview";
import CareerSettingsCard from "../../components/settings/CareerSettingsCard";
import { useCareerSettings } from "../../hooks/settings/useCareerSettings";
import type { MyGmOutletContext } from "../../types/mygm.types";
import type { DeleteCareerResult } from "../../types/settings/careerSettings.types";

import "./CareerSettingsScreen.scss";

// Remove this career's local results drafts when storage is available.
function clearResultDrafts(careerId: string) {
  try {
    const prefix = `wc:mygm:results:v1:${careerId}:`;
    const keysToRemove: string[] = [];

    for (let index = 0; index < localStorage.length; index += 1) {
      const key = localStorage.key(index);
      if (key?.startsWith(prefix)) keysToRemove.push(key);
    }

    for (const key of keysToRemove) localStorage.removeItem(key);
  } catch {
    // Storage cleanup must not prevent navigation after deletion.
  }
}

function SettingsSkeleton() {
  return (
    <div className="settings-screen__skeleton" aria-hidden="true">
      <span className="is-card" />
      <span className="is-title" />
      <div>
        <span />
        <span />
        <span />
      </div>
      <div className="is-track">
        <span />
        <span />
        <span />
      </div>
    </div>
  );
}

// Career settings (c-settings.html): the save on its brand's stage with inline rename, the rules
// chosen at creation with what the app tracks, and the danger zone
export default function CareerSettingsScreen() {
  const { career, careerPath, refreshCareer } =
    useOutletContext<MyGmOutletContext>();
  const navigate = useNavigate();
  const headingId = useId();
  const { data, isLoading, errorMessage, retry } = useCareerSettings(career.id);
  // The rename returns the saved name before the career header refreshes
  const [renamedName, setRenamedName] = useState<string | null>(null);

  function handleDeleted(result: DeleteCareerResult) {
    clearResultDrafts(result.career_id);
    navigate("/mygm", { replace: true });
  }

  return (
    <section className="settings-screen" aria-labelledby={headingId}>
      <header className="settings-screen__head">
        <h1 id={headingId}>Settings</h1>
        <span className="settings-screen__sub">
          Your save, its rules and how to remove it
        </span>
        <div className="settings-screen__actions">
          <button
            className="settings-screen__icon-button"
            type="button"
            aria-label="Refresh career settings"
            disabled={isLoading}
            onClick={retry}
          >
            <RefreshCw size={18} aria-hidden="true" />
          </button>
        </div>
      </header>

      <div className="settings-screen__body" aria-busy={isLoading}>
        {isLoading && (
          <>
            <p className="settings-screen__sr" role="status">
              Loading career settings…
            </p>
            <SettingsSkeleton />
          </>
        )}

        {!isLoading && errorMessage && (
          <div className="settings-screen__state">
            <h2>Settings could not be loaded</h2>
            <p role="alert">{errorMessage}</p>
            <button
              className="settings-screen__button is-primary"
              type="button"
              onClick={retry}
            >
              Try again
            </button>
          </div>
        )}

        {!isLoading && !errorMessage && data && (
          <>
            <CareerSettingsCard
              key={`settings:${data.career.id}`}
              career={career}
              data={data}
              onRenamed={(result) => {
                setRenamedName(result.name);
                refreshCareer();
              }}
            />
            <CareerRulesOverview data={data} careerPath={careerPath} />
            <CareerDangerZone
              careerId={data.career.id}
              careerName={renamedName ?? data.career.name}
              brandLogoUrl={career.brand_logo_url}
              onDeleted={handleDeleted}
            />
          </>
        )}
      </div>
    </section>
  );
}
