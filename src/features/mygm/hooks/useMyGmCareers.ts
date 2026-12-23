import { useEffect, useState } from "react";

import { mygmService } from "../services/mygmService";

import type { MyGmCareerSummary } from "../types/mygm.types";

export function useMyGmCareers(ownerId: string | undefined) {
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [careers, setCareers] = useState<MyGmCareerSummary[]>([]);

  const [loadedOwnerId, setLoadedOwnerId] = useState(ownerId);

  function showLoading() {
    setCareers([]);
    setErrorMessage("");
    setIsLoading(true);
  }

  // Never show the careers of the previous account while the new one loads.
  if (loadedOwnerId !== ownerId) {
    setLoadedOwnerId(ownerId);
    showLoading();
  }

  useEffect(() => {
    if (!ownerId) {
      return;
    }

    const controller = new AbortController();
    let active = true;

    async function loadCareers() {
      try {
        const result = await mygmService.getCareers(
          ownerId!,
          controller.signal,
        );

        if (!active) return;

        setCareers(result);
      } catch {
        if (!active) return;

        setErrorMessage("Unable to load your careers. Please try again.");
      } finally {
        if (active) setIsLoading(false);
      }
    }

    void loadCareers();

    return () => {
      active = false;
      controller.abort();
    };
  }, [ownerId, attempt]);

  function retry() {
    showLoading();
    setAttempt((value) => value + 1);
  }

  return { careers, isLoading: Boolean(ownerId) && isLoading, errorMessage, retry };
}
