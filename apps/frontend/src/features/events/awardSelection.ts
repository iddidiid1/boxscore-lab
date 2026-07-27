import type { PlayerPosition } from "../teams/types";
import type { AwardCandidateStats } from "./types";

// Mirror of backend PLAYER_POSITION_ORDER (shared/constants/player-positions.ts) — used as the stable
// primary key for deterministic slot reconstruction. Keep in sync with the backend constant.
export const PLAYER_POSITION_ORDER: PlayerPosition[] = ["PG", "SG", "G", "SF", "PF", "F", "C"];
export const BACKCOURT_POSITIONS: PlayerPosition[] = ["PG", "SG", "G"];

export function isBackcourt(position: PlayerPosition): boolean {
  return BACKCOURT_POSITIONS.includes(position);
}

export type SlotKind = "backcourt" | "frontcourt" | "flex";

// Allowed positions a slot's selector may list (Frontend PRD §4.3). Flex / MVP list everyone (undefined = no filter).
export function slotPositions(kind: SlotKind): PlayerPosition[] | undefined {
  if (kind === "backcourt") return BACKCOURT_POSITIONS;
  if (kind === "frontcourt") return PLAYER_POSITION_ORDER.filter((position) => !isBackcourt(position));
  return undefined;
}

// ---- Recommendation Score V1 (Frontend PRD §4.1) — hidden, drives selector ordering only ----

// Stepped identity bonus: highest met threshold wins (not cumulative).
function stepBonus(value: number, table: Array<[number, number]>): number {
  let bonus = 0;
  for (const [threshold, amount] of table) if (value >= threshold) bonus = amount;
  return bonus;
}

const SCORING_BONUS: Array<[number, number]> = [[12, 1], [16, 2], [20, 4], [24, 6]];
const REBOUNDING_BONUS: Array<[number, number]> = [[5, 0.5], [7, 1], [9, 1.5]];
const PLAYMAKING_BONUS: Array<[number, number]> = [[5, 0.5], [7, 1], [9, 1.5]];

export function personalPerformanceScore(stats: AwardCandidateStats): number {
  const base = stats.points + 1.25 * stats.rebounds + 1.25 * stats.assists;
  return base + stepBonus(stats.points, SCORING_BONUS) + stepBonus(stats.rebounds, REBOUNDING_BONUS) + stepBonus(stats.assists, PLAYMAKING_BONUS);
}

export function recommendationScore(stats: AwardCandidateStats, coefficient: number): number {
  return personalPerformanceScore(stats) * coefficient;
}

// ---- Deterministic slot reconstruction (Frontend PRD §4.4) ----

export type SlotMember = { playerId: number; position: PlayerPosition };
export type AwardSlot = { kind: SlotKind; playerId: number | null };

// Rebuild the 2 backcourt + 2 frontcourt + 1 flex layout from a flat member set.
// Sort key is a stable quantity (position order → playerId); layout does not depend on stats / coefficient,
// so it never drifts while the member set is unchanged. Overflow (at most one, guaranteed by backend §6.2) goes to flex.
export function reconstructTeamSlots(members: SlotMember[]): AwardSlot[] {
  const rank = (position: PlayerPosition) => {
    const index = PLAYER_POSITION_ORDER.indexOf(position);
    return index < 0 ? PLAYER_POSITION_ORDER.length : index;
  };
  const byKey = (a: SlotMember, b: SlotMember) => rank(a.position) - rank(b.position) || a.playerId - b.playerId;
  const back = members.filter((member) => isBackcourt(member.position)).sort(byKey);
  const front = members.filter((member) => !isBackcourt(member.position)).sort(byKey);
  const overflow = back[2]?.playerId ?? front[2]?.playerId ?? null;
  return [
    { kind: "backcourt", playerId: back[0]?.playerId ?? null },
    { kind: "backcourt", playerId: back[1]?.playerId ?? null },
    { kind: "frontcourt", playerId: front[0]?.playerId ?? null },
    { kind: "frontcourt", playerId: front[1]?.playerId ?? null },
    { kind: "flex", playerId: overflow }
  ];
}
