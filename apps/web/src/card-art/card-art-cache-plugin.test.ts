import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { EventEmitter } from "node:events";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { IncomingMessage, ServerResponse } from "node:http";
import { createCacheStaticMiddleware, resolvePrintCacheRoot } from "../../card-art-cache-plugin";
import { campaignSkillFiles, variantPath } from "../../campaign-art";
import printSkills from "./hero-skill-print-art-map.json";
import { heroSkillIconRelPath } from "./resolve-hero-skill-icon-art";
import { readArtSources } from "./private-art";

function invokeMiddleware(
  middleware: ReturnType<typeof createCacheStaticMiddleware>,
  url: string,
  requestHeaders: Record<string, string> = {},
): Promise<{
  statusCode: number;
  body: string;
  contentType: string | undefined;
  nextCalled: boolean;
  headers: Map<string, string>;
}> {
  return new Promise((resolve) => {
    const chunks: Buffer[] = [];
    const headers = new Map<string, string>();
    let nextCalled = false;
    const emitter = new EventEmitter();
    const res = Object.assign(emitter, {
      statusCode: 200,
      headersSent: false,
      setHeader(name: string, value: string) {
        headers.set(name.toLowerCase(), String(value));
      },
      write(chunk: Buffer | string) {
        chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
        return true;
      },
      end(chunk?: Buffer | string) {
        if (chunk !== undefined) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
        resolve({
          headers,
          statusCode: res.statusCode,
          body: Buffer.concat(chunks).toString("utf8"),
          contentType: headers.get("content-type"),
          nextCalled,
        });
      },
    });
    const req = { url, headers: requestHeaders } as IncomingMessage;
    middleware(req, res as unknown as ServerResponse, () => {
      nextCalled = true;
      resolve({
        statusCode: res.statusCode,
        body: "",
        contentType: undefined,
        nextCalled,
        headers,
      });
    });
  });
}

