// Backend RPC contract only. No UI or frontend service is installed by this task.
export type DecimalInteger = string;
export type DecimalPercentage = string; // Six fractional digits; null if denominator is zero.
export type MyGmResource = 'money' | 'fans';
export type ResourceOrigin = 'manual' | 'show_settlement' | 'season_opening'
  | 'contract_signing' | 'contract_extension' | 'other';

export interface ResourceWeekSummary {
  tick: number;
  season: number;
  week: number;
  opening_total: DecimalInteger;
  increases: DecimalInteger;
  decreases: DecimalInteger; // Positive magnitude, including abs(bigint minimum).
  net_change: DecimalInteger;
  closing_total: DecimalInteger;
}
export interface ResourceChartWeek extends ResourceWeekSummary {
  is_current: boolean;
  status: 'in_progress' | 'completed';
  absolute_change: DecimalInteger | null;
  percentage_change: DecimalPercentage | null;
}
export interface CurrentResourceWeek extends ResourceWeekSummary {
  status: 'in_progress';
  provisional_absolute_change: DecimalInteger;
  provisional_percentage_change: DecimalPercentage | null;
}
export interface CompletedResourceComparison {
  previous_tick: number;
  current_tick: number; // The most recently completed week, never the active week.
  previous_total: DecimalInteger;
  current_total: DecimalInteger;
  absolute_change: DecimalInteger;
  percentage_change: DecimalPercentage | null;
}
export interface ResourceOverview {
  career_id: string;
  resource: MyGmResource;
  current_tick: number;
  start_tick: number;
  enabled: boolean;
  initial_total: DecimalInteger;
  current_total: DecimalInteger;
  from_tick: number;
  to_tick: number;
  weeks: ResourceChartWeek[];
  current_week: CurrentResourceWeek;
  last_completed_week: ResourceWeekSummary | null;
  completed_comparison: CompletedResourceComparison | null;
  manual_adjustment_available: boolean;
  manual_adjustment_blocked_reason: 'resource_disabled' | 'pending_show' | 'season_transition' | null;
}
export interface ResourceMovement {
  id: string;
  tick: number;
  season: number;
  week: number;
  amount: DecimalInteger; // Signed. Never parseInt/Number for calculations.
  description: string | null;
  origin: ResourceOrigin;
  category: string | null; // Original money category; fans have no category column.
  event_id: string | null;
  segment_id: string | null;
  roster_membership_id: string | null;
  request_id: string | null; // New manual adjustment request only, not a contract request.
  // Added by supabase/sql/mygm_resource_history_wrestler.sql: the wrestler of a contract
  // movement (roster_membership_id set), otherwise null. Absent before that script runs.
  wrestler?: ResourceMovementWrestler | null;
}
export interface ResourceMovementWrestler {
  id: string;
  name: string;
  slug: string;
  image_url: string | null;
}
export interface ResourceHistory {
  career_id: string;
  resource: MyGmResource;
  enabled: boolean;
  current_tick: number;
  start_tick: number;
  from_tick: number;
  to_tick: number;
  page: number;
  page_size: number;
  total_count: DecimalInteger;
  has_next: boolean;
  movements: ResourceMovement[];
}
export interface ResourceAdjustment {
  career_id: string;
  resource: MyGmResource;
  request_id: string;
  current_tick: number; // Snapshot at creation, retained unchanged on retry.
  current_total: DecimalInteger; // Snapshot at creation, not the balance at retry time.
  movement: ResourceMovement;
}
export interface ResourceOverviewArgs {
  p_game_id: string;
  p_resource: MyGmResource;
  p_from_tick?: number | null;
  p_to_tick?: number | null;
}
export interface ResourceHistoryArgs extends ResourceOverviewArgs {
  p_page?: number;
  p_page_size?: number;
}
export interface ResourceAdjustmentArgs {
  p_game_id: string;
  p_resource: MyGmResource;
  p_amount: DecimalInteger;
  p_reason: string;
  p_request_id: string;
}
