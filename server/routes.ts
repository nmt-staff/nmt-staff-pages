import { createServer, type Server } from "http";
import express, { type Express, type NextFunction, type Request, type Response } from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import {
  UpstreamError,
  fetchDeveloper,
  fetchDeveloperProjects,
  fetchUpstreamBinary,
  getConfig,
} from "./upstream";
import { log } from "./vite";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function readPackageVersion(): string {
  try {
    const pkgPath = path.join(__dirname, "..", "package.json");
    const pkg = JSON.parse(fs.readFileSync(pkgPath, "utf-8")) as { version?: string };
    return pkg.version ?? "unknown";
  } catch {
    return "unknown";
  }
}

function sendError(res: Response, error: unknown, fallbackMessage: string) {
  if (error instanceof UpstreamError) {
    res.status(error.status).json({ error: error.message });
    return;
  }
  console.error(fallbackMessage, error);
  res.status(502).json({ error: fallbackMessage });
}

export async function registerRoutes(app: Express): Promise<Server> {
  // Ensure config is present at startup so misconfiguration is obvious.
  getConfig();

  // Request logging for API calls
  app.use((req: Request, res: Response, next: NextFunction) => {
    const start = Date.now();
    res.on("finish", () => {
      if (req.path.startsWith("/api")) {
        log(`${req.method} ${req.path} ${res.statusCode} in ${Date.now() - start}ms`);
      }
    });
    next();
  });

  app.use(
    "/locales",
    express.static(path.join(__dirname, "..", "public", "locales"), {
      fallthrough: false,
      maxAge: "1h",
    }),
  );

  app.get("/api/config", (_req, res) => {
    try {
      res.json({ siteUrl: getConfig().siteUrl });
    } catch (error) {
      sendError(res, error, "Failed to read config");
    }
  });

  app.get("/api/developer", async (_req, res) => {
    try {
      res.json(await fetchDeveloper());
    } catch (error) {
      sendError(res, error, "Failed to fetch developer");
    }
  });

  app.get("/api/projects", async (_req, res) => {
    try {
      res.json(await fetchDeveloperProjects());
    } catch (error) {
      sendError(res, error, "Failed to fetch projects");
    }
  });

  app.get("/api/staff/:endpoint/photo/:num", async (req, res) => {
    try {
      const { endpoint, num } = req.params;
      const configuredEndpoint = getConfig().endpoint;

      if (endpoint !== configuredEndpoint) {
        res.status(404).json({ error: "Photo not found" });
        return;
      }
      if (!/^[1-3]$/.test(num)) {
        res.status(400).json({ error: "Invalid photo number" });
        return;
      }

      const { body, contentType } = await fetchUpstreamBinary(
        `/api/staff/${encodeURIComponent(endpoint)}/photo/${num}`,
      );
      res.setHeader("Content-Type", contentType);
      res.setHeader("Cache-Control", "public, max-age=300");
      res.send(body);
    } catch (error) {
      if (error instanceof UpstreamError && error.status === 404) {
        res.status(404).json({ error: "Photo not found" });
        return;
      }
      sendError(res, error, "Failed to fetch photo");
    }
  });

  app.get("/api/projects/:endpoint/picture", async (req, res) => {
    try {
      const { endpoint } = req.params;
      const projects = await fetchDeveloperProjects();
      const belongsToDeveloper = projects.some((project) => project.endpoint === endpoint);

      if (!belongsToDeveloper) {
        res.status(404).json({ error: "Project picture not found" });
        return;
      }

      const { body, contentType } = await fetchUpstreamBinary(
        `/api/projects/${encodeURIComponent(endpoint)}/picture`,
      );
      res.setHeader("Content-Type", contentType);
      res.setHeader("Cache-Control", "public, max-age=300");
      res.send(body);
    } catch (error) {
      if (error instanceof UpstreamError && error.status === 404) {
        res.status(404).json({ error: "Project picture not found" });
        return;
      }
      sendError(res, error, "Failed to fetch project picture");
    }
  });

  app.get("/api/health", (_req, res) => {
    res.json({
      status: "healthy",
      timestamp: Math.floor(Date.now() / 1000),
      version: readPackageVersion(),
    });
  });

  // Unknown API routes should return JSON 404 instead of the SPA HTML.
  app.use("/api", (_req, res) => {
    res.status(404).json({ error: "Not found" });
  });

  return createServer(app);
}