describe("cardArtCachePlugin static cache middleware", () => {
  let rootDir = "";

  beforeAll(() => {
    rootDir = mkdtempSync(join(tmpdir(), "ddbg-art-cache-"));
    mkdirSync(join(rootDir, "sub"), { recursive: true });
    writeFileSync(join(rootDir, "sub/card.png"), "PNGDATA");
  });

  afterAll(() => {
    if (rootDir) rmSync(rootDir, { recursive: true, force: true });
  });

  it("技能别名覆盖已核对的 17 名英雄，非牌序编号、连字符与双空格不会错配", () => {
    const cards = printSkills.cards.filter(
      (entry) => entry.level === 1 && entry.hero !== "SHIELDBREAKER",
    );
    const base = join(rootDir, "01_英雄与角色");
    const ordinals = ["one", "two", "three", "four", "five", "six", "seven"];
    for (const name of new Set(cards.map((c) => c.hero))) {
      const dir = name.toLowerCase().replace(/[- ]/g, "_");
      const path = join(base, dir);
      mkdirSync(path, { recursive: true });
      const filenames =
        dir === "crusader"
          ? cards
              .filter((card) => card.hero === name)
              .map((c) => c.name.toLowerCase().replace("zealous accusation", "zealous  accusation"))
          : ordinals.map((n) => "ability." + n);
      for (const source of filenames) writeFileSync(join(path, dir + "." + source + ".png"), "PNG");
    }
    writeFileSync(join(base, "crusader", "crusader.other.png"), "private");
    const files = campaignSkillFiles(rootDir);
    expect([...files.keys()].sort()).toEqual(
      cards.map((c) => heroSkillIconRelPath(c.hero, c.name)).sort(),
    );
    for (const [hero, skill, slot] of [
      ["VESTAL", "Mace Bash", "two"],
      ["JESTER", "Slice Off", "five"],
      ["ABOMINATION", "Transform to Beast", "one"],
      ["LEPER", "Solemnity", "five"],
      ["MAN-AT-ARMS", "Command", "six"],
    ] as const) {
      const dir = hero.toLowerCase().replace(/[- ]/g, "_");
      expect(files.get(heroSkillIconRelPath(hero, skill))).toBe(
        join(base, dir, dir + ".ability." + slot + ".png"),
      );
    }
  });

  it("卡面比对过的图标优先于旧目录的错名图，显式指定的图标库仍有优先权", async () => {
    const key = "vestal/vestal.mace_bash.png";
    mkdirSync(join(rootDir, "vestal"), { recursive: true });
    writeFileSync(join(rootDir, key), "book");
    const file = join(rootDir, "known-mace.png");
    writeFileSync(file, "mace");
    const direct = (preferIconDirectory: boolean) =>
      createCacheStaticMiddleware("/hero-skill-icons", rootDir, true, {
        verifiedIcons: new Map([[key, file]]),
        preferIconDirectory,
      });
    const url = "/hero-skill-icons/" + key;
    expect((await invokeMiddleware(direct(false), url)).body).toBe("mace");
    expect((await invokeMiddleware(direct(true), url)).body).toBe("book");
  });

  it("指定目录失效时使用仓库私有缓存，仍优先使用有效的指定目录", () => {
    const local = join(rootDir, ".cache/print-card-art");
    const configured = join(rootDir, "external");
    expect(resolvePrintCacheRoot(rootDir, configured)).toBe(configured);
    mkdirSync(local, { recursive: true });
    expect(resolvePrintCacheRoot(rootDir, configured)).toBe(local);
    expect(resolvePrintCacheRoot(rootDir, join(rootDir, "sub/card.png"))).toBe(local);
    mkdirSync(configured);
    expect(resolvePrintCacheRoot(rootDir, configured)).toBe(configured);
  });

  it("rejects malformed URI encoding, traversal, null bytes, and directory paths", async () => {
    const mw = createCacheStaticMiddleware("/print-card-art", rootDir, true);

    expect((await invokeMiddleware(mw, "/other/card.png")).nextCalled).toBe(true);
    expect((await invokeMiddleware(mw, "/print-card-art/%E0%A4%A")).statusCode).toBe(400);
    expect((await invokeMiddleware(mw, "/print-card-art/../secret.png")).statusCode).toBe(400);
    expect((await invokeMiddleware(mw, "/print-card-art/sub/card.png%00.png")).statusCode).toBe(
      400,
    );
    expect((await invokeMiddleware(mw, "/print-card-art/sub")).statusCode).toBe(404);
  });

  it("serves valid cached image files with proper Content-Type", async () => {
    const mw = createCacheStaticMiddleware("/print-card-art", rootDir, true);
    const ok = await invokeMiddleware(mw, "/print-card-art/sub/card.png");
    expect(ok.statusCode).toBe(200);
    expect(ok.contentType).toBe("image/png");
    expect(ok.body).toBe("PNGDATA");
    expect(ok.headers.get("cache-control")).toBe("no-store");
  });

  it("私有别名独立授权，预览命中版本返回 304，原图变更后跳过旧缩略图", async () => {
    const aliases = new Map([["road.png", "sub/scene.png"]]);
    const source = join(rootDir, "sub/scene.png");
    writeFileSync(source, "original");
    writeFileSync(variantPath(rootDir, source, "region"), "webp");
    const mw = createCacheStaticMiddleware("/campaign-art", rootDir, false, {
      preview: true,
      thumbnails: rootDir,
      aliases,
    });
    const url = "/campaign-art/road.png?thumb=region";
    const headers = { accept: "image/webp" };
    expect((await invokeMiddleware(mw, "/campaign-art/secret.png")).statusCode).toBe(404);
    expect((await invokeMiddleware(mw, "/campaign-art/sub/scene.png")).statusCode).toBe(400);
    expect((await invokeMiddleware(mw, url)).body).toBe("original");
    const first = await invokeMiddleware(mw, url, headers);
    expect(first.body).toBe("webp");
    expect(first.contentType).toBe("image/webp");
    expect(first.headers.get("cache-control")).toBe("private, no-cache");
    const revalidate = { ...headers, "if-none-match": first.headers.get("etag")! };
    expect((await invokeMiddleware(mw, url, revalidate)).statusCode).toBe(304);
    expect((await invokeMiddleware(mw, url + "2", headers)).body).toBe("original");
    writeFileSync(source, "updated original");
    expect((await invokeMiddleware(mw, url, revalidate)).body).toBe("updated original");
  });

  it("无映射和非布尔开关不会触发本机图片加载", () => {
    expect(readArtSources("<html></html>")).toEqual({
      print: false,
      campaign: false,
      extras: false,
      icons: false,
    });
    expect(readArtSources({ print: true, extras: "true" })).toEqual({
      print: true,
      campaign: false,
      extras: false,
      icons: false,
    });
  });
});
