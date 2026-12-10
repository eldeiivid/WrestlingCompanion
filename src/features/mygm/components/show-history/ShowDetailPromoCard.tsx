import { useId } from "react";
import { Coins, Mic2, Repeat2, UsersRound } from "lucide-react";

import {
  countChangeFormatter,
  formatAmount,
  isGain,
  moneyChangeFormatter,
  moneyFormatter,
  segmentRivalries,
  sideNames,
} from "../../rules/showDetail";
import type { ShowDetailPromo } from "../../types/show-history/showDetail.types";
import CareerSetupArtwork from "../career-setup/CareerSetupArtwork";
import { Fact, RivalryFact } from "./ShowDetailParts";

import "./ShowDetailPromoCard.scss";

interface ShowDetailPromoCardProps {
  promo: ShowDetailPromo;
  financesRecorded: boolean;
}

// A promo of the running order (c-show-detail.html §3): a slimmer card, the speakers on the right
// at the render's own proportions so the whole body shows, the rating word as a pill
export default function ShowDetailPromoCard({
  promo,
  financesRecorded,
}: ShowDetailPromoCardProps) {
  const headingId = useId();
  const speakers = promo.participants.filter((p) => p.role === "initiator");
  const targets = promo.participants.filter((p) => p.role === "target");
  const support = promo.participants.filter((p) => p.role === "support");
  const shown = [...speakers, ...targets]
    .filter((person) => person.image_url)
    .slice(0, 2);
  const fans = formatAmount(promo.reported_fan_change, countChangeFormatter);
  const money = formatAmount(promo.reported_money_change, moneyChangeFormatter);
  const cost = financesRecorded
    ? formatAmount(promo.cost, moneyFormatter)
    : null;

  return (
    <article
      className={`show-promo${shown.length ? " has-faces" : ""}`}
      aria-labelledby={headingId}
    >
      {shown.length > 0 && (
        <span
          className={`show-promo__faces${shown.length > 1 ? " is-duo" : ""}`}
          aria-hidden="true"
        >
          {shown.map((person) => (
            <CareerSetupArtwork
              key={person.wrestler_id}
              src={person.image_url}
              fallback={null}
            />
          ))}
        </span>
      )}

      <div className="show-promo__copy">
        <div className="show-promo__tags">
          <span className="show-promo__kick">
            <Mic2 size={14} aria-hidden="true" />
            {promo.label}
          </span>
          <span
            className={`show-promo__pill${promo.promo_rating?.id === "excellent" ? " is-hot" : ""}`}
          >
            <span className="show-promo__sr">Promo rating: </span>
            {promo.promo_rating?.name ?? "Not rated"}
          </span>
        </div>
        <h3 id={headingId}>
          {speakers.length ? sideNames(speakers) : "Speaker not recorded"}
          {targets.length > 0 && (
            <span className="show-promo__target"> → {sideNames(targets)}</span>
          )}
        </h3>
        {support.length > 0 && (
          <span className="show-promo__note">
            With <b>{sideNames(support)}</b>
          </span>
        )}
      </div>

      <ul className="show-promo__facts">
        {fans && (
          <Fact icon={<UsersRound size={16} aria-hidden="true" />}>
            <span
              className={
                isGain(promo.reported_fan_change) ? "is-up" : undefined
              }
            >
              {fans}
            </span>{" "}
            fans
          </Fact>
        )}
        {money && (
          <Fact icon={<Coins size={16} aria-hidden="true" />}>
            <span
              className={
                isGain(promo.reported_money_change) ? "is-up" : undefined
              }
            >
              {money}
            </span>
          </Fact>
        )}
        {promo.promo_type_id === "turn" && (
          <Fact icon={<Repeat2 size={16} aria-hidden="true" />}>
            Switched between <b>Face</b> and <b>Heel</b>
          </Fact>
        )}
        {promo.promo_type_id === "class_change" && (
          <Fact icon={<Repeat2 size={16} aria-hidden="true" />}>
            Primary and secondary <b>classes swapped</b>
          </Fact>
        )}
        {segmentRivalries(promo).map((rivalry, index) => (
          <RivalryFact key={rivalry.id ?? index} rivalry={rivalry} />
        ))}
        {cost && (
          <Fact icon={<Coins size={16} aria-hidden="true" />}>
            Cost <b>{cost}</b>
          </Fact>
        )}
      </ul>
    </article>
  );
}
