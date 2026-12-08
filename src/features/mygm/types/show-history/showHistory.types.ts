import type {
  ShowDetailMatchOutcome,
  ShowDetailMatchParticipant,
} from "./showDetail.types";

export type ShowHistoryKind = "weekly" | "ple" | "special";

export type ShowHistoryType = "weekly" | "go_home" | "ple" | "special";

// The match closing the card (highest position). Optional: older versions of
// wc_get_mygm_show_history do not return it (supabase/sql/mygm_show_history_main_event.sql).
export interface ShowHistoryMainEvent {
  segment_id: string;
  outcome: ShowDetailMatchOutcome | null;
  participants: ShowDetailMatchParticipant[];
}

export interface ShowHistoryItem {
  id: string;
  name: string;
  logo_url?: string | null;
  kind: ShowHistoryKind;
  tick: number;
  season: number;
  week: number;
  show_type: ShowHistoryType;
  rating: number | null;
  completed_at: string | null;
  match_count: number;
  promo_count: number;
  main_event?: ShowHistoryMainEvent | null;
}

export interface ShowHistoryPage {
  career_id: string;
  page: number;
  page_size: number;
  total_count: number;
  total_pages: number;
  shows: ShowHistoryItem[];
}
