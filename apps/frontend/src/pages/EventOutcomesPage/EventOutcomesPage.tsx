import { Alert, Anchor, Box, Button, Group, Select, Stack, Table, Text, TextInput, Title } from "@mantine/core";
import { useCallback, useEffect, useMemo, useState } from "react";
import { fetchEvent, updateEventOutcomes } from "../../features/events/api/events";
import type { AwardCandidatePlayer, EventDetail, EventPlayerAward, EventTeamResult, PlayerAwardType } from "../../features/events/types";
import { slotPositions, type SlotKind } from "../../features/events/awardSelection";
import { useIsDirty } from "../../shared/hooks/useIsDirty";
import { useUnsavedChangesWarning } from "../../shared/hooks/useUnsavedChangesWarning";
import { LoadingState } from "../../shared/components/LoadingState";
import { AwardBoard } from "./components/AwardBoard";
import { AwardPlayerSelector } from "./components/AwardPlayerSelector";
import "../../features/events/components/EventForm.css";
import "./EventOutcomesPage.css";

function navigate(path: string) { window.history.pushState({}, "", path); window.dispatchEvent(new PopStateEvent("popstate")); }

type SelectorScope = { awardType: PlayerAwardType; slotKind: SlotKind };

const AWARD_LABEL: Record<PlayerAwardType, string> = {
  EVENT_MVP: "Most Valuable Player",
  ALL_EVENT_FIRST_TEAM: "All-Event First Team",
  ALL_EVENT_SECOND_TEAM: "All-Event Second Team"
};
const KIND_LABEL: Record<SlotKind, string> = {
  backcourt: "Backcourt · PG/SG/G",
  frontcourt: "Frontcourt · SF/PF/F/C",
  flex: "Flex · Any position"
};

function scopeTitle(scope: SelectorScope) {
  if (scope.awardType === "EVENT_MVP") return "Most Valuable Player · Any position";
  return `${AWARD_LABEL[scope.awardType]} — ${KIND_LABEL[scope.slotKind]}`;
}

