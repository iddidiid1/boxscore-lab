import { ApiClientError } from "../../teams/api/teams";
import { API_BASE_URL } from "../../../shared/api/base";
import {
  appearanceSlots,
  type ApiErrorResponse, type AppearanceChanges, type AppearanceSlot, type PlayerAppearance,
  type PlayerDetailResponse, type PlayerListParams, type PlayerListResponse
} from "../types";

async function checkedResponse(path: string, options: RequestInit) {
  const response = await fetch(`${API_BASE_URL}${path}`, options);
  if (!response.ok) {
    const error = await response.json().catch(() => null) as ApiErrorResponse | null;
    if (error && typeof error.error === "string" && typeof error.message === "string" &&
        Array.isArray(error.details) && error.details.every(detail => typeof detail?.message === "string")) {
      throw new ApiClientError(error);
    }
    throw new Error("Unexpected server response. Please retry.");
  }
  return response;
}

async function request<T>(path: string, signal?: AbortSignal): Promise<T> {
  return (await checkedResponse(path, { signal })).json();
}

export function fetchPlayers(params: PlayerListParams, signal?: AbortSignal) { const query = new URLSearchParams({ page: String(params.page), pageSize: String(params.pageSize), sortBy: params.sortBy, sortDirection: params.sortDirection }); if (params.eventId) query.set("eventId", String(params.eventId)); if (params.teamId) query.set("teamId", String(params.teamId)); if (params.position) query.set("position", params.position); return request<PlayerListResponse>(`/players?${query}`, signal); }
export function fetchPlayer(slug: string, params: { page: number; pageSize: number; eventId?: number }, signal?: AbortSignal) { const query = new URLSearchParams({ page: String(params.page), pageSize: String(params.pageSize) }); if (params.eventId) query.set("eventId", String(params.eventId)); return request<PlayerDetailResponse>(`/players/${encodeURIComponent(slug)}?${query}`, signal); }

const appearancePath = (slug: string) => `/players/${encodeURIComponent(slug)}/appearance`;

async function requestAppearance(slug: string, options: RequestInit): Promise<PlayerAppearance> {
  const response = await checkedResponse(appearancePath(slug), options);
  const data: PlayerAppearance = await response.json();
  if (!data?.player?.team || typeof data.player.slug !== "string" || typeof data.version !== "string" ||
      typeof data.canEdit !== "boolean" || !Array.isArray(data.readOnlyReasons) ||
      !appearanceSlots.every(slot => data.images?.[slot] === null || Number.isSafeInteger(data.images?.[slot]?.id))) {
    throw new Error("Unexpected appearance response. Please retry.");
  }
  return data;
}

export function fetchAppearance(slug: string, signal: AbortSignal) {
  return requestAppearance(slug, { signal });
}

export async function fetchAppearanceImage(slug: string, slot: AppearanceSlot, id: number, signal: AbortSignal) {
  const response = await checkedResponse(`${appearancePath(slug)}/${slot}?id=${id}`, { signal });
  return response.blob();
}

export function saveAppearance(
  slug: string, baseVersion: string, changes: AppearanceChanges, signal: AbortSignal
): Promise<PlayerAppearance> {
  const body = new FormData();
  body.append("baseVersion", baseVersion);
  for (const slot of appearanceSlots) {
    const change = changes[slot];
    if (change) body.append(slot, change);
  }
  return requestAppearance(slug, { method: "PATCH", body, signal });
}
