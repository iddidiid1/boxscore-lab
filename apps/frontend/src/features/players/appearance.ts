import { useCallback, useEffect, useRef, useState } from "react";
import { ApiClientError } from "../teams/api/teams";
import { fetchAppearance, fetchAppearanceImage } from "./api/players";
import type { AppearanceSlot, PlayerAppearance } from "./types";

type MetadataState = {
  data?: PlayerAppearance;
  status: "loading" | "ready" | "failed" | "missing";
};

// Each page is keyed by player. A stats refresh never invalidates this resource.
export function usePlayerAppearance(slug: string, enabled = true) {
  const [state, setState] = useState<MetadataState>({ status: "loading" });
  const request = useRef<AbortController | null>(null);

  const accept = useCallback((data: PlayerAppearance) => {
    request.current?.abort();
    setState({ data, status: "ready" });
  }, []);

  const reload = useCallback(() => {
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setState(previous => ({ ...previous, status: "loading" }));
    fetchAppearance(slug, controller.signal).then(data => {
      if (!controller.signal.aborted) setState({ data, status: "ready" });
    }).catch(error => {
      if (controller.signal.aborted) return;
      const missing = error instanceof ApiClientError && error.response.error === "PLAYER_NOT_FOUND";
      setState(previous => missing ? { status: "missing" } : { ...previous, status: "failed" });
    });
  }, [slug]);

  useEffect(() => {
    if (!enabled) return;
    reload();
    function onRestore(event: PageTransitionEvent) {
      if (event.persisted) reload();
    }
    window.addEventListener("pageshow", onRestore);
    return () => {
      window.removeEventListener("pageshow", onRestore);
      request.current?.abort();
    };
  }, [enabled, reload]);

  return { ...state, reload, accept };
}

type ImageState = { id: number; url?: string; failed?: boolean };

export function useAppearanceImage(slug: string, slot: AppearanceSlot, id: number | undefined, reload: () => void) {
  const [state, setState] = useState<ImageState>();
  const [attempt, setAttempt] = useState(0);
  const checkedStaleId = useRef(false);

  useEffect(() => {
    setState(undefined);
    if (!id) return;
    const controller = new AbortController();
    const { signal } = controller;
    let url: string | undefined;
    fetchAppearanceImage(slug, slot, id, signal).then(async blob => {
      if (signal.aborted) return;
      url = URL.createObjectURL(blob);
      const image = new Image();
      image.src = url;
      await image.decode();
      if (signal.aborted) return;
      checkedStaleId.current = false;
      setState({ id, url });
    }).catch(error => {
      if (signal.aborted) return;
      if (url) URL.revokeObjectURL(url);
      url = undefined;
      setState({ id, failed: true });
      if (!checkedStaleId.current && error instanceof ApiClientError &&
          error.response.error === "APPEARANCE_IMAGE_NOT_FOUND") {
        checkedStaleId.current = true;
        reload();
      }
    });

    return () => {
      controller.abort();
      if (url) URL.revokeObjectURL(url);
    };
  }, [slug, slot, id, attempt, reload]);

  function retry() {
    checkedStaleId.current = false;
    setAttempt(value => value + 1);
  }

  const current = state?.id === id ? state : undefined;
  return { url: current?.url, failed: current?.failed, retry };
}
