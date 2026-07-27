import { ActionIcon, Box, Group, Text } from "@mantine/core";
import { Plus, X } from "lucide-react";
import type { AwardCandidatePlayer, EventPlayerAward, PlayerAwardType } from "../../../features/events/types";
import { reconstructTeamSlots, type SlotKind } from "../../../features/events/awardSelection";

type SelectorScope = { awardType: PlayerAwardType; slotKind: SlotKind };

type Props = {
  awards: EventPlayerAward[];
  candidateById: Map<number, AwardCandidatePlayer>;
  readOnly: boolean;
  activeScope: SelectorScope | null;
  onOpenSlot: (scope: SelectorScope) => void;
  onRemove: (awardType: PlayerAwardType, playerId: number) => void;
};

const KIND_META: Record<SlotKind, { label: string; positions: string }> = {
  backcourt: { label: "Backcourt", positions: "PG / SG / G" },
  frontcourt: { label: "Frontcourt", positions: "SF / PF / F / C" },
  flex: { label: "Flex", positions: "Any position" }
};

function statLine(candidate: AwardCandidatePlayer | undefined) {
  if (!candidate) return "—";
  const { points, rebounds, assists } = candidate.stats;
  return `${points.toFixed(1)} PTS · ${rebounds.toFixed(1)} REB · ${assists.toFixed(1)} AST`;
}

function FilledSlot({ award, candidate, readOnly, onRemove }: {
  award: EventPlayerAward;
  candidate: AwardCandidatePlayer | undefined;
  readOnly: boolean;
  onRemove: () => void;
}) {
  return (
    <Box className="award-slot award-slot--filled">
      <Box className="award-slot-body">
        <Text className="award-slot-name">{award.playerName}{award.playerIsActive ? "" : " (Inactive)"}</Text>
        <Text className="award-slot-meta">{award.playerPosition} · {award.teamName}</Text>
        <Text className="award-slot-stats">{statLine(candidate)}</Text>
      </Box>
      {!readOnly ? (
        <ActionIcon
          aria-label={`Remove ${award.playerName}`}
          className="award-slot-remove app-action-button app-action-button--small-danger"
          onClick={onRemove}
          size="sm"
          variant="outline"
        >
          <X size={12} />
        </ActionIcon>
      ) : null}
    </Box>
  );
}

function EmptySlot({ kind, active, readOnly, onOpen }: {
  kind: SlotKind;
  active: boolean;
  readOnly: boolean;
  onOpen: () => void;
}) {
  const meta = KIND_META[kind];
  return (
    <button
      className="award-slot award-slot--empty"
      data-active={active || undefined}
      disabled={readOnly}
      onClick={onOpen}
      type="button"
    >
      <Box className="award-slot-body">
        <Text className="award-slot-name">{meta.label}</Text>
        <Text className="award-slot-meta">{meta.positions}</Text>
      </Box>
      {!readOnly ? <span className="award-slot-cta"><Plus size={12} /> Select player</span> : null}
    </button>
  );
}

function TeamGroup({ title, awardType, slotKinds, awards, candidateById, readOnly, activeScope, onOpenSlot, onRemove }: {
  title: string;
  awardType: PlayerAwardType;
  slotKinds: SlotKind[];
  awards: EventPlayerAward[];
  candidateById: Map<number, AwardCandidatePlayer>;
  readOnly: boolean;
  activeScope: SelectorScope | null;
  onOpenSlot: (scope: SelectorScope) => void;
  onRemove: (awardType: PlayerAwardType, playerId: number) => void;
}) {
  const members = awards.filter((award) => award.awardType === awardType);
  const awardById = new Map(members.map((award) => [award.playerId, award]));

  // MVP is a single flat slot; First / Second reconstruct their 2+2+1 layout deterministically.
  const slots = slotKinds.length === 1
    ? [{ kind: slotKinds[0], playerId: members[0]?.playerId ?? null }]
    : reconstructTeamSlots(members.map((award) => ({ playerId: award.playerId, position: award.playerPosition })));

  return (
    <Box className="award-group">
      <Group className="award-group-header" justify="space-between">
        <Text className="award-group-title">{title}</Text>
        <Text className="award-group-count">{members.length}/{slots.length}</Text>
      </Group>
      <Box className="award-slot-grid">
        {slots.map((slot, index) => {
          const award = slot.playerId !== null ? awardById.get(slot.playerId) : undefined;
          if (award) {
            return (
              <FilledSlot
                candidate={candidateById.get(award.playerId)}
                award={award}
                key={`${awardType}-${award.playerId}`}
                onRemove={() => onRemove(awardType, award.playerId)}
                readOnly={readOnly}
              />
            );
          }
          return (
            <EmptySlot
              active={activeScope?.awardType === awardType && activeScope.slotKind === slot.kind}
              key={`${awardType}-empty-${index}`}
              kind={slot.kind}
              onOpen={() => onOpenSlot({ awardType, slotKind: slot.kind })}
              readOnly={readOnly}
            />
          );
        })}
      </Box>
    </Box>
  );
}

export function AwardBoard({ awards, candidateById, readOnly, activeScope, onOpenSlot, onRemove }: Props) {
  return (
    <Box className="award-board">
      <TeamGroup awardType="EVENT_MVP" slotKinds={["flex"]} title="Most Valuable Player"
        activeScope={activeScope} awards={awards} candidateById={candidateById} onOpenSlot={onOpenSlot} onRemove={onRemove} readOnly={readOnly} />
      <TeamGroup awardType="ALL_EVENT_FIRST_TEAM" slotKinds={["backcourt", "backcourt", "frontcourt", "frontcourt", "flex"]} title="All-Event First Team"
        activeScope={activeScope} awards={awards} candidateById={candidateById} onOpenSlot={onOpenSlot} onRemove={onRemove} readOnly={readOnly} />
      <TeamGroup awardType="ALL_EVENT_SECOND_TEAM" slotKinds={["backcourt", "backcourt", "frontcourt", "frontcourt", "flex"]} title="All-Event Second Team"
        activeScope={activeScope} awards={awards} candidateById={candidateById} onOpenSlot={onOpenSlot} onRemove={onRemove} readOnly={readOnly} />
    </Box>
  );
}
