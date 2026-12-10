import type { ReactNode } from "react";

import { useWrestlerRecords } from "../../../hooks/record-book/useRecordBookRankings";
import { useMyGmCareerPath } from "../../../hooks/useMyGmCareerPath";
import { recordPresentation, wrestlerEntries } from "../../../rules/recordBook";
import type { WrestlerRecordKind } from "../../../types/record-book/recordBookPage.types";
import RecordRanking from "./RecordRanking";

interface WrestlerRecordsRankingProps {
  careerId: string;
  record: WrestlerRecordKind;
  brandLogoUrl: string | null;
  empty?: ReactNode;
}

// Wins, appearances, reigns and WrestleMania main events: one wrestler per entry, linked to the profile
export default function WrestlerRecordsRanking({
  careerId,
  record,
  brandLogoUrl,
  empty,
}: WrestlerRecordsRankingProps) {
  const careerPath = useMyGmCareerPath();
  const { data, page, isLoading, errorMessage, goToPage, retry } =
    useWrestlerRecords(careerId, record);
  const entries = wrestlerEntries(
    data?.items ?? [],
    record,
    (id) => `${careerPath}/roster/${id}`,
  );

  return (
    <RecordRanking
      presentation={recordPresentation[record]}
      isLoading={isLoading}
      errorMessage={errorMessage}
      page={page}
      totalPages={data?.total_pages ?? 0}
      totalCount={data?.total_count ?? 0}
      entries={entries}
      brandLogoUrl={brandLogoUrl}
      empty={empty}
      onRetry={retry}
      onPageChange={goToPage}
    />
  );
}
