import { Button, Group, Text, Title } from "@mantine/core";
import { ImagePlus, Maximize2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useAppearanceImage, type AppearanceSlot } from "../../../features/players";
import { LoadingState } from "../../../shared/components/LoadingState";
import type { useAppearanceEditor } from "../useAppearanceEditor";
import { AppearanceImageViewer } from "./AppearanceImageViewer";

type SlotProps = {
  slug: string;
  name: string;
  slot: AppearanceSlot;
  reload: () => void;
  editor: ReturnType<typeof useAppearanceEditor>;
};

function usePreview(file?: File) {
  const [preview, setPreview] = useState<{ file: File; url: string }>();
  useEffect(() => {
    if (!file) {
      setPreview(undefined);
      return;
    }
    const url = URL.createObjectURL(file);
    setPreview({ file, url });
    return () => URL.revokeObjectURL(url);
  }, [file]);
  return preview?.file === file ? preview?.url : undefined;
}

export function AppearanceImageSlot({ slug, name, slot, reload, editor }: SlotProps) {
  const title = slot === "portrait" ? "Portrait" : "Full body";
  const label = title.toLowerCase();
  const errorId = `appearance-error-${slot}`;
  const error = editor.problems[slot];
  const input = useRef<HTMLInputElement>(null);
  const add = useRef<HTMLButtonElement>(null);
  const view = useRef<HTMLButtonElement>(null);
  const [expanded, setExpanded] = useState(false);
  const change = editor.changes[slot];
  const id = editor.images[slot]?.id;
  const saved = useAppearanceImage(slug, slot, id, reload);
  const preview = usePreview(change instanceof File ? change : undefined);
  const url = change ? preview : saved.url;
  const empty = change === "remove" || (!id && !change);
  const editing = editor.editing && !editor.frozen;
  const pick = () => input.current?.click();
  const focusPreview = useRef(false);

  useEffect(() => {
    if (!focusPreview.current || !preview) return;
    focusPreview.current = false;
    if (document.activeElement === document.body) view.current?.focus();
  }, [preview]);

  function picture() {
    if (empty) {
      if (editor.frozen) return <Text c="dimmed">No {label}{slot === "fullBody" ? " image" : ""}</Text>;
      return (
        <button type="button" className="appearance-add" ref={add} onClick={pick}
          disabled={editor.saving} aria-describedby={error ? errorId : undefined}>
          <ImagePlus aria-hidden size={26} /> Add {label}
        </button>
      );
    }
    if (!change && saved.failed) {
      return (
        <div role="alert" className="appearance-image-error">
          <Text>Unable to load image</Text>
          <Button className="app-action-button app-action-button--context" variant="default"
            aria-label={`Retry ${label}`} onClick={saved.retry}>Retry</Button>
        </div>
      );
    }
    if (!url) return <LoadingState compact label={`Loading ${label}…`} />;
    return (
      <button type="button" ref={view} className="appearance-view" aria-label={`View ${label}`}
        onClick={() => setExpanded(true)}>
        <img src={url} alt={`${title} of ${name}`} />
        <Maximize2 size={18} aria-hidden />
      </button>
    );
  }

  return (
    <article aria-labelledby={`title-${slot}`} aria-busy={!!editor.checking[slot]}
      className={`appearance-slot app-surface app-surface--${editing ? "editor" : "data"}`}>
      <div className="appearance-frame">{picture()}</div>
      <div className="appearance-caption">
        <div>
          <Title order={2} id={`title-${slot}`}>{title}</Title>
          <Text size="sm" c="dimmed">{slot === "portrait" ? "Also shown on player detail" : "Blueprint only"}</Text>
        </div>
        {!editor.frozen && (
          <input hidden type="file" aria-label={`Choose ${label}`} ref={input} accept="image/png,image/jpeg,image/webp"
            disabled={editor.saving} onChange={event => {
              const file = event.currentTarget.files?.[0];
              event.currentTarget.value = "";
              if (file) {
                focusPreview.current = add.current === document.activeElement;
                void editor.choose(slot, file);
              }
            }} />
        )}
        {editing && !empty && (
          <Group gap="xs">
            <Button className="app-action-button app-action-button--context" variant="default"
              disabled={editor.saving} aria-label={`Replace ${label}`}
              aria-describedby={error ? errorId : undefined} onClick={pick}>Replace</Button>
            <Button className="app-action-button app-action-button--small-danger" variant="outline"
              disabled={editor.saving} aria-label={`Remove ${label}`} onClick={() => {
                editor.remove(slot);
                requestAnimationFrame(() => add.current?.focus());
              }}>Remove</Button>
          </Group>
        )}
      </div>
      {editor.checking[slot] && <p role="status" className="appearance-feedback">Checking image…</p>}
      {change && <p className="appearance-feedback" role="status">
        {change === "remove" ? "Will be removed on save" : "Unsaved preview"}
      </p>}
      {error && <p id={errorId} className="appearance-feedback" tabIndex={-1} role="alert">{error}</p>}
      {url && expanded && (
        <AppearanceImageViewer title={title} url={url} alt={`${title} of ${name}`}
          onClose={() => {
            setExpanded(false);
            requestAnimationFrame(() => view.current?.focus());
          }} />
      )}
    </article>
  );
}
