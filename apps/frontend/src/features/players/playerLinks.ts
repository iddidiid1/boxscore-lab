export function readPlayerSlug(pathname: string) {
  const segment = pathname.split("/")[2];
  try {
    return decodeURIComponent(segment);
  } catch {
    return segment;
  }
}

function positive(params: URLSearchParams, key: string) {
  const values = params.getAll(key);
  if (values.length !== 1 || !/^\d+$/.test(values[0])) return undefined;
  const value = Number(values[0]);
  return Number.isSafeInteger(value) && value > 0 ? value : undefined;
}

export function readPlayerQuery(search: string, returning = false) {
  const params = new URLSearchParams(search);
  return {
    eventId: positive(params, returning ? "returnEventId" : "eventId"),
    page: positive(params, returning ? "returnPage" : "page") ?? 1
  };
}

export function playerLink(slug: string, eventId: number | null | undefined, page: number, blueprint = false) {
  const params = new URLSearchParams();
  if (eventId) params.set(blueprint ? "returnEventId" : "eventId", String(eventId));
  if (page > 1) params.set(blueprint ? "returnPage" : "page", String(page));
  return `/players/${encodeURIComponent(slug)}${blueprint ? "/blueprint" : ""}${params.size ? "?" + params : ""}`;
}
