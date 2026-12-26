import { Alert, Anchor, Button, Group, Skeleton, Stack, Text, Title } from "@mantine/core";
import { useImperativeHandle, useState, type Ref } from "react";
import {
  appearanceSlots, playerLink, readPlayerQuery, usePlayerAppearance, type PlayerAppearance
} from "../../features/players";
import { ConfirmModal } from "../../shared/components/ConfirmModal";
import { useUnsavedChangesWarning } from "../../shared/hooks/useUnsavedChangesWarning";
import { AppearanceImageSlot } from "./components/AppearanceImageSlot";
import { useAppearanceEditor } from "./useAppearanceEditor";
import "./PlayerBlueprintPage.css";

type PageProps = {
  slug: string;
  navigation: Ref<(href: string) => void>;
};

function MissingPlayer() {
  return (
    <Alert title="Player not found">
      <Anchor className="app-detail-back-link" href="/players">← Back to Players</Anchor>
    </Alert>
  );
}

function Retry({ onRetry }: { onRetry: () => void }) {
  return (
    <Alert title="Unable to load appearance">
      <Button className="app-action-button app-action-button--context" variant="default" onClick={onRetry}>Retry</Button>
    </Alert>
  );
}

export function PlayerBlueprintPage({ slug, navigation }: PageProps) {
  const resource = usePlayerAppearance(slug);
  if (resource.status === "missing") return <MissingPlayer />;
  if (!resource.data) {
    if (resource.status === "failed") return <Retry onRetry={resource.reload} />;
    return (
      <Stack className="blueprint-page" role="status" aria-label="Loading appearance">
        <Skeleton height={40} width="50%" />
        <div className="appearance-grid"><Skeleton height="50vh" /><Skeleton height="50vh" /></div>
      </Stack>
    );
  }
  return <Appearance data={resource.data} resource={resource} navigation={navigation} />;
}

type AppearanceProps = Pick<PageProps, "navigation"> & {
  data: PlayerAppearance;
  resource: ReturnType<typeof usePlayerAppearance>;
};

function Appearance({ data, resource, navigation }: AppearanceProps) {
  const editor = useAppearanceEditor(data, resource);
  const allowUnload = useUnsavedChangesWarning(editor.dirty);
  const [pending, setPending] = useState<{ href: string } | "reload">();
  const { player } = data;
  const query = readPlayerQuery(location.search, true);
  const back = playerLink(player.slug, query.eventId, query.page);

  function navigate(href: string) {
    if (editor.saving) return;
    if (editor.dirty) setPending({ href });
    else window.location.assign(href);
  }

  useImperativeHandle(navigation, () => navigate);

  function discardAndRefresh() {
    editor.reset();
    resource.reload();
  }

  function discard() {
    setPending(undefined);
    if (pending === "reload") {
      discardAndRefresh();
    } else if (pending) {
      editor.reset();
      allowUnload();
      window.location.assign(pending.href);
    }
  }

  if (editor.missing) return <MissingPlayer />;

  const editing = editor.editing && !editor.frozen;
  return (
    <Stack className="blueprint-page" gap="lg">
      <Group justify="space-between" gap="xs">
        <Anchor className="app-detail-back-link" href={back} onClick={event => {
          if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
          event.preventDefault();
          navigate(back);
        }}>← Player detail</Anchor>
        <Text className="data-label">Player Blueprint</Text>
      </Group>

      <Group justify="space-between" align="center" gap="md">
        <div className="appearance-identity">
          <p><strong>#{player.number}</strong> {player.name} <span>/</span> {player.team.name} <span>/</span> {player.position}</p>
          <Title order={1} className="page-title">Appearance</Title>
        </div>
        {!editor.frozen && (editing ? (
          <Group gap="xs">
            <Button className="app-action-button app-action-button--cancel" variant="default"
              disabled={editor.saving} onClick={editor.reset}>Cancel</Button>
            <Button className="app-action-button app-action-button--primary" disabled={!editor.canSave}
              onClick={editor.save}>{editor.saving ? "Saving…" : "Save changes"}</Button>
          </Group>
        ) : (
          <Button className="app-action-button app-action-button--primary"
            disabled={resource.status !== "ready"} onClick={editor.edit}>Edit images</Button>
        ))}
      </Group>

      {editor.readOnly && (
        <Alert title="Appearance is read-only.">
          {data.readOnlyReasons.map(reason => reason === "PLAYER_INACTIVE" ? "Inactive player" : "Team archived").join(" · ")}
          {editor.dirty && <Text size="sm">Your unsaved images are available for review only.</Text>}
        </Alert>
      )}
      {editor.conflict && (
        <Alert title="Images changed elsewhere">
          Check your draft before reloading. Reloading will discard local changes.
        </Alert>
      )}
      {editor.frozen && editor.editing && (
        <Group>
          <Button className="app-action-button app-action-button--secondary" variant="default"
            onClick={() => editor.dirty ? setPending("reload") : discardAndRefresh()}>
            Reload saved images
          </Button>
        </Group>
      )}
      {resource.status === "failed" && <Retry onRetry={resource.reload} />}
      {editor.problems.page && (
        <p role="alert" tabIndex={-1} id="appearance-error-page">{editor.problems.page}</p>
      )}
      {(editor.notice || editor.saving || resource.status === "loading") && (
        <Text role="status" size="sm" className="appearance-notice">
          {editor.saving ? "Saving…" : resource.status === "loading" ? "Checking saved images…" : editor.notice}
        </Text>
      )}

      <div className="appearance-grid">
        {appearanceSlots.map(slot => (
          <AppearanceImageSlot key={slot} slug={player.slug} name={player.name} slot={slot}
            editor={editor} reload={resource.reload} />
        ))}
      </div>
      {editing && <Text className="appearance-hint" size="sm">PNG, JPEG or WebP · Up to 10 MB each</Text>}
      <ConfirmModal opened={!!pending} title="Discard unsaved changes?"
        confirmLabel="Discard changes" cancelLabel="Keep editing" danger
        onConfirm={discard} onCancel={() => setPending(undefined)}>
        {pending === "reload" ? "Reload the saved images and discard this draft?" : "Leaving will discard this draft."}
      </ConfirmModal>
    </Stack>
  );
}
