import { useEffect, useState } from "react";

import { getChampionships } from "../../services/championships/championshipsService";
import type { ChampionshipListItem } from "../../types/championships/championships.types";

// The API serves at most 24 titles per page
const PAGE_SIZE = 24;

interface ShowcaseState {
  key: string;
  items: ChampionshipListItem[];
  currentTick: number;
  errorMessage: string;
}

// Every title of the career (all pages, no filters) for the Titles trophy room. A brand has a
// handful of titles, so the screen groups them by category instead of paging a list.
export function useChampionshipShowcase(careerId: string) {
  const [retryCount, setRetryCount] = useState(0);
  const requestKey = `${careerId}:${retryCount}`;
  const [state, setState] = useState<ShowcaseState>({
    key: "",
    items: [],
    currentTick: 0,
    errorMessage: "",
  });

  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      const items: ChampionshipListItem[] = [];
      let currentTick: number;
      let page = 1;
      let totalPages: number;

      do {
        const data = await getChampionships(
          {
            careerId,
            gender: "all",
            category: "all",
            status: "all",
            search: "",
            page,
            pageSize: PAGE_SIZE,
          },
          controller.signal,
        );
        items.push(...data.items);
        currentTick = data.current_tick;
        totalPages = data.total_pages;
        page += 1;
      } while (page <= totalPages);

      return { items, currentTick };
    }

    load()
      .then(({ items, currentTick }) =>
        setState({ key: requestKey, items, currentTick, errorMessage: "" }),
      )
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        setState({
          key: requestKey,
          items: [],
          currentTick: 0,
          errorMessage:
            error instanceof Error
              ? error.message
              : "Unable to load championships. Please try again.",
        });
      });

    return () => controller.abort();
  }, [careerId, requestKey]);

  const isCurrent = state.key === requestKey;

  return {
    items: isCurrent ? state.items : [],
    currentTick: state.currentTick,
    isLoading: !isCurrent,
    errorMessage: isCurrent ? state.errorMessage : "",
    retry: () => setRetryCount((previous) => previous + 1),
  };
}
