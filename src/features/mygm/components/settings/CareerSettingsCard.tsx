import { useEffect, useId, useRef, useState } from "react";
import type { CSSProperties, FormEvent } from "react";
import { Check, Pencil } from "lucide-react";

import arenaBackground from "../../../../assets/backgrounds/news-arena-destkop.webp";
import CareerSetupArtwork from "../career-setup/CareerSetupArtwork";
import { useRenameCareer } from "../../hooks/settings/useRenameCareer";
import type { MyGmCareerDetails } from "../../types/mygm.types";
import type {
  CareerSettingsData,
  RenameCareerResult,
} from "../../types/settings/careerSettings.types";

interface Props {
  career: MyGmCareerDetails;
  data: CareerSettingsData;
  onRenamed: (result: RenameCareerResult) => void;
}

// Match PostgreSQL btrim(text), which removes surrounding spaces.
function normalizeName(value: string): string {
  return value.replace(/^ +| +$/g, "");
}

function formatGameVersion(value: string): string {
  return value === "wwe2k26" ? "WWE 2K26" : value;
}

const createdFormat = new Intl.DateTimeFormat("en-US", { dateStyle: "medium" });

// The save on its brand's stage (c-settings.html §2): logo, GM, the name with inline rename and
// the season strip
export default function CareerSettingsCard({ career, data, onRenamed }: Props) {
  const nameId = useId();
  const countId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const editButtonRef = useRef<HTMLButtonElement>(null);
  const focusEditRef = useRef(false);
  const mountedRef = useRef(true);

  const [savedName, setSavedName] = useState(data.career.name);
  const [name, setName] = useState(data.career.name);
  const [editing, setEditing] = useState(false);
  const [saved, setSaved] = useState(false);
  const { isSaving, errorMessage, rename, clearError } = useRenameCareer();

  const normalizedName = normalizeName(name);
  const characterCount = Array.from(normalizedName).length;
  const validName = characterCount >= 1 && characterCount <= 100;
  const canSave = validName && normalizedName !== savedName && !isSaving;

  const { season, week } = data.career;
  const weeksPerSeason = data.rules.weeks_per_season;
  const weeksLeft = Math.max(0, weeksPerSeason - week);
  const stageStyle = {
    "--settings-stage": `url(${JSON.stringify(career.brand_background_url || arenaBackground)})`,
  } as CSSProperties;

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    if (editing) {
      inputRef.current?.focus();
      inputRef.current?.select();
    } else if (focusEditRef.current) {
      focusEditRef.current = false;
      editButtonRef.current?.focus();
    }
  }, [editing]);

  function startEditing() {
    setName(savedName);
    setSaved(false);
    clearError();
    setEditing(true);
  }

  function cancel() {
    if (isSaving) return;
    setName(savedName);
    clearError();
    focusEditRef.current = true;
    setEditing(false);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canSave) return;

    const result = await rename({ careerId: data.career.id, name: normalizedName });
    if (!result || !mountedRef.current) return;

    setSavedName(result.name);
    setName(result.name);
    setSaved(true);
    focusEditRef.current = true;
    setEditing(false);
    onRenamed(result);
  }

  return (
    <section
      className={`settings-card${career.manager_image_url ? " has-gm" : ""}`}
      aria-labelledby={nameId}
      style={stageStyle}
    >
      <div className="settings-card__bg" aria-hidden="true" />

      <div className="settings-card__main">
        {career.brand_logo_url && (
          <div className="settings-card__brand">
            <CareerSetupArtwork src={career.brand_logo_url} fallback={null} />
          </div>
        )}

        {editing ? (
          <form className="settings-card__rename" onSubmit={submit} aria-busy={isSaving}>
            <h2 id={nameId} className="settings-card__sr">
              {savedName}
            </h2>
            <label className="settings-card__label" htmlFor={`${nameId}-input`}>
              Career name
            </label>
            <span className="settings-card__field">
              <input
                id={`${nameId}-input`}
                ref={inputRef}
                type="text"
                value={name}
                required
                disabled={isSaving}
                autoComplete="off"
                aria-invalid={!validName}
                aria-describedby={countId}
                onChange={(event) => {
                  setName(event.target.value);
                  clearError();
                }}
                onKeyDown={(event) => {
                  if (event.key === "Escape") {
                    event.preventDefault();
                    cancel();
                  }
                }}
              />
            </span>
            <div className="settings-card__rename-row">
              <span
                id={countId}
                className={`settings-card__count${validName ? "" : " is-bad"}`}
              >
                {validName
                  ? `${characterCount} / 100 characters`
                  : "Enter a name between 1 and 100 characters."}
              </span>
              <button
                className="settings-screen__button"
                type="button"
                disabled={isSaving}
                onClick={cancel}
              >
                Cancel
              </button>
              <button
                className="settings-screen__button is-primary"
                type="submit"
                disabled={!canSave}
              >
                {isSaving ? "Saving…" : "Save name"}
              </button>
            </div>
            {errorMessage && (
              <p className="settings-card__error" role="alert">
                {errorMessage}
              </p>
            )}
          </form>
        ) : (
          <div className="settings-card__name-row">
            <h2 id={nameId} className="settings-card__name">
              {savedName}
            </h2>
            <button
              ref={editButtonRef}
              className="settings-screen__icon-button"
              type="button"
              aria-label="Rename career"
              onClick={startEditing}
            >
              <Pencil size={18} aria-hidden="true" />
            </button>
          </div>
        )}

        <p className="settings-card__saved" role="status">
          {saved && !editing && (
            <>
              <Check size={16} aria-hidden="true" />
              Career name saved
            </>
          )}
        </p>

        <p className="settings-card__meta">
          <span>
            GM <b>{career.manager_name}</b>
          </span>
          <span>{formatGameVersion(data.career.game_version)}</span>
          <span>
            Started{" "}
            <b>
              <time dateTime={data.career.created_at}>
                {createdFormat.format(new Date(data.career.created_at))}
              </time>
            </b>
          </span>
        </p>

        <div className="settings-card__season">
          <p>
            <b>
              Season {season} · Week {week}
            </b>
            <span>
              {weeksLeft} {weeksLeft === 1 ? "week" : "weeks"} left in the season ·{" "}
              {weeksPerSeason} in all
            </span>
          </p>
          <div
            className="settings-card__weeks"
            role="img"
            aria-label={`Week ${week} of ${weeksPerSeason}`}
            style={{ "--weeks": weeksPerSeason } as CSSProperties}
          >
            {Array.from({ length: weeksPerSeason }, (_, index) => (
              <i
                key={index}
                className={
                  index + 1 < week ? "is-done" : index + 1 === week ? "is-now" : undefined
                }
              />
            ))}
          </div>
        </div>
      </div>

      {career.manager_image_url && (
        <div className="settings-card__gm" aria-hidden="true">
          <CareerSetupArtwork src={career.manager_image_url} fallback={null} />
        </div>
      )}
    </section>
  );
}
