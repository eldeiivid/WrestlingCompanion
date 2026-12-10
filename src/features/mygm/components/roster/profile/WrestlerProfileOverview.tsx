import type { ReactNode } from "react";
import { UserRound } from "lucide-react";

import type {
  CareerRosterAcquisition,
  CareerRosterCategory,
} from "../../../types/roster/careerRoster.types";
import type {
  WrestlerProfileChampionship,
  WrestlerProfileWrestler,
} from "../../../types/roster/wrestlerProfile.types";
import CareerSetupArtwork from "../../career-setup/CareerSetupArtwork";
import { formatShortTick, plural } from "./profileFormat";

import "./WrestlerProfileOverview.scss";

interface WrestlerProfileOverviewProps {
  headingId: string;
  wrestler: WrestlerProfileWrestler;
  currentTick: number;
  championships: WrestlerProfileChampionship[];
  winRate: number | null;
  actions?: ReactNode;
}

const categoryLabels: Record<CareerRosterCategory, string> = {
  active: "Active",
  legend: "Legend",
  local: "Local",
};

const acquisitionLabels: Record<CareerRosterAcquisition, string> = {
  draft: "the draft",
  market: "the market",
  custom: "a custom signing",
  transfer: "a transfer",
};

// The secondary class unlocks at this ring level (STYLE-GUIDE · roster rules)
const SECONDARY_CLASS_LEVEL = 15;

function getContract(
  wrestler: WrestlerProfileWrestler,
  currentTick: number,
): { label: string; detail: string; tone: "" | "is-warn" | "is-expired" } {
  const membership = wrestler.membership;

  if (!wrestler.is_on_roster || !membership) {
    return {
      label: "Not on your roster",
      detail:
        "Enter the contract details from your game to sign this wrestler.",
      tone: "",
    };
  }

  const via = acquisitionLabels[membership.acquisition_type];
  const weeksOnRoster = Math.max(0, currentTick - membership.joined_tick);

  if (membership.contract_end_tick === null) {
    return {
      label: "No expiration",
      detail: `Joined ${formatShortTick(membership.joined_tick)} through ${via} · ${plural(weeksOnRoster, "week")} on your roster`,
      tone: "",
    };
  }

  const remaining = Math.max(0, membership.contract_end_tick - currentTick + 1);

  return {
    label:
      remaining === 0
        ? "Contract expired"
        : remaining === 1
          ? "Expires this week"
          : `${remaining} weeks left`,
    detail: `Until ${formatShortTick(membership.contract_end_tick)} · signed through ${via}`,
    tone: remaining === 0 ? "is-expired" : remaining <= 3 ? "is-warn" : "",
  };
}

// Wrestler profile · spotlight (c-wrestler-profile.html): photo, identity, skills and the contract strip.
export default function WrestlerProfileOverview({
  headingId,
  wrestler,
  currentTick,
  championships,
  winRate,
  actions,
}: WrestlerProfileOverviewProps) {
  const primaryClass = wrestler.primary_class?.trim() ?? "";
  const secondaryClass = wrestler.secondary_class?.trim() ?? "";
  const ring = wrestler.in_ring_skill;
  const canHaveSecondary = ring !== null && ring >= SECONDARY_CLASS_LEVEL;
  const hasSecondary =
    canHaveSecondary &&
    secondaryClass !== "" &&
    secondaryClass.toLowerCase() !== primaryClass.toLowerCase();

  const isChampion = championships.some((title) => title.category !== "mitb");
  const hasBriefcase = championships.some((title) => title.category === "mitb");
  const contract = getContract(wrestler, currentTick);
  const mic = wrestler.mic_skill;

  return (
    <section className="wrestler-spotlight" aria-labelledby={headingId}>
      <span className="wrestler-spotlight__glow" aria-hidden="true" />
      <span className="wrestler-spotlight__photo" aria-hidden="true">
        <CareerSetupArtwork
          src={wrestler.image_url}
          fallback={<UserRound size={120} strokeWidth={1} />}
        />
      </span>

      <span className="wrestler-spotlight__pills">
        <span className="wrestler-spotlight__pill">
          {wrestler.mygm_category
            ? categoryLabels[wrestler.mygm_category]
            : "Uncategorized"}
        </span>
        {isChampion && (
          <span className="wrestler-spotlight__pill is-hot">Champion</span>
        )}
        {hasBriefcase && (
          <span className="wrestler-spotlight__pill is-hot">
            Money in the Bank
          </span>
        )}
        {contract.tone && (
          <span className={`wrestler-spotlight__pill ${contract.tone}`}>
            {contract.label}
          </span>
        )}
      </span>

      <span className="wrestler-spotlight__kick">
        {wrestler.role === "face" ? "Face" : "Heel"} ·{" "}
        {wrestler.gender === "male" ? "Male" : "Female"}
      </span>
      <h1 id={headingId}>{wrestler.name}</h1>
      <p className="wrestler-spotlight__class">
        <b>{primaryClass || "Class not recorded"}</b>
        {hasSecondary
          ? ` · ${secondaryClass}`
          : ring !== null && ring < SECONDARY_CLASS_LEVEL
            ? ` · Secondary class unlocks at ring level ${SECONDARY_CLASS_LEVEL}`
            : " · No secondary class"}
      </p>

      {championships.length > 0 && (
        <ul
          className="wrestler-spotlight__belts"
          aria-label="Current championships and briefcases"
        >
          {championships.map((title) => (
            <li key={title.reign_id}>
              <CareerSetupArtwork src={title.image_url} fallback={null} />
              <span>
                {title.name}
                <small>
                  {plural(title.duration_weeks, "week")}
                  {title.category !== "mitb" &&
                    ` · ${plural(title.defenses, "defense")}`}
                </small>
              </span>
            </li>
          ))}
        </ul>
      )}

      <dl className="wrestler-spotlight__chips">
        <div>
          <dt>Mic skill</dt>
          <dd>
            {mic === null ? (
              <b>—</b>
            ) : (
              <span
                className="wrestler-spotlight__mic"
                role="img"
                aria-label={`${mic} of 5`}
              >
                {[1, 2, 3, 4, 5].map((point) => (
                  <i
                    key={point}
                    className={point <= mic ? "is-on" : undefined}
                  />
                ))}
              </span>
            )}
          </dd>
        </div>
        <div>
          <dt>Ring level</dt>
          <dd>
            <b>{ring ?? "—"}</b>
            {ring !== null && ring < SECONDARY_CLASS_LEVEL && (
              <progress
                className="wrestler-spotlight__unlock"
                max={SECONDARY_CLASS_LEVEL}
                value={ring}
                aria-label={`Progress toward the secondary class: level ${ring} of ${SECONDARY_CLASS_LEVEL}`}
              />
            )}
          </dd>
        </div>
        <div>
          <dt>Win rate</dt>
          <dd>
            <b>
              {winRate === null ? (
                "—"
              ) : (
                <>
                  {Number.isInteger(winRate) ? winRate : winRate.toFixed(1)}
                  <i>%</i>
                </>
              )}
            </b>
          </dd>
        </div>
      </dl>

      <div className={`wrestler-spotlight__contract ${contract.tone}`.trim()}>
        <span className="wrestler-spotlight__terms">
          <small>Contract</small>
          <b>{contract.label}</b>
          <span>{contract.detail}</span>
        </span>
        {actions}
      </div>
    </section>
  );
}
