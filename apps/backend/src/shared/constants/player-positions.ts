import { PlayerPosition } from "@prisma/client";

export const PLAYER_POSITION_ORDER: readonly PlayerPosition[] = [
  PlayerPosition.PG,
  PlayerPosition.SG,
  PlayerPosition.G,
  PlayerPosition.SF,
  PlayerPosition.PF,
  PlayerPosition.F,
  PlayerPosition.C
];

export const PLAYER_POSITION_RANK = new Map(
  PLAYER_POSITION_ORDER.map((position, index) => [position, index])
);

// All-event team slot partition (see EventAwardSelectionBackendPRD §3.1): disjoint, exhaustive over the 7 positions.
export const BACKCOURT_POSITIONS: ReadonlySet<PlayerPosition> = new Set([
  PlayerPosition.PG,
  PlayerPosition.SG,
  PlayerPosition.G
]);

export function isBackcourt(position: PlayerPosition): boolean {
  return BACKCOURT_POSITIONS.has(position);
}
