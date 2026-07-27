import { Box, Button, Group, Select, Table, Text, TextInput, Title } from "@mantine/core";
import { Star, X } from "lucide-react";
import { useMemo, useState } from "react";
import type { AwardCandidatePlayer } from "../../../features/events/types";
import type { PlayerPosition } from "../../../features/teams/types";
import { recommendationScore } from "../../../features/events/awardSelection";
import { DataPagination } from "../../../shared/components/data-display/DataPagination";

const PAGE_SIZE = 8;

type SortField = "player" | "teamResult" | "points" | "rebounds" | "assists" | "fieldGoalPercentage" | "threePointPercentage" | "rating";
type Direction = "asc" | "desc";

type Props = {
  title: string;
  positions: PlayerPosition[] | undefined;
  candidates: AwardCandidatePlayer[];
  excludeIds: Set<number>;
  teamOptions: Array<{ value: string; label: string }>;
  coefficientFor: (teamId: number) => number;
  resultLabelFor: (teamId: number) => string | null;
  onSelect: (candidate: AwardCandidatePlayer) => void;
  onClose: () => void;
};

type Row = {
  candidate: AwardCandidatePlayer;
  coefficient: number;
  resultLabel: string | null;
  score: number;
};

function compareNullable(a: number | null, b: number | null, direction: Direction) {
  if (a === null) return b === null ? 0 : 1;
  if (b === null) return -1;
  return direction === "asc" ? a - b : b - a;
}

function sortValue(row: Row, field: SortField): number | null {
  switch (field) {
    case "teamResult": return row.coefficient;
    case "points": return row.candidate.stats.points;
    case "rebounds": return row.candidate.stats.rebounds;
    case "assists": return row.candidate.stats.assists;
    case "fieldGoalPercentage": return row.candidate.stats.fieldGoalPercentage;
    case "threePointPercentage": return row.candidate.stats.threePointPercentage;
    case "rating": return row.candidate.stats.rating;
    default: return null;
  }
}

function percent(value: number | null) {
  return value === null ? "—" : `${value.toFixed(1)}%`;
}

