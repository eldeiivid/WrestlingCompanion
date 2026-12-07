import { supabase } from "../../../../lib/supabase";
import type { MyGmResource, ResourceOverview, ResourceHistory, ResourceAdjustment } from "../../types/resources/resources.types";
import { isResourceOverview, isResourceHistory, isResourceAdjustment } from "./resourceValidation";

export async function getResourceOverview(careerId: string, resource: MyGmResource, signal: AbortSignal): Promise<ResourceOverview> {
  const { data, error } = await supabase.rpc("wc_get_mygm_resource_overview", { p_game_id: careerId, p_resource: resource }).abortSignal(signal);
  if (error) throw new Error(error.message);
  const payload: unknown = data;
  if (!isResourceOverview(payload) || payload.career_id !== careerId || payload.resource !== resource) throw new Error("The resource overview response is invalid.");
  return payload;
}
export async function getResourceHistory(careerId: string, resource: MyGmResource, fromTick: number, toTick: number, page: number, signal: AbortSignal): Promise<ResourceHistory> {
  const { data, error } = await supabase.rpc("wc_get_mygm_resource_history", { p_game_id: careerId, p_resource: resource, p_from_tick: fromTick, p_to_tick: toTick, p_page: page, p_page_size: 20 }).abortSignal(signal);
  if (error) throw new Error(error.message);
  const payload: unknown = data;
  if (!isResourceHistory(payload) || payload.career_id !== careerId || payload.resource !== resource || payload.from_tick !== fromTick || payload.to_tick !== toTick || payload.page !== page || payload.page_size !== 20) throw new Error("The movement history response is invalid.");
  return payload;
}
export async function adjustResource(careerId: string, resource: MyGmResource, amount: string, reason: string, requestId: string): Promise<ResourceAdjustment> {
  const { data, error } = await supabase.rpc("wc_adjust_mygm_resource", { p_game_id: careerId, p_resource: resource, p_amount: amount, p_reason: reason, p_request_id: requestId });
  if (error) throw new Error(error.message);
  const payload: unknown = data;
  if (!isResourceAdjustment(payload) || payload.career_id !== careerId || payload.resource !== resource || payload.request_id !== requestId || payload.movement.amount !== amount) throw new Error("The adjustment response could not be verified. Retry this same adjustment or refresh your totals before starting another.");
  return payload;
}
