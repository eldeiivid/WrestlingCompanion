import { useReignRecords } from "../../../hooks/record-book/useRecordBookRankings";
import { useMyGmCareerPath } from "../../../hooks/useMyGmCareerPath";
import { myGmTitlePath } from "../../../routes/mygmPaths";
import { recordPresentation, reignEntries } from "../../../rules/recordBook";
import type { ReignRecordKind } from "../../../types/record-book/recordBookPage.types";
import RecordRanking from "./RecordRanking";

interface ReignRecordsRankingProps {
  careerId: string;
  record: ReignRecordKind;
  brandLogoUrl: string | null;
}

// Longest reigns and most defenses: the champion with the belt, linked to the title
export default function ReignRecordsRanking({
  careerId,
  record,
  brandLogoUrl,
}: ReignRecordsRankingProps) {
  const careerPath = useMyGmCareerPath();
  const { data, page, isLoading, errorMessage, goToPage, retry } =
    useReignRecords(careerId, record);
  const entries = reignEntries(
    data?.items ?? [],
    record,
    (slug) => myGmTitlePath(careerPath, slug),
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
      onRetry={retry}
      onPageChange={goToPage}
    />
  );
}
