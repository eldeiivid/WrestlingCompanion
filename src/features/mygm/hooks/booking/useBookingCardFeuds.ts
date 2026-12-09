import { useEffect, useState } from "react";
import { getMatchOptions } from "../../services/booking/bookingService";
import type { BookingMatchFeudOption } from "../../types/booking/booking.types";

interface CardFeudsState {
  key: string;
  feuds: BookingMatchFeudOption[];
}

// Active rivalries while the card is still a draft. They come with the match
// options (the results feuds RPC needs a confirmed show). Only used to speed up
// picks, so a failed load just leaves the list empty.
export function useBookingCardFeuds(careerId: string, eventId: string) {
  const key = `${careerId}:${eventId}`;
  const [state, setState] = useState<CardFeudsState>({ key: "", feuds: [] });

  useEffect(() => {
    const controller = new AbortController();

    getMatchOptions(careerId, eventId, controller.signal)
      .then((options) => {
        if (!controller.signal.aborted) {
          setState({ key, feuds: Array.isArray(options.feuds) ? options.feuds : [] });
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) setState({ key, feuds: [] });
      });

    return () => controller.abort();
  }, [careerId, eventId, key]);

  return state.key === key ? state.feuds : [];
}
