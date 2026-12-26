import { Router, type NextFunction, type Request, type Response } from "express";
import { ApiError, sendError } from "../../shared/errors/api-error.js";
import { getAppearance, getAppearanceImage, saveAppearance } from "./appearance.service.js";
import { parseRead, parseSave } from "./appearance.validation.js";

export const appearanceRoutes = Router();
const path = "/:slug/appearance";

function handle(action: (req: Request, res: Response) => Promise<void>) {
  return async (req: Request, res: Response) => {
    res.set("Cache-Control", "no-store");
    try {
      await action(req, res);
    } catch (error) {
      if (!(error instanceof ApiError)) {
        // Prisma messages may include query parameter values. Keep binary content out of logs.
        console.error("[appearance]", req.method, error instanceof Error ? error.name : "Unknown error");
      }
      if (!res.destroyed) sendError(res, error);
    }
  };
}

appearanceRoutes.get(path, handle(async (req, res) => {
  const { slug } = parseRead(req);
  res.json(await getAppearance(slug));
}));

appearanceRoutes.get(path + "/:slot", handle(async (req, res) => {
  const { slug, slot, id } = parseRead(req, true);
  const image = await getAppearanceImage(slug, slot, id);
  res.set({
    "Content-Type": image.mimeType,
    "Content-Length": String(image.data.byteLength),
    "Content-Disposition": "inline",
    "X-Content-Type-Options": "nosniff"
  });
  res.end(image.data);
}));

appearanceRoutes.patch(path, handle(async (req, res) => {
  const { slug, baseVersion, changes } = await parseSave(req);
  if (res.destroyed) return;
  res.json(await saveAppearance(slug, baseVersion, changes));
}));

// Express decodes path parameters before dispatching to the handlers above.
appearanceRoutes.use((error: unknown, _req: Request, res: Response, next: NextFunction) => {
  if (!(error instanceof URIError)) return next(error);
  res.set("Cache-Control", "no-store");
  sendError(res, new ApiError(400, "VALIDATION_ERROR", "Invalid path encoding.",
    [{ field: "path", message: "Invalid path encoding." }]));
});
