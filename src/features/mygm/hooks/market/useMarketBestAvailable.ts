import { useEffect, useState } from "react";

import { getMarket } from "../../services/market/marketService";
import type { MarketWrestler } from "../../types/market/market.types";

// The free agents with the highest ring level (market sorted by ring level, first page).
// Returns null while loading and an empty list when it fails: the board is optional.
export function useMarketBestAvailable(
  careerId: string,
  size: number,
  reloadKey: number,
) {
  const requestKey = `${careerId}:${size}:${reloadKey}`;
  const [state, setState] = useState<{ key: string; items: MarketWrestler[] }>({
    key: "",
    items: [],
  });

  useEffect(() => {
    const controller = new AbortController();

    getMarket(
      {
        careerId,
        gender: "all",
        primaryClass: "all",
        role: "all",
        category: "all",
        search: "",
        sort: "in_ring_skill_desc",
        page: 1,
        pageSize: size,
      },
      controller.signal,
    )
      .then((page) => setState({ key: requestKey, items: page.items }))
      .catch(() => {
        if (!controller.signal.aborted)
          setState({ key: requestKey, items: [] });
      });

    return () => controller.abort();
  }, [careerId, size, requestKey]);

  return state.key === requestKey ? state.items : null;
}
