import "dotenv/config";
import express, { type NextFunction, type Request, type Response } from "express";
import { registerRoutes } from "./routes";
import { setupVite, serveStatic, log } from "./vite";
import { getPersonalMetaTags } from "./meta";

const app = express();

// One hop (e.g. nginx) terminates TLS; needed so req.protocol reflects https for Open Graph URLs.
app.set("trust proxy", 1);

app.use(express.json({ limit: "1mb" }));

function resolveBaseUrl(req: Request): string {
  return `${req.protocol}://${req.get("host")}`;
}

(async () => {
  const server = await registerRoutes(app);

  // Inject dynamic Open Graph / Twitter meta tags into the personal page.
  app.get(["/", "/index.html"], async (req, _res, next) => {
    try {
      _res.locals.metaTags = await getPersonalMetaTags(resolveBaseUrl(req));
    } catch (error) {
      console.error("Error preparing meta tags:", error);
    }
    next();
  });

  app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
    const status = err?.status || err?.statusCode || 500;
    const message = err?.message || "Internal Server Error";
    if (!res.headersSent) {
      res.status(status).json({ error: message });
    }
  });

  if (process.env.NODE_ENV === "development") {
    await setupVite(app, server);
  } else {
    serveStatic(app);
  }

  const port = parseInt(process.env.PORT || "5784", 10);
  const isWindows = process.platform === "win32";
  const listenOptions = isWindows
    ? { port, host: "0.0.0.0" }
    : { port, host: "0.0.0.0", reusePort: true as const };

  server.listen(listenOptions as any, () => {
    log(`serving on http://localhost:${port}`);
  });
})().catch((error) => {
  console.error("Failed to start server:", error);
  process.exit(1);
});
