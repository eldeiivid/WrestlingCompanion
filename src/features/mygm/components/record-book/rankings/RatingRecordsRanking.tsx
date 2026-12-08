import { useRatingRecords } from "../../../hooks/record-book/useRecordBookRankings";
import { useMyGmCareerPath } from "../../../hooks/useMyGmCareerPath";
import {
  matchEntries,
  recordPresentation,
  showEntries,
} from "../../../rules/recordBook";
import type {
  MatchRatingRecordItem,
  RatingRecordKind,
  ShowRatingRecordItem,
} from "../../../types/record-book/recordBookPage.types";
import RecordRanking from "./RecordRanking";

interface RatingRecordsRankingProps {
  careerId: string;
  record: RatingRecordKind;
  brandLogoUrl: string | null;
}

// Best shows (with their main event when the RPC sends it) and best matches, linked to the show
export default function RatingRecordsRanking({
  careerId,
  record,
  brandLogoUrl,
}: RatingRecordsRankingProps) {
  const careerPath = useMyGmCareerPath();
  const { data, page, isLoading, errorMessage, goToPage, retry } =
    useRatingRecords(careerId, record);
  const showPath = (eventId: string) => `${careerPath}/history/${eventId}`;
  const items = data?.items ?? [];
  const entries =
    record === "best_shows"
      ? showEntries(
          items.filter(
            (item): item is ShowRatingRecordItem => item.kind === "show",
          ),
          showPath,
        )
      : matchEntries(
          items.filter(
            (item): item is MatchRatingRecordItem => item.kind === "match",
          ),
          showPath,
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
