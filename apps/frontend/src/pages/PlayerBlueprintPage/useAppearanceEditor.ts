import { useEffect, useRef, useState } from "react";
import {
  appearanceSlots, saveAppearance,
  type AppearanceChanges, type AppearanceSlot, type PlayerAppearance, type usePlayerAppearance
} from "../../features/players";
import { ApiClientError } from "../../features/teams/api/teams";
import { validateImage } from "./validateImage";

type Problems = Partial<Record<AppearanceSlot | "page", string>>;
type Resource = ReturnType<typeof usePlayerAppearance>;
type Block = "conflict" | "readonly" | "missing";

function saveProblems(error: ApiClientError): Problems {
  const { message, details, error: code } = error.response;
  if (code === "UNSUPPORTED_MEDIA_TYPE") return { page: "Invalid upload request. Please retry." };
  if (code === "APPEARANCE_WRITE_BUSY") return { page: "Database busy. Please try saving again." };
  const problems: Problems = {};
  for (const detail of details) {
    const field = detail.field === "portrait" || detail.field === "fullBody" ? detail.field : "page";
    problems[field] = [problems[field], detail.message].filter(Boolean).join(" ");
  }
  return details.length ? problems : { page: message || "Unable to save images. Please retry." };
}

export function useAppearanceEditor(data: PlayerAppearance, resource: Resource) {
  const [base, setBase] = useState<PlayerAppearance>();
  const [changes, setChanges] = useState<AppearanceChanges>({});
  const [checking, setChecking] = useState<Partial<Record<AppearanceSlot, boolean>>>({});
  const [problems, setProblems] = useState<Problems>({});
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");
  const [block, setBlock] = useState<Block>();
  const sequence = useRef({ portrait: 0, fullBody: 0 });
  const write = useRef<AbortController | null>(null);

  const dirty = appearanceSlots.some(slot => changes[slot] !== undefined);
  const validating = appearanceSlots.some(slot => checking[slot]);
  const conflict = block === "conflict" || (!!base && base.version !== data.version);
  const readOnly = block === "readonly" || !data.canEdit;
  const frozen = readOnly || conflict || block === "missing";
  const canSave = dirty && !saving && !validating && !frozen && resource.status === "ready";

  useEffect(() => () => {
    sequence.current.portrait++;
    sequence.current.fullBody++;
    write.current?.abort();
  }, []);

  useEffect(() => {
    const first = appearanceSlots.find(slot => problems[slot]);
    if (first || problems.page) document.getElementById(`appearance-error-${first ?? "page"}`)?.focus();
  }, [problems]);

  function reset() {
    sequence.current.portrait++;
    sequence.current.fullBody++;
    setChecking({});
    setBase(undefined);
    setChanges({});
    setProblems({});
    setNotice("");
    setBlock(undefined);
  }

  function edit() {
    setBase(current => current ?? data);
    setNotice("");
  }

  async function choose(slot: AppearanceSlot, file: File) {
    const id = ++sequence.current[slot];
    setChecking(current => ({ ...current, [slot]: true }));
    setNotice("");
    const error = await validateImage(file).catch(() => "Could not read this image. Choose another file.");
    if (sequence.current[slot] !== id) return;
    setChecking(current => ({ ...current, [slot]: false }));
    setProblems(current => ({ ...current, [slot]: error, page: undefined }));
    if (error) return;
    edit();
    setChanges(current => ({ ...current, [slot]: file }));
  }

  function remove(slot: AppearanceSlot) {
    sequence.current[slot]++;
    setChecking(current => ({ ...current, [slot]: false }));
    setChanges(current => ({ ...current, [slot]: base?.images[slot] ? "remove" : undefined }));
    setProblems(current => ({ ...current, [slot]: undefined, page: undefined }));
    setNotice("");
  }

  async function save() {
    if (!base || !canSave || write.current) return;
    const controller = new AbortController();
    write.current = controller;
    setSaving(true);
    setNotice("");
    setProblems({});
    try {
      const updated = await saveAppearance(data.player.slug, base.version, changes, controller.signal);
      if (controller.signal.aborted) return;
      resource.accept(updated);
      reset();
      setNotice("Images saved");
    } catch (error) {
      if (controller.signal.aborted) return;
      if (error instanceof ApiClientError) {
        switch (error.response.error) {
          case "APPEARANCE_VERSION_CONFLICT":
            setBlock("conflict");
            return;
          case "APPEARANCE_READ_ONLY":
            setBlock("readonly");
            resource.reload();
            return;
          case "PLAYER_NOT_FOUND":
            setBlock("missing");
            return;
          default:
            setProblems(saveProblems(error));
        }
      } else {
        // The transaction could have committed before the response was lost.
        setNotice("The save may have succeeded. Check the saved version before retrying.");
        resource.reload();
      }
    } finally {
      write.current = null;
      if (!controller.signal.aborted) setSaving(false);
    }
  }

  return {
    editing: !!base, dirty, saving, canSave, frozen, readOnly, conflict, missing: block === "missing",
    images: (base ?? data).images, changes, checking, notice, problems, edit, choose, remove, reset, save
  };
}
