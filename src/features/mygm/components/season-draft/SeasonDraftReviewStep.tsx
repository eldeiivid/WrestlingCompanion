import { useId, useState } from "react";
import { TriangleAlert, Trophy, UserRound } from "lucide-react";

import CareerSetupArtwork from "../career-setup/CareerSetupArtwork";
import SeasonConfirmDialog from "./SeasonConfirmDialog";
import SeasonStepBar from "./SeasonStepBar";
import { useConfirmSeasonDraft } from "../../hooks/season-draft/useConfirmSeasonDraft";

import type { SeasonDraftConfirmationResult } from "../../types/season-draft/seasonDraftConfirmation.types";
import type { SeasonDraftStepId } from "../../types/season-draft/seasonDraftFlow.types";
import type {
  SeasonDraftReviewData,
  SeasonDraftReviewWrestler,
} from "../../types/season-draft/seasonDraftReview.types";

import "./SeasonDraftSteps.scss";
import "./SeasonDraftReviewStep.scss";

interface SeasonDraftReviewStepProps {
  careerId: string;
  review: {
    data: SeasonDraftReviewData | null;
    isLoading: boolean;
    errorMessage: string;
    retry: () => void;
  };
  hasBalances: boolean;
  onEdit: (step: SeasonDraftStepId) => void;
  onBack: () => void;
  onConfirmed: (result: SeasonDraftConfirmationResult) => void;
}

const numberFormatter = new Intl.NumberFormat("en-US");
const moneyFormatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

function initials(name: string) {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0] ?? "")
    .join("");
}

function Face({ name, src }: { name: string; src: string | null }) {
  return (
    <CareerSetupArtwork
      src={src}
      fallback={<span className="season-review__initials">{initials(name) || <UserRound size={20} />}</span>}
    />
  );
}

function joinNames(names: string[]) {
  return names.join(" & ");
}

