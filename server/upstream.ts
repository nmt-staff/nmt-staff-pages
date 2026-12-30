import type { Project, StaffMember } from "@shared/schema";

const REQUEST_TIMEOUT_MS = 15_000;
const CACHE_TTL_MS = 60_000;

export class UpstreamError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "UpstreamError";
    this.status = status;
  }
}

export interface UpstreamConfig {
  siteUrl: string;
  endpoint: string;
}

export function getConfig(): UpstreamConfig {
  const rawSiteUrl = (process.env.NMT_STAFF_URL || "").trim();
  const endpoint = (process.env.DEVELOPER_ENDPOINT || "").trim();

  if (!rawSiteUrl) {
    throw new UpstreamError(500, "NMT_STAFF_URL is not configured");
  }
  if (!endpoint) {
    throw new UpstreamError(500, "DEVELOPER_ENDPOINT is not configured");
  }

  let siteUrl: string;
  try {
    const parsed = new URL(rawSiteUrl);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      throw new Error("Unsupported protocol");
    }
    siteUrl = rawSiteUrl.replace(/\/+$/, "");
  } catch {
    throw new UpstreamError(500, "NMT_STAFF_URL is not a valid URL");
  }

  return { siteUrl, endpoint };
}

function upstreamUrl(path: string): string {
  return `${getConfig().siteUrl}${path}`;
}

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

const cache = new Map<string, CacheEntry<unknown>>();

async function cached<T>(key: string, loader: () => Promise<T>): Promise<T> {
  const now = Date.now();
  const entry = cache.get(key) as CacheEntry<T> | undefined;
  if (entry && entry.expiresAt > now) {
    return entry.value;
  }

  const value = await loader();
  cache.set(key, { value, expiresAt: Date.now() + CACHE_TTL_MS });
  return value;
}

async function upstreamGet(path: string): Promise<Response> {
  const { siteUrl } = getConfig();

  let res: Response;
  try {
    res = await fetch(`${siteUrl}${path}`, {
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch (error) {
    const reason = error instanceof Error ? error.message : "request failed";
    throw new UpstreamError(502, `NMT Staff is unavailable: ${reason}`);
  }

  if (!res.ok) {
    const status = res.status === 404 ? 404 : 502;
    const message =
      res.status === 404
        ? "Not found on NMT Staff"
        : `NMT Staff responded with status ${res.status}`;
    throw new UpstreamError(status, message);
  }

  return res;
}

export async function fetchDeveloper(): Promise<StaffMember> {
  const { endpoint } = getConfig();

  return cached(`developer:${endpoint}`, async () => {
    const res = await upstreamGet(`/api/developers/${encodeURIComponent(endpoint)}`);
    const data = (await res.json()) as StaffMember;

    if (!data || data.endpoint !== endpoint) {
      throw new UpstreamError(502, "Unexpected developer response from NMT Staff");
    }

    return data;
  });
}

export async function fetchDeveloperProjects(): Promise<Project[]> {
  const { endpoint } = getConfig();

  return cached(`projects:${endpoint}`, async () => {
    const res = await upstreamGet("/api/projects");
    const data = (await res.json()) as unknown;
    if (!Array.isArray(data)) {
      throw new UpstreamError(502, "Unexpected projects response from NMT Staff");
    }

    return (data as Project[]).filter(
      (project) =>
        project &&
        typeof project.endpoint === "string" &&
        Array.isArray(project.developers) &&
        project.developers.includes(endpoint),
    );
  });
}

export async function fetchUpstreamBinary(path: string): Promise<{
  body: Buffer;
  contentType: string;
}> {
  const res = await upstreamGet(path);
  const body = Buffer.from(await res.arrayBuffer());
  return {
    body,
    contentType: res.headers.get("content-type") || "application/octet-stream",
  };
}
