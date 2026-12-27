import { campaignArtMiddleware } from "./campaign-art";
import { createReadStream, existsSync, statSync } from "node:fs";
import { resolve, sep } from "node:path";
import type { Connect } from "vite";
import type { Plugin } from "vite";

const PRINT_PUBLIC_PREFIX = "/print-card-art";
const HERO_SKILL_ICON_PREFIX = "/hero-skill-icons";
const ASSETS_PLUS_PREFIX = "/ddbg-assets-plus";
const LEGACY_WINDOWS_ASSETS_PLUS_ROOT = "D:/ddbg-assets plus";

export function resolvePrintCacheRoot(repoRoot: string, configured?: string): string {
  const local = resolve(repoRoot, ".cache/print-card-art");
  if (!configured) return local;
  const preferred = resolve(configured);
  if (statSync(preferred, { throwIfNoEntry: false })?.isDirectory()) return preferred;
  return statSync(local, { throwIfNoEntry: false })?.isDirectory() ? local : preferred;
}

function resolveAssetsPlusRoot(repoRoot: string): string {
  if (process.env.DDBG_ASSETS_PLUS_ROOT) return resolve(process.env.DDBG_ASSETS_PLUS_ROOT);
  const localCache = resolve(repoRoot, ".cache/ddbg-assets-plus");
  if (existsSync(localCache)) return localCache;
  if (process.platform === "win32" && existsSync(LEGACY_WINDOWS_ASSETS_PLUS_ROOT)) {
    return resolve(LEGACY_WINDOWS_ASSETS_PLUS_ROOT);
  }
  return localCache;
}

export function createCacheStaticMiddleware(
  prefix: string,
  cacheDir: string,
  allowSubdirs: boolean,
): Connect.NextHandleFunction {
  const normalizedRoot = resolve(cacheDir);
  const dirPrefix = normalizedRoot.endsWith(sep) ? normalizedRoot : `${normalizedRoot}${sep}`;

  return (req, res, next) => {
    const url = req.url || "";
    if (!url.startsWith(`${prefix}/`)) {
      next();
      return;
    }
    let raw: string;
    try {
      raw = decodeURIComponent(
        (url.slice(prefix.length + 1).split("?")[0] || "").replace(/^\//, ""),
      );
    } catch {
      res.statusCode = 400;
      res.end("bad path");
      return;
    }
    if (!raw || raw.includes("..") || raw.includes("\0")) {
      res.statusCode = 400;
      res.end("bad path");
      return;
    }
    if (!allowSubdirs && (raw.includes("/") || raw.includes("\\"))) {
      res.statusCode = 400;
      res.end("bad path");
      return;
    }
    const abs = resolve(normalizedRoot, raw);
    if (!abs.startsWith(dirPrefix)) {
      res.statusCode = 400;
      res.end("bad path");
      return;
    }
    let isFile: boolean;
    try {
      isFile = statSync(abs).isFile();
    } catch {
      isFile = false;
    }
    if (!isFile) {
      res.statusCode = 404;
      res.end("card art cache miss");
      return;
    }
    const lower = raw.toLowerCase();
    const type = lower.endsWith(".png")
      ? "image/png"
      : lower.endsWith(".jpg") || lower.endsWith(".jpeg")
        ? "image/jpeg"
        : "application/octet-stream";
    res.setHeader("Content-Type", type);
    res.setHeader("Cache-Control", "no-store");
    const stream = createReadStream(abs);
    stream.on("error", () => {
      if (!res.headersSent) res.statusCode = 500;
      res.end("card art read error");
    });
    stream.pipe(res);
  };
}

/**
 * Serve gitignored card art from local cache directories.
 * - Print PNGs (only art source): DDBG_PRINT_CARD_ART_CACHE or <repo>/.cache/print-card-art
 * - Hero skill icons (建队 UI): DDBG_HERO_SKILL_ICON_ROOT or <assetsPlusDir>/hero
 * - Kyries UI PNGs (menu 箭头等): DDBG_ASSETS_PLUS_ROOT or <repo>/.cache/ddbg-assets-plus
 */
export function cardArtCachePlugin(repoRoot: string): Plugin {
  const printCacheDir = resolvePrintCacheRoot(repoRoot, process.env.DDBG_PRINT_CARD_ART_CACHE);
  const assetsPlusDir = resolveAssetsPlusRoot(repoRoot);
  const heroSkillIconDir = resolve(
    process.env.DDBG_HERO_SKILL_ICON_ROOT || resolve(assetsPlusDir, "hero"),
  );

  const mountAll = (middlewares: Connect.Server) => {
    middlewares.use(campaignArtMiddleware(repoRoot));
    middlewares.use(createCacheStaticMiddleware(PRINT_PUBLIC_PREFIX, printCacheDir, true));
    middlewares.use(createCacheStaticMiddleware(ASSETS_PLUS_PREFIX, assetsPlusDir, true));
    middlewares.use(createCacheStaticMiddleware(HERO_SKILL_ICON_PREFIX, heroSkillIconDir, true));
  };

  return {
    name: "ddbg-card-art-cache",
    configureServer(server) {
      mountAll(server.middlewares);
    },
    configurePreviewServer(server) {
      mountAll(server.middlewares);
    },
  };
}
