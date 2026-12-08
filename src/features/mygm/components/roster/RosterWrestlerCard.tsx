import { Link } from "react-router-dom";
import { Clock3, TriangleAlert, UserRound } from "lucide-react";

import { useMyGmCareerPath } from "../../hooks/useMyGmCareerPath";
import { myGmWrestlerPath } from "../../routes/mygmPaths";
import type { DashboardChampionship } from "../../types/dashboard.types";
import type {
  CareerRosterCategory,
  CareerRosterWrestler,
} from "../../types/roster/careerRoster.types";
import CareerSetupArtwork from "../career-setup/CareerSetupArtwork";

import "./RosterWrestlerCard.scss";

interface RosterWrestlerCardProps {
  currentTick: number;
  wrestler: CareerRosterWrestler;
  championships: DashboardChampionship[];
}

const categoryLabels: Record<CareerRosterCategory, string> = {
  active: "Active",
  legend: "Legend",
  local: "Local",
};

function getContract(contractEndTick: number | null, currentTick: number) {
  const remaining =
    contractEndTick === null
      ? null
      : Math.max(0, contractEndTick - currentTick + 1);

  const tone =
    remaining === 0
      ? "is-expired"
      : remaining !== null && remaining <= 3
        ? "is-expiring"
        : "";

  const label =
    remaining === null
      ? "No expiration"
      : remaining === 0
        ? "Contract expired"
        : remaining === 1
          ? "Expires this week"
          : `${remaining} weeks left`;

  return { tone, label };
}

// Roster card (STYLE-GUIDE §7.1): portrait on top, name and skills over the fade below.
export default function RosterWrestlerCard({
  currentTick,
  wrestler,
  championships,
}: RosterWrestlerCardProps) {
  const careerPath = useMyGmCareerPath();

  const primaryClass = wrestler.primary_class?.trim() ?? "";
  const secondaryClass = wrestler.secondary_class?.trim() ?? "";
  const hasSecondaryClass =
    wrestler.in_ring_skill !== null &&
    wrestler.in_ring_skill >= 15 &&
    secondaryClass !== "" &&
    secondaryClass.toLowerCase() !== primaryClass.toLowerCase();

  const contract = getContract(
    wrestler.membership.contract_end_tick,
    currentTick,
  );
  const ContractIcon = contract.tone ? TriangleAlert : Clock3;
  const mic = wrestler.mic_skill;

  return (
    <Link
      className={`roster-card${championships.length > 0 ? " is-champion" : ""}`}
      to={myGmWrestlerPath(careerPath, wrestler.slug ?? wrestler.id)}
    >
      <span className="roster-card__photo" aria-hidden="true">
        <CareerSetupArtwork
          src={wrestler.image_url}
          fallback={<UserRound size={56} strokeWidth={1.2} />}
        />
      </span>

      <span className="roster-card__top">
        <span className="roster-card__pill">
          {wrestler.mygm_category
            ? categoryLabels[wrestler.mygm_category]
            : "Uncategorized"}
        </span>

        {championships.length > 0 && (
          <span className="roster-card__belts">
            {championships.map((title) => (
              <CareerSetupArtwork
                key={title.id}
                src={title.image_url}
                fallback={null}
              />
            ))}
          </span>
        )}
      </span>

      <span className="roster-card__kick">
        {wrestler.role === "face" ? "Face" : "Heel"}
        {" · "}
        {wrestler.gender === "male" ? "Male" : "Female"}
      </span>
      <h2>{wrestler.name}</h2>

      {championships.length > 0 && (
        <span className="roster-card__sr">
          Current champion:{" "}
          {championships.map((title) => title.name).join(", ")}.
        </span>
      )}

      <span className="roster-card__meta">
        {primaryClass || "Class not recorded"}
        {hasSecondaryClass && ` · ${secondaryClass}`}
      </span>

      <span className="roster-card__stats">
        <span>
          <small>Mic</small>
          {mic === null ? (
            <b>—</b>
          ) : (
            <span
              className="roster-card__mic"
              role="img"
              aria-label={`${mic} of 5`}
            >
              {[1, 2, 3, 4, 5].map((point) => (
                <i key={point} className={point <= mic ? "is-on" : undefined} />
              ))}
            </span>
          )}
        </span>
        <span>
          <small>Ring</small>
          <b>{wrestler.in_ring_skill ?? "—"}</b>
        </span>
      </span>

      <span className={`roster-card__contract ${contract.tone}`.trim()}>
        <ContractIcon size={13} aria-hidden="true" />
        <span className="roster-card__sr">Contract: </span>
        {contract.label}
      </span>
    </Link>
  );
}
