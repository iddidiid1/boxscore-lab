import { Alert, Anchor, Box, Button, Group, Select, Stack, Text } from "@mantine/core";
import { ArrowUpRight } from "lucide-react";
import { useEffect, useState } from "react";
import {
  fetchPlayer, playerLink, readPlayerQuery, usePlayerAppearance, type PlayerDetailResponse
} from "../../features/players";
import { ApiClientError } from "../../features/teams/api/teams";
import { DataPagination } from "../../shared/components/data-display";
import { LoadingState } from "../../shared/components/LoadingState";
import { PlayerAwards, PlayerMatchHistory, PlayerPerformanceBars, PlayerProfileHeader, PlayerStatSummary } from "./components";
import { PlayerPortrait } from "./components/PlayerPortrait";
import "./PlayerDetailPage.css";

const pageSize = 10;
const pct = (value: number | null) => value === null ? "—" : `${value.toFixed(1)}%`;

export function PlayerDetailPage({ slug }: { slug: string }) {
  const [query, setQuery] = useState(() => readPlayerQuery(location.search));
  const [data, setData] = useState<PlayerDetailResponse>();
  const [error, setError] = useState<string>();
  const [notFound, setNotFound] = useState(false);
  const [loading, setLoading] = useState(true);
  const appearance = usePlayerAppearance(slug, !notFound);

  useEffect(() => {
    const pop = () => setQuery(readPlayerQuery(location.search));
    window.addEventListener("popstate", pop);
    return () => window.removeEventListener("popstate", pop);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    setLoading(true);
    setError(undefined);
    fetchPlayer(slug, { ...query, pageSize }, signal).then(response => {
      if (signal.aborted) return;
      setData(response);
      setNotFound(false);
      const page = response.matches.pagination.page;
      if (page !== query.page) {
        history.replaceState({}, "", playerLink(slug, query.eventId, page));
      }
    }).catch(reason => {
      if (signal.aborted) return;
      if (reason instanceof ApiClientError && reason.response.error === "PLAYER_NOT_FOUND") {
        setNotFound(true);
      } else {
        setError(reason instanceof Error ? reason.message : "Unable to load player.");
      }
    }).finally(() => {
      if (!signal.aborted) setLoading(false);
    });
    return () => controller.abort();
  }, [slug, query]);

  function update(next: typeof query) {
    history.pushState({}, "", playerLink(slug, next.eventId, next.page));
    setQuery(next);
  }
  const retry = (
    <Button className="app-action-button app-action-button--context" mt="sm"
      onClick={() => setQuery(readPlayerQuery(location.search))} variant="outline">Retry</Button>
  );
  if (!data && loading) return <LoadingState label="Loading player profile…" />;
  if (notFound) return <Alert title="Player not found">No player exists for this address.</Alert>;
  if (!data) return <Alert title="Unable to load player"><Text>{error}</Text>{retry}</Alert>;

  const { player, stats, matches, scope } = data;
  const { page, totalItems } = matches.pagination;
  return (
    <Stack className="player-detail-page" gap="md" aria-busy={loading}>
      <Group justify="space-between" gap="sm">
        <Anchor className="player-detail-back-link app-detail-back-link" href="/players">← Back to Players</Anchor>
        <Button component="a" href={playerLink(slug, scope.eventId, page, true)}
          className="app-action-button app-action-button--primary" rightSection={<ArrowUpRight size={17} aria-hidden />}>
          Player Blueprint
        </Button>
      </Group>
      {error && <Alert title="Refresh failed"><Text>{error}</Text>{retry}</Alert>}
      <Box className="player-detail-hero">
        <PlayerPortrait slug={slug} name={player.name} id={appearance.data?.images.portrait?.id} reload={appearance.reload} />
        <Box className="player-profile-card app-surface app-surface--data">
          <PlayerProfileHeader name={player.name} number={player.number} position={player.position}
            team={player.team.name} teamColor={player.team.primaryColor ?? "var(--color-team-trace-neutral)"}
            isActive={player.isActive} teamArchived={player.team.archivedAt !== null} />
          <PlayerAwards awards={data.awards} />
        </Box>
        <PlayerPerformanceBars dimensions={data.performanceBars} />
      </Box>
      <Box className="player-detail-event-filter app-filter-bar">
        <Select allowDeselect={false} aria-label="Event filter" label="Event"
          classNames={{ input: "player-detail-filter-input app-control-input", label: "player-detail-filter-label app-control-label" }}
          data={[{ label: "Overall", value: "overall" }, ...data.eventOptions.map(event => ({ label: event.name, value: String(event.id) }))]}
          value={query.eventId ? String(query.eventId) : "overall"}
          onChange={value => update({ eventId: value === "overall" ? undefined : Number(value), page: 1 })} />
      </Box>
      {!scope.available && <Alert title="Statistics unavailable">Statistics are unavailable for this event.</Alert>}
      <PlayerStatSummary stats={[
        { label: "PTS", value: stats.points.toFixed(1) }, { label: "REB", value: stats.rebounds.toFixed(1) },
        { label: "AST", value: stats.assists.toFixed(1) }, { label: "FG%", value: pct(stats.fieldGoalPercentage) },
        { label: "3PT%", value: pct(stats.threePointPercentage) }, { label: "RATING", value: stats.rating.toFixed(1) }
      ]} />
      <PlayerMatchHistory matches={matches.items} pagination={
        <DataPagination activePage={page} pageSize={pageSize} totalItems={totalItems} onPageChange={next => update({ ...query, page: next })} />
      } />
    </Stack>
  );
}
