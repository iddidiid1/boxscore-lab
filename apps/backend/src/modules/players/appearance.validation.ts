import { MIMEType } from "node:util";
import { MultipartParser, type MultipartPart } from "@mjackson/multipart-parser";
import type { Request } from "express";
import { MAX_IMAGE_BYTES, inspectImage, slots } from "../../../../../scripts/lib/player-appearance.cjs";
import { ApiError, type ErrorDetail } from "../../shared/errors/api-error.js";
import type { AppearanceChanges, Slot } from "./appearance.service.js";
import { parsePlayerSlug } from "./players.validation.js";

const MAX_BODY_BYTES = 21 * 1024 * 1024;
const MAX_ID = 2147483647;

function invalid(details: ErrorDetail[]) {
  return new ApiError(400, "VALIDATION_ERROR", "Request validation failed.", details);
}

function oversized(details: ErrorDetail[]) {
  return new ApiError(413, "APPEARANCE_UPLOAD_TOO_LARGE", "Upload too large.", details);
}

function requestFields(req: Request, image: boolean) {
  const details: ErrorDetail[] = [];
  let slug = "";
  try {
    slug = parsePlayerSlug(req.params.slug);
  } catch (error) {
    if (!(error instanceof ApiError)) throw error;
    details.push(...error.details);
  }
  const slot = req.params.slot;
  if (image && slot !== "portrait" && slot !== "fullBody") {
    details.push({ field: "slot", message: "Expected portrait or fullBody." });
  }
  const query = new URL(req.originalUrl, "http://localhost").searchParams;
  const ids = query.getAll("id");
  if (image && (ids.length !== 1 || !/^\d+$/.test(ids[0]) || +ids[0] < 1 || +ids[0] > MAX_ID)) {
    details.push({ field: "id", message: "Expected one positive image ID." });
  }
  for (const field of new Set(query.keys())) {
    if (!image || field !== "id") details.push({ field, message: "Unknown query field." });
  }
  return { slug, slot: slot as Slot, id: Number(ids[0]), details };
}

export function parseRead(req: Request, image = false) {
  const fields = requestFields(req, image);
  if (req.headers["transfer-encoding"] || Number(req.headers["content-length"]) > 0) {
    fields.details.push({ field: "body", message: "A GET request must have no body." });
  }
  if (fields.details.length) throw invalid(fields.details);
  return fields;
}

// Keep the final "--" and optional CRLF together. The parser considers a separate
// chunk after the closing delimiter to be another message.
async function* boundedChunks(req: Request, details: ErrorDetail[]) {
  let size = 0;
  let tail = Buffer.alloc(0);
  for await (const chunk of req.iterator({ destroyOnReturn: false })) {
    size += chunk.length;
    if (size > MAX_BODY_BYTES) {
      throw oversized([...details, { field: "body", message: "The request exceeds 21 MiB." }]);
    }
    if (chunk.length <= 4) {
      tail = Buffer.concat([tail, chunk]);
      if (tail.length > 4) yield tail.subarray(0, -4);
      tail = tail.subarray(-4);
    } else {
      if (tail.length) yield tail;
      yield chunk.subarray(0, -4);
      tail = chunk.subarray(-4);
    }
  }
  if (tail.length) yield tail;
}

async function readParts(req: Request, details: ErrorDetail[]) {
  const parts = new Map<string, MultipartPart>();
  const duplicates = new Set<string>();
  const unknown = new Set<string>();
  const contentType = req.headers["content-type"] ?? "";
  if (contentType.split(";", 1)[0].trim().toLowerCase() !== "multipart/form-data") {
    req.resume();
    throw new ApiError(415, "UNSUPPORTED_MEDIA_TYPE", "Expected multipart/form-data.", details);
  }
  try {
    const boundary = new MIMEType(contentType).params.get("boundary");
    if (!boundary || boundary.length > 70 || !/^[0-9a-z'()+_,./:=? -]+$/i.test(boundary) || boundary.endsWith(" ")) {
      throw new Error("Invalid boundary");
    }
    // Keep parsing past a single oversized file so the other slot can report its errors.
    const parser = new MultipartParser(boundary, { maxFileSize: MAX_BODY_BYTES });
    for await (const chunk of boundedChunks(req, details)) {
      for (const part of parser.write(chunk)) {
        if (!/^form-data(?:;|$)/i.test(part.headers.get("content-disposition") ?? "")) {
          throw new Error("Invalid form part");
        }
        const field = part.name;
        if (!field || !["baseVersion", ...slots].includes(field)) unknown.add(field || "body");
        else if (parts.has(field)) duplicates.add(field);
        else parts.set(field, part);
      }
    }
    parser.finish();
    return { parts, duplicates, unknown };
  } catch (error) {
    req.resume();
    if (error instanceof ApiError) throw error;
    throw invalid([...details, { field: "body", message: "Malformed multipart data." }]);
  }
}

function textValue(part?: MultipartPart) {
  if (!part || part.isFile || part.size > 21) return "";
  try { return part.text; } catch { return ""; }
}

export async function parseSave(req: Request) {
  const { slug, details } = requestFields(req, false);
  const { parts, duplicates, unknown } = await readParts(req, details);
  const changes: AppearanceChanges = {};
  let structureError = details.length > 0;
  let tooLarge = false;
  function malformed(field: string, message: string) {
    structureError = true;
    details.push({ field, message });
  }

  const baseVersion = textValue(parts.get("baseVersion"));
  if (duplicates.has("baseVersion")) malformed("baseVersion", "Duplicate part.");
  if (!/^(0|[1-9]\d*):(0|[1-9]\d*)$/.test(baseVersion) ||
      baseVersion.split(":").some(id => Number(id) > MAX_ID)) {
    malformed("baseVersion", "Expected the current version, e.g. 17:0.");
  }
  for (const field of slots) {
    const part = parts.get(field);
    if (!part) continue;
    if (duplicates.has(field)) malformed(field, "Provide just one file or remove.");
    if (!part.isFile) {
      if (textValue(part) === "remove") changes[field] = "remove";
      else malformed(field, "Expected a file or remove.");
    } else if (part.size > MAX_IMAGE_BYTES) {
      tooLarge = true;
      details.push({ field, message: "Choose an image up to 10 MB." });
    } else {
      const data = new Uint8Array(part.arrayBuffer);
      const result = await inspectImage(data, part.mediaType?.toLowerCase());
      if ("error" in result) details.push({ field, message: result.error });
      else changes[field] = { mimeType: result.mimeType, data };
    }
  }
  if (!slots.some(slot => parts.has(slot))) malformed("images", "Provide at least one image operation.");
  for (const field of unknown) malformed(field, "Unknown form field.");

  if (structureError) throw invalid(details);
  if (tooLarge) throw oversized(details);
  if (details.length) throw new ApiError(422, "INVALID_APPEARANCE_IMAGE", "Check the selected images.", details);
  return { slug, baseVersion, changes };
}