// Step 4 (c-season.html): the Season roster, what happens to each title and rivalry, then the
// confirm dialog. Everything here comes from the saved selection (wc_get_mygm_season_draft_review).
export default function SeasonDraftReviewStep({
  careerId,
  review,
  hasBalances,
  onEdit,
  onBack,
  onConfirmed,
}: SeasonDraftReviewStepProps) {
  const headingId = useId();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const { isConfirming, errorMessage: confirmError, confirm, clearError } =
    useConfirmSeasonDraft();

  const { data, isLoading, errorMessage, retry } = review;

  if (!data) {
    return (
      <section className="season-step" aria-busy={isLoading}>
        {isLoading || !errorMessage ? (
          <>
            <div className="season-review__skeleton" aria-hidden="true" />
            <p className="season-step__sr" role="status">
              Loading the season review…
            </p>
          </>
        ) : (
          <div className="season-step__state">
            <p role="alert">{errorMessage}</p>
            <button type="button" onClick={retry}>
              Try again
            </button>
          </div>
        )}
      </section>
    );
  }

  // Picks that left the pool are not in the roster; the review only lists their keys
  const unavailable = data.unavailable_draft_keys.length;
  const onRoster = new Set(
    data.roster
      .map((person) => person.wrestler_id)
      .filter((id): id is string => id !== null),
  );
  const retained = data.roster.filter((person) => person.source === "retained");
  const drafted = data.roster.filter((person) => person.source === "draft");
  const finalCount = data.roster.length;
  const vacated = data.championships.filter((title) => title.will_vacate);
  const ending = data.rivalries.filter((rivalry) => rivalry.will_end);
  const missingBalances =
    (data.finances_enabled && data.starting_money === null) ||
    (data.fans_enabled && data.starting_fans === null);
  const canConfirm = unavailable === 0 && !missingBalances && !isConfirming;
  const from = data.transition.from_season;
  const to = data.transition.to_season;

  const money =
    data.starting_money === null ? "—" : moneyFormatter.format(BigInt(data.starting_money));
  const fans =
    data.starting_fans === null ? "—" : numberFormatter.format(BigInt(data.starting_fans));

  function people(list: SeasonDraftReviewWrestler[], isDraft: boolean) {
    return list.map((person) => (
      <li key={person.selection_key}>
        <span className="season-review__face">
          <Face name={person.name} src={person.image_url} />
        </span>
        {isDraft && <span className="season-review__pill is-hot">New</span>}
        <b>{person.name}</b>
      </li>
    ));
  }

  async function handleConfirm() {
    if (!data || !canConfirm) return;
    const result = await confirm({
      careerId,
      transitionId: data.transition.id,
      expectedReview: data,
    });
    if (result) onConfirmed(result);
  }

  return (
    <section className="season-step season-review" aria-labelledby={headingId}>
      <section className="season-review__recap">
        <span className="season-review__kick">Season {to} · Week 1</span>
        <h2 id={headingId}>
          {finalCount} {finalCount === 1 ? "wrestler" : "wrestlers"} ready
        </h2>
        <dl className="season-review__tiles">
          <div>
            <dt>Retained</dt>
            <dd>{retained.length}</dd>
          </div>
          <div>
            <dt>Drafted</dt>
            <dd>{drafted.length}</dd>
          </div>
          {data.finances_enabled && (
            <div>
              <dt>Money</dt>
              <dd>{money}</dd>
            </div>
          )}
          {data.fans_enabled && (
            <div>
              <dt>Fans</dt>
              <dd>{fans}</dd>
            </div>
          )}
        </dl>
      </section>

      {unavailable > 0 && (
        <div className="season-review__alert" role="alert">
          <TriangleAlert size={20} aria-hidden="true" />
          <p>
            <b>
              {unavailable} draft {unavailable === 1 ? "pick is" : "picks are"}
            </b>{" "}
            no longer in the draft pool. Swap {unavailable === 1 ? "it" : "them"} before
            confirming.
          </p>
          <button type="button" onClick={() => onEdit("draft")}>
            Edit draft ›
          </button>
        </div>
      )}

      {missingBalances && hasBalances && (
        <div className="season-review__alert" role="alert">
          <TriangleAlert size={20} aria-hidden="true" />
          <p>Enter the starting balances before confirming.</p>
          <button type="button" onClick={() => onEdit("balances")}>
            Edit balances ›
          </button>
        </div>
      )}

      <section className="season-review__block" aria-label={`Retained, ${retained.length}`}>
        <header>
          <h3>Retained · {retained.length}</h3>
          <button type="button" onClick={() => onEdit("retention")}>
            Edit ›
          </button>
        </header>
        {retained.length > 0 ? (
          <ul className="season-review__roster">{people(retained, false)}</ul>
        ) : (
          <p className="season-review__none">Nobody retained from Season {from}.</p>
        )}
      </section>

      <section className="season-review__block" aria-label={`Drafted, ${drafted.length}`}>
        <header>
          <h3>Drafted · {drafted.length}</h3>
          <button type="button" onClick={() => onEdit("draft")}>
            Edit ›
          </button>
        </header>
        {drafted.length > 0 ? (
          <ul className="season-review__roster">{people(drafted, true)}</ul>
        ) : (
          <p className="season-review__none">No draft picks.</p>
        )}
      </section>

      <section className="season-review__block" aria-label="Titles">
        <header>
          <h3>Titles</h3>
          <p>A title becomes vacant when a champion isn&apos;t on the Season {to} roster.</p>
        </header>
        {data.championships.length > 0 ? (
          <ul className="season-review__changes">
            {data.championships.map((title) => {
              const leaving = title.holders.filter((holder) => !onRoster.has(holder.id));
              const isBriefcase = title.category === "mitb";
              return (
                <li key={title.id}>
                  <span className={`season-review__belt${title.will_vacate ? " is-off" : ""}`}>
                    <CareerSetupArtwork src={title.image_url} fallback={<Trophy size={30} aria-hidden="true" />} />
                  </span>
                  <span className="season-review__what">
                    <b>{title.name}</b>
                    <small>
                      {joinNames(title.holders.map((holder) => holder.name)) || "No champion"}
                      {title.will_vacate && leaving.length > 0 &&
                        ` · ${joinNames(leaving.map((holder) => holder.name))} not on the roster`}
                    </small>
                  </span>
                  <span className={`season-review__pill${title.will_vacate ? " is-warn" : " is-ok"}`}>
                    {title.will_vacate
                      ? isBriefcase
                        ? "Becomes unclaimed"
                        : "Becomes vacant"
                      : "Continues"}
                  </span>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="season-review__none">No title has a champion right now.</p>
        )}
      </section>

      <section className="season-review__block" aria-label="Rivalries">
        <header>
          <h3>Rivalries</h3>
          <p>A rivalry ends when one of its wrestlers leaves.</p>
        </header>
        {data.rivalries.length > 0 ? (
          <ul className="season-review__changes">
            {data.rivalries.map((rivalry) => {
              const sides = ([1, 2] as const).map((side) =>
                rivalry.members.filter((member) => member.side === side),
              );
              const leaving = rivalry.members.filter((member) => !onRoster.has(member.id));
              return (
                <li key={rivalry.id}>
                  <span className="season-review__versus" aria-hidden="true">
                    {sides.map((side, index) =>
                      side[0] ? (
                        <span key={side[0].id} className="season-review__face">
                          <Face name={side[0].name} src={side[0].image_url} />
                        </span>
                      ) : (
                        <span key={index} className="season-review__face" />
                      ),
                    )}
                  </span>
                  <span className="season-review__what">
                    <b>
                      {rivalry.name?.trim() ||
                        sides
                          .map((side) => joinNames(side.map((member) => member.name)) || "TBD")
                          .join(" vs ")}
                    </b>
                    <small>
                      <span className="season-review__level" role="img" aria-label={`Level ${rivalry.level} of 4`}>
                        {[1, 2, 3, 4].map((level) => (
                          <i key={level} className={level <= rivalry.level ? "is-on" : undefined} />
                        ))}
                      </span>
                      {rivalry.will_end && leaving.length > 0 &&
                        ` · ${joinNames(leaving.map((member) => member.name))} not on the roster`}
                    </small>
                  </span>
                  <span className={`season-review__pill${rivalry.will_end ? " is-warn" : " is-ok"}`}>
                    {rivalry.will_end ? "Ends" : "Continues"}
                  </span>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="season-review__none">No active rivalries.</p>
        )}
      </section>

      <SeasonStepBar
        status={
          <>
            Confirming closes the <b>Season {from} contracts</b> and opens fresh ones
            for these <b>{finalCount} wrestlers</b>.{" "}
            {vacated.length > 0 ? (
              <b>
                {vacated.length} {vacated.length === 1 ? "title becomes" : "titles become"} vacant
              </b>
            ) : (
              "Every title keeps its champion"
            )}
            {ending.length > 0 && (
              <>
                {" "}and{" "}
                <b>
                  {ending.length} {ending.length === 1 ? "rivalry ends" : "rivalries end"}
                </b>
              </>
            )}
            .
          </>
        }
        retainedCount={retained.length}
        draftedCount={drafted.length}
        backLabel={hasBalances ? "Back to balances" : "Back to draft"}
        nextLabel={`Start Season ${to}`}
        dockLabel={`Start Season ${to}`}
        disabled={!canConfirm}
        onBack={onBack}
        onNext={() => {
          clearError();
          setConfirmOpen(true);
        }}
      />

      {confirmOpen && (
        <SeasonConfirmDialog
          review={data}
          finalCount={finalCount}
          isConfirming={isConfirming}
          errorMessage={confirmError}
          onConfirm={() => void handleConfirm()}
          onClose={() => {
            if (!isConfirming) setConfirmOpen(false);
          }}
        />
      )}
    </section>
  );
}
