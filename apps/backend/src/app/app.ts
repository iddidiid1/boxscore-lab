import cors from "cors";
import express from "express";
import { config } from "../config/index.js";
import { appearanceRoutes } from "../modules/players/index.js";
import { registerRoutes } from "./routes.js";
import { registerSpa } from "./static-spa.js";

export function createApp() {
  const app = express();

  app.use(cors({ origin: config.frontendOrigin }));
  // Reject non-multipart image writes with the API error shape before JSON parsing.
  app.use("/api/players", appearanceRoutes);
  app.use(express.json());

  registerRoutes(app);
  registerSpa(app);

  return app;
}
