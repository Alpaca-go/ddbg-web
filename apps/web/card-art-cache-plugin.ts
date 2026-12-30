import { createReadStream, existsSync, statSync } from "node:fs";
import { resolve, sep } from "node:path";
import type { Connect, Plugin } from "vite";
import {
  campaignFiles,
  campaignSkillFiles,
  privateArtRoots,
  variantPath,
  variants,
} from "./campaign-art";
export { resolvePrintCacheRoot } from "./campaign-art";

type ArtOptions = {
  thumbnails?: string;
  preview?: boolean;
  aliases?: ReadonlyMap<string, string>;
  verifiedIcons?: ReadonlyMap<string, string>;
  preferIconDirectory?: boolean;
};

export function createCacheStaticMiddleware(
  prefix: string,
  cacheDir: string,
  allowSubdirs: boolean,
  options: ArtOptions = {},
): Connect.NextHandleFunction {
  const normalizedRoot = resolve(cacheDir);
  const dirPrefix = normalizedRoot.endsWith(sep) ? normalizedRoot : normalizedRoot + sep;
  return (req, res, next) => {
    const url = req.url || "";
    if (!url.startsWith(prefix + "/")) return next();
    const [pathname, query] = url.slice(prefix.length + 1).split("?");
    let raw: string;
    try {
      raw = decodeURIComponent(pathname ?? "");
    } catch {
      res.statusCode = 400;
      res.end("bad path");
      return;
    }
    if (!raw || raw.includes("..") || /[\\:\0]/.test(raw) || (!allowSubdirs && raw.includes("/"))) {
      res.statusCode = 400;
      res.end("bad path");
      return;
    }
    const relative = options.aliases ? options.aliases.get(raw) : raw;
    let file = relative && resolve(normalizedRoot, relative);
    if (file && !file.startsWith(dirPrefix)) {
      res.statusCode = 400;
      res.end("bad path");
      return;
    }
    // 旧图标库有同名异图（如 Mace Bash 与 Judgement）。优先采用已逐卡比对的映射。
    const verified = options.verifiedIcons?.get(raw);
    if (
      verified &&
      (!options.preferIconDirectory || !file || !existsSync(file)) &&
      existsSync(verified)
    )
      file = verified;
    let stats = file && statSync(file, { throwIfNoEntry: false });
    if (!file || !stats || !stats.isFile() || !/\.(png|jpe?g|webp)$/i.test(file)) {
      res.statusCode = 404;
      res.end("card art cache miss");
      return;
    }
    const variant = new URLSearchParams(query).get("thumb");
    if (options.thumbnails && variant && Object.hasOwn(variants, variant)) {
      res.setHeader("Vary", "Accept");
      if (req.headers?.accept?.includes("image/webp")) {
        const thumb = variantPath(options.thumbnails, file, variant as keyof typeof variants);
        const thumbStats = statSync(thumb, { throwIfNoEntry: false });
        if (thumbStats?.isFile()) {
          file = thumb;
          stats = thumbStats;
        }
      }
    }
    const lower = file.toLowerCase();
    const type = lower.endsWith(".webp")
      ? "image/webp"
      : lower.endsWith(".png")
        ? "image/png"
        : "image/jpeg";
    res.setHeader("Content-Type", type);
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Cache-Control", options.preview ? "private, no-cache" : "no-store");
    if (options.preview) {
      const tag = 'W/"' + stats.size + "-" + stats.mtimeMs + '"';
      res.setHeader("ETag", tag);
      if (req.headers?.["if-none-match"] === tag) {
        res.statusCode = 304;
        res.end();
        return;
      }
    }
    res.setHeader("Content-Length", stats.size);
    if (req.method === "HEAD") {
      res.end();
      return;
    }
    const stream = createReadStream(file);
    stream.on("error", () => {
      if (!res.headersSent) {
        res.statusCode = 500;
        res.removeHeader("Content-Length");
      }
      res.end();
    });
    stream.pipe(res);
  };
}

/** 私有图源只在开发与预览时挂载，构建产物不含本机路径和图片。 */
export function cardArtCachePlugin(repoRoot: string): Plugin {
  const { print, campaign, extras, icons, thumbnails } = privateArtRoots(repoRoot);
  function mount(middlewares: Connect.Server, preview: boolean) {
    const shared = { preview, thumbnails };
    const aliases = new Map(
      [...campaignFiles].map(([alias, path]) => [alias + ".png", path + ".png"]),
    );
    const verifiedIcons = campaignSkillFiles(campaign);
    middlewares.use((req, res, next) => {
      if (req.url !== "/ddbg-art.json") return next();
      res.setHeader("Content-Type", "application/json");
      res.setHeader("Cache-Control", "no-store");
      res.end(
        JSON.stringify({
          print: existsSync(resolve(print, "png")),
          campaign: existsSync(campaign),
          extras: existsSync(extras),
          icons: existsSync(icons) || verifiedIcons.size > 0,
        }),
      );
    });
    middlewares.use(
      createCacheStaticMiddleware("/campaign-art", campaign, false, { ...shared, aliases }),
    );
    middlewares.use(createCacheStaticMiddleware("/print-card-art", print, true, shared));
    middlewares.use(createCacheStaticMiddleware("/ddbg-assets-plus", extras, true, shared));
    middlewares.use(
      createCacheStaticMiddleware("/hero-skill-icons", icons, true, {
        ...shared,
        verifiedIcons,
        preferIconDirectory: !!process.env.DDBG_HERO_SKILL_ICON_ROOT,
      }),
    );
  }

  return {
    name: "ddbg-card-art-cache",
    configureServer(server) {
      mount(server.middlewares, false);
    },
    configurePreviewServer(server) {
      mount(server.middlewares, true);
    },
  };
}
