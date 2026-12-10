import { useEffect, useState } from "react";

import { getChampionshipReigns } from "../../services/championships/championshipDetailService";
import type { ChampionshipReign } from "../../types/championships/championshipDetail.types";

// The API serves at most 20 reigns per page
const PAGE_SIZE = 20;

interface LineageState {
  key: string;
  reigns: ChampionshipReign[];
  errorMessage: string;
}

// Every reign of a title, newest first. The title records and the vacancy gaps need the whole
// lineage, and a title has few reigns, so all pages are loaded at once.
export function useTitleLineage(careerId: string, titleId: string) {
  const [retryCount, setRetryCount] = useState(0);
  const requestKey = `${careerId}:${titleId}:${retryCount}`;
  const [state, setState] = useState<LineageState>({
    key: "",
    reigns: [],
    errorMessage: "",
  });

  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      const reigns: ChampionshipReign[] = [];
      let page = 1;
      let totalPages: number;

      do {
        const data = await getChampionshipReigns(
          { careerId, titleId, page, pageSize: PAGE_SIZE },
          controller.signal,
        );
        reigns.push(...data.items);
        totalPages = data.total_pages;
        page += 1;
      } while (page <= totalPages);

      return reigns.sort((first, second) => second.won_tick - first.won_tick);
    }

    load()
      .then((reigns) => setState({ key: requestKey, reigns, errorMessage: "" }))
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        setState({
          key: requestKey,
          reigns: [],
          errorMessage:
            error instanceof Error
              ? error.message
              : "Unable to load the title history. Please try again.",
        });
      });

    return () => controller.abort();
  }, [careerId, titleId, requestKey]);

  const isCurrent = state.key === requestKey;

  return {
    reigns: isCurrent ? state.reigns : [],
    isLoading: !isCurrent,
    errorMessage: isCurrent ? state.errorMessage : "",
    retry: () => setRetryCount((previous) => previous + 1),
  };
}