export function AwardPlayerSelector({ title, positions, candidates, excludeIds, teamOptions, coefficientFor, resultLabelFor, onSelect, onClose }: Props) {
  const [search, setSearch] = useState("");
  const [team, setTeam] = useState("all");
  const [recommended, setRecommended] = useState(true);
  const [sortField, setSortField] = useState<SortField>("player");
  const [direction, setDirection] = useState<Direction>("asc");
  const [page, setPage] = useState(1);

  const allowed = positions ? new Set(positions) : null;

  const rows = useMemo<Row[]>(() => {
    const query = search.trim().toLowerCase();
    return candidates
      .filter((candidate) => !excludeIds.has(candidate.playerId))
      .filter((candidate) => !allowed || allowed.has(candidate.position))
      .filter((candidate) => team === "all" || String(candidate.teamId) === team)
      .filter((candidate) => !query || candidate.playerName.toLowerCase().includes(query))
      .map((candidate) => ({
        candidate,
        coefficient: coefficientFor(candidate.teamId),
        resultLabel: resultLabelFor(candidate.teamId),
        score: recommendationScore(candidate.stats, coefficientFor(candidate.teamId))
      }));
  }, [candidates, excludeIds, allowed, team, search, coefficientFor, resultLabelFor]);

  const ordered = useMemo<Row[]>(() => {
    const tie = (a: Row, b: Row) => a.candidate.playerName.localeCompare(b.candidate.playerName) || a.candidate.playerId - b.candidate.playerId;
    if (recommended) return [...rows].sort((a, b) => b.score - a.score || tie(a, b));
    if (sortField === "player") {
      return [...rows].sort((a, b) => (direction === "asc" ? 1 : -1) * a.candidate.playerName.localeCompare(b.candidate.playerName) || a.candidate.playerId - b.candidate.playerId);
    }
    return [...rows].sort((a, b) => compareNullable(sortValue(a, sortField), sortValue(b, sortField), direction) || tie(a, b));
  }, [rows, recommended, sortField, direction]);

  const totalPages = Math.max(1, Math.ceil(ordered.length / PAGE_SIZE));
  const activePage = Math.min(page, totalPages);
  const pageRows = ordered.slice((activePage - 1) * PAGE_SIZE, activePage * PAGE_SIZE);

  function applySort(field: SortField) {
    setRecommended(false);
    if (field === sortField) setDirection((current) => (current === "asc" ? "desc" : "asc"));
    else { setSortField(field); setDirection(field === "player" ? "asc" : "desc"); }
    setPage(1);
  }

  function enableRecommended() {
    setRecommended(true);
    setPage(1);
  }

  const columns: Array<{ key: string; label: string; sort?: SortField; className?: string; render: (row: Row) => React.ReactNode }> = [
    { key: "player", label: "Player", sort: "player", className: "award-col-player", render: (row) => row.candidate.playerName },
    { key: "team", label: "Team", render: (row) => row.candidate.teamName },
    { key: "position", label: "Pos", render: (row) => <span className="award-pos-chip">{row.candidate.position}</span> },
    { key: "teamResult", label: "Team Result", sort: "teamResult", render: (row) => row.resultLabel ?? "—" },
    { key: "points", label: "PTS", sort: "points", render: (row) => <span className="award-stat award-stat--points">{row.candidate.stats.points.toFixed(1)}</span> },
    { key: "rebounds", label: "REB", sort: "rebounds", render: (row) => <span className="award-stat award-stat--rebounds">{row.candidate.stats.rebounds.toFixed(1)}</span> },
    { key: "assists", label: "AST", sort: "assists", render: (row) => <span className="award-stat award-stat--assists">{row.candidate.stats.assists.toFixed(1)}</span> },
    { key: "fieldGoalPercentage", label: "FG%", sort: "fieldGoalPercentage", render: (row) => percent(row.candidate.stats.fieldGoalPercentage) },
    { key: "threePointPercentage", label: "3P%", sort: "threePointPercentage", render: (row) => percent(row.candidate.stats.threePointPercentage) },
    { key: "rating", label: "RTG", sort: "rating", render: (row) => <span className="award-stat award-stat--rating">{row.candidate.stats.rating.toFixed(1)}</span> }
  ];

  return (
    <Box className="award-selector app-surface app-surface--data">
      <Group className="award-selector-header" justify="space-between">
        <Box>
          <Title className="award-selector-title" order={3}>Select Player</Title>
          <Text className="award-selector-scope">{title}</Text>
        </Box>
        <Button aria-label="Close selector" className="app-action-button app-action-button--cancel" leftSection={<X size={14} />} onClick={onClose} size="xs" variant="outline">Close</Button>
      </Group>
      <Group className="award-selector-filters app-filter-bar" gap="sm">
        <TextInput aria-label="Search by name" classNames={{ input: "app-control-input", label: "app-control-label" }} label="Search" onChange={(event) => { setSearch(event.currentTarget.value); setPage(1); }} placeholder="Player name" value={search} />
        <Select allowDeselect={false} aria-label="Team filter" classNames={{ input: "app-control-input", label: "app-control-label" }} data={teamOptions} label="Team" onChange={(value) => { setTeam(value ?? "all"); setPage(1); }} value={team} />
        <Button className="award-recommended-toggle app-action-button app-action-button--context" data-active={recommended || undefined} leftSection={<Star size={13} />} onClick={enableRecommended} type="button" variant="outline">Recommended</Button>
      </Group>
      <Box className="app-table-wrap">
        <Table className="award-selector-table app-data-table">
          <Table.Thead>
            <Table.Tr>
              <Table.Th className="award-col-index">#</Table.Th>
              {columns.map((column) => {
                const isActive = !recommended && column.sort === sortField;
                return (
                  <Table.Th className={column.className} key={column.key}>
                    {column.sort ? (
                      <button className="award-sort-button app-sort-control" onClick={() => applySort(column.sort!)} type="button">
                        <span>{column.label}</span>
                        <span aria-hidden="true" className="app-sort-control__indicator">{isActive ? (direction === "asc" ? "↑" : "↓") : ""}</span>
                      </button>
                    ) : column.label}
                  </Table.Th>
                );
              })}
              <Table.Th className="award-col-action" />
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {pageRows.length === 0 ? (
              <Table.Tr><Table.Td colSpan={columns.length + 2}><Text className="page-summary">No candidates match these filters.</Text></Table.Td></Table.Tr>
            ) : pageRows.map((row, index) => (
              <Table.Tr key={row.candidate.playerId}>
                <Table.Td className="award-col-index">{(activePage - 1) * PAGE_SIZE + index + 1}</Table.Td>
                {columns.map((column) => <Table.Td className={column.className} key={column.key}>{column.render(row)}</Table.Td>)}
                <Table.Td className="award-col-action">
                  <Button className="app-action-button app-action-button--primary" onClick={() => onSelect(row.candidate)} size="xs">Select</Button>
                </Table.Td>
              </Table.Tr>
            ))}
          </Table.Tbody>
        </Table>
      </Box>
      <DataPagination activePage={activePage} onPageChange={setPage} pageSize={PAGE_SIZE} totalItems={ordered.length} />
    </Box>
  );
}
