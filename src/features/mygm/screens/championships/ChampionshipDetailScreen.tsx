import { useId, useState } from "react";
import { Link, useOutletContext } from "react-router-dom";
import { ChevronLeft } from "lucide-react";

import TitleDefensesDialog from "../../components/championships/detail/TitleDefensesDialog";
import {
  TitleExhibit,
  TitleLineage,
  TitleRecords,
} from "../../components/championships/detail/TitleDetailSections";
import type { DefensesReign } from "../../components/championships/detail/TitleDetailSections";
import { useChampionshipDetail } from "../../hooks/championships/useChampionshipDetail";
import { useTitleLineage } from "../../hooks/championships/useTitleLineage";
import type { ChampionshipDetailData } from "../../types/championships/championshipDetail.types";
import type { MyGmOutletContext } from "../../types/mygm.types";

import "./ChampionshipDetailScreen.scss";

function Retry({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="championship-detail-screen__state">
      <p role="alert">{message}</p>
      <button
        className="championship-detail-screen__retry"
        type="button"
        onClick={onRetry}
      >
        Try again
      </button>
    </div>
  );
}

function TitleDetailContent({
  headingId,
  data,
}: {
  headingId: string;
  data: ChampionshipDetailData;
}) {
  const { championship } = data;
  const isBriefcase = championship.category === "mitb";
  const lineage = useTitleLineage(data.career_id, championship.id);
  const [defensesReign, setDefensesReign] = useState<DefensesReign | null>(
    null,
  );

  // A vacant title shows who held it last
  const lastReign = data.current_reign
    ? null
    : (lineage.reigns.find((reign) => !reign.is_current) ?? null);

  function openDefenses(reign: DefensesReign) {
    if (!isBriefcase && reign.defenses > 0) setDefensesReign(reign);
  }

  return (
    <>
      <div className="championship-detail-screen__exhibit">
        <TitleExhibit
          headingId={headingId}
          data={data}
          lastReign={lastReign}
          onViewDefenses={openDefenses}
        />
      </div>

      {lineage.isLoading ? (
        <div
          className="championship-detail-screen__loading"
          aria-busy="true"
          aria-label="Loading the title history"
        >
          <span className="championship-detail-screen__skeleton is-records" />
          <span className="championship-detail-screen__skeleton is-reign" />
          <span className="championship-detail-screen__skeleton is-reign" />
        </div>
      ) : lineage.errorMessage ? (
        <Retry message={lineage.errorMessage} onRetry={lineage.retry} />
      ) : lineage.reigns.length === 0 ? (
        <p className="championship-detail-screen__state">
          {isBriefcase
            ? "Nobody has held this briefcase yet. Its first holder will start the history."
            : "This title has no champions yet. Book a title match to crown the first one."}
        </p>
      ) : (
        <>
          <TitleRecords reigns={lineage.reigns} isBriefcase={isBriefcase} />
          <TitleLineage
            reigns={lineage.reigns}
            isBriefcase={isBriefcase}
            onViewDefenses={openDefenses}
          />
        </>
      )}

      {defensesReign && (
        <TitleDefensesDialog
          key={defensesReign.id}
          careerId={data.career_id}
          titleId={championship.id}
          titleName={championship.name}
          beltImage={championship.image_url}
          reign={defensesReign}
          onClose={() => setDefensesReign(null)}
        />
      )}
    </>
  );
}

// Title detail (c-title-detail.html): the belt on display, its records and its lineage
export default function ChampionshipDetailScreen() {
  const { career, careerPath, titleId } = useOutletContext<MyGmOutletContext>();
  const headingId = useId();
  const { data, isLoading, errorMessage, retry } = useChampionshipDetail(
    career.id,
    titleId ?? undefined,
  );

  return (
    <section
      className="championship-detail-screen"
      aria-labelledby={headingId}
      aria-busy={isLoading}
    >
      <Link
        className="championship-detail-screen__back"
        to={`${careerPath}/titles`}
      >
        <ChevronLeft size={18} aria-hidden="true" />
        Titles
      </Link>

      {isLoading ? (
        <>
          <h1 id={headingId} className="championship-detail-screen__sr">
            Loading title
          </h1>
          <span className="championship-detail-screen__skeleton is-exhibit" />
        </>
      ) : errorMessage || !data ? (
        <>
          <h1 id={headingId} className="championship-detail-screen__title">
            The title could not be loaded
          </h1>
          <Retry
            message={errorMessage || "This title was not found in your career."}
            onRetry={retry}
          />
        </>
      ) : (
        <TitleDetailContent
          key={data.championship.id}
          headingId={headingId}
          data={data}
        />
      )}
    </section>
  );
}