export function EventOutcomesPage({ eventId }: { eventId: string }) {
  const [event, setEvent] = useState<EventDetail | null>(null); const [results, setResults] = useState<Array<Partial<EventTeamResult> & { teamId: number; teamName: string }>>([]);
  const [awards, setAwards] = useState<EventPlayerAward[]>([]); const [scope, setScope] = useState<SelectorScope | null>(null);
  const [loading, setLoading] = useState(true); const [saving, setSaving] = useState(false); const [error, setError] = useState("");
  useEffect(() => { const controller = new AbortController(); fetchEvent(eventId, controller.signal).then((data) => { setEvent(data); setResults(data.participants.map((participant) => ({ teamId: participant.teamId, teamName: participant.teamName, ...data.teamResults.find((result) => result.teamId === participant.teamId) }))); setAwards(data.playerAwards); }).catch((reason) => { if (!(reason instanceof DOMException && reason.name === "AbortError")) setError(reason instanceof Error ? reason.message : "Unable to load outcomes."); }).finally(() => setLoading(false)); return () => controller.abort(); }, [eventId]);
  const readOnly = Boolean(event?.archivedAt) || event?.status === "COMPLETED";
  const dirty = useIsDirty(JSON.stringify({ results, awards }), !loading && !readOnly);
  useUnsavedChangesWarning(dirty);

  const candidateById = useMemo(() => new Map((event?.awardCandidatePlayers ?? []).map((candidate) => [candidate.playerId, candidate])), [event]);
  const tagById = useMemo(() => new Map((event?.resultTags ?? []).map((tag) => [tag.id!, tag])), [event]);
  const teamTagId = useMemo(() => new Map(results.map((result) => [result.teamId, result.resultTagId])), [results]);
  const coefficientFor = useCallback((teamId: number) => { const id = teamTagId.get(teamId); const tag = id ? tagById.get(id) : undefined; return tag?.awardCoefficient ?? 1; }, [teamTagId, tagById]);
  const resultLabelFor = useCallback((teamId: number) => { const id = teamTagId.get(teamId); const tag = id ? tagById.get(id) : undefined; return tag?.label ?? null; }, [teamTagId, tagById]);
  const teamOptions = useMemo(() => [{ value: "all", label: "All teams" }, ...(event?.participants ?? []).map((participant) => ({ value: String(participant.teamId), label: participant.teamName }))], [event]);
  // First/Second selectors exclude anyone already on either team (AWARD_TEAM_CONFLICT); MVP is independent.
  const excludeIds = useMemo(() => {
    if (!scope || scope.awardType === "EVENT_MVP") return new Set<number>();
    return new Set(awards.filter((award) => award.awardType !== "EVENT_MVP").map((award) => award.playerId));
  }, [scope, awards]);

  function addAward(candidate: AwardCandidatePlayer, awardType: PlayerAwardType) {
    setAwards((current) => {
      // MVP is a single slot: adding replaces any existing MVP. First/Second append (guarded against duplicates).
      const base = awardType === "EVENT_MVP" ? current.filter((entry) => entry.awardType !== "EVENT_MVP") : current;
      if (base.some((entry) => entry.awardType === awardType && entry.playerId === candidate.playerId)) return base;
      return [...base, { id: -Date.now(), awardType, playerId: candidate.playerId, playerSlug: candidate.playerSlug, playerName: candidate.playerName, playerPosition: candidate.position, playerIsActive: true, teamId: candidate.teamId, teamSlug: candidate.teamSlug, teamName: candidate.teamName, notes: null }];
    });
    setScope(null);
  }
  function removeAward(awardType: PlayerAwardType, playerId: number) {
    setAwards((current) => current.filter((award) => !(award.awardType === awardType && award.playerId === playerId)));
  }

  async function save() { if (!event) return; setSaving(true); setError(""); try { const updated = await updateEventOutcomes(event.slug, { teamResults: results.filter((result) => result.resultTagId).map((result) => ({ teamId: result.teamId, resultTagId: result.resultTagId!, notes: result.notes ?? null })), playerAwards: awards.map((entry) => ({ awardType: entry.awardType, playerId: entry.playerId, teamId: entry.teamId, notes: entry.notes })) }); navigate(`/events/${updated.slug}`); } catch (reason) { setError(reason instanceof Error ? reason.message : "Unable to save outcomes."); setSaving(false); } }
  if (loading) return <LoadingState label="Loading event outcomes…" />; if (!event) return <Alert color="red">{error || "Event not found."}</Alert>;
  return <Stack className="event-outcomes-page" component="form" gap="lg" onSubmit={(submitEvent) => { submitEvent.preventDefault(); if (!readOnly && !saving) void save(); }}><Group align="flex-start" className="event-outcomes-header" justify="space-between"><Box><Title className="page-title" order={1}>Results & Awards</Title><Text className="page-summary" maw={640} mt="xs">Manage final team results and player awards for {event.name}.</Text></Box><Group className="event-outcomes-actions" gap="sm">{!readOnly ? <Button className="event-outcomes-save-button app-action-button app-action-button--primary" loading={saving} type="submit">Save Outcomes</Button> : null}<Button className="event-outcomes-cancel-button app-action-button app-action-button--cancel" component="a" href={`/events/${event.slug}`} variant="outline">Cancel</Button></Group></Group>
    {readOnly ? <Alert color="yellow" title="Read-only outcomes">{event.archivedAt ? "Archived events cannot be modified." : "Reopen this event from Edit Event to correct outcomes."}</Alert> : null}{error ? <Alert color="red">{error}</Alert> : null}
    <Box className="event-form-panel app-surface app-surface--editor"><Group justify="space-between"><Title order={2}>Team Results</Title><Anchor className="app-inline-link" href={`/events/${event.slug}/edit`}>Edit Result Tags</Anchor></Group>{event.participants.length === 0 ? <Alert mt="md">Add participating teams before recording results.</Alert> : event.resultTags.length === 0 ? <Alert mt="md">Create at least one ResultTag before recording results.</Alert> : <Box className="event-outcomes-table-wrap app-table-wrap" mt="md"><Table className="event-outcomes-table app-data-table"><Table.Thead><Table.Tr><Table.Th>Team</Table.Th><Table.Th>Result</Table.Th><Table.Th>Notes</Table.Th></Table.Tr></Table.Thead><Table.Tbody>{results.map((result,index) => <Table.Tr key={result.teamId}><Table.Td className="event-outcomes-team-name">{result.teamName}</Table.Td><Table.Td><Select disabled={readOnly} clearable data={event.resultTags.map((tag) => ({ value:String(tag.id), label:`${tag.label} (${tag.rankingPoints})` }))} value={result.resultTagId ? String(result.resultTagId) : null} onChange={(value) => setResults(results.map((item,i) => i === index ? {...item,resultTagId:value ? Number(value) : undefined}:item))}/></Table.Td><Table.Td><TextInput disabled={readOnly} value={result.notes ?? ""} onChange={(e) => setResults(results.map((item,i) => i === index ? {...item,notes:e.currentTarget.value}:item))}/></Table.Td></Table.Tr>)}</Table.Tbody></Table></Box>}</Box>
    <Box className="event-form-panel app-surface app-surface--editor"><Title order={2}>Player Awards</Title>{event.awardCandidatePlayers.length === 0 && awards.length === 0 ? <Alert mt="md">No active award candidates.</Alert> : <Box className="event-outcomes-awards" mt="md"><AwardBoard activeScope={scope} awards={awards} candidateById={candidateById} onOpenSlot={setScope} onRemove={removeAward} readOnly={readOnly} />{scope && !readOnly ? <AwardPlayerSelector candidates={event.awardCandidatePlayers} coefficientFor={coefficientFor} excludeIds={excludeIds} onClose={() => setScope(null)} onSelect={(candidate) => addAward(candidate, scope.awardType)} positions={slotPositions(scope.slotKind)} resultLabelFor={resultLabelFor} teamOptions={teamOptions} title={scopeTitle(scope)} /> : null}</Box>}</Box>
  </Stack>;
}
