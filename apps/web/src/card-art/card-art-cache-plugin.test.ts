import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { EventEmitter } from "node:events";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { IncomingMessage, ServerResponse } from "node:http";
import { createCacheStaticMiddleware, resolvePrintCacheRoot } from "../../card-art-cache-plugin";

function invokeMiddleware(
  middleware: ReturnType<typeof createCacheStaticMiddleware>,
  url: string,
): Promise<{
  statusCode: number;
  body: string;
  contentType: string | undefined;
  nextCalled: boolean;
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
          statusCode: res.statusCode,
          body: Buffer.concat(chunks).toString("utf8"),
          contentType: headers.get("content-type"),
          nextCalled,
        });
      },
    });
    const req = { url } as IncomingMessage;
    middleware(req, res as unknown as ServerResponse, () => {
      nextCalled = true;
      resolve({ statusCode: res.statusCode, body: "", contentType: undefined, nextCalled });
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
  });
});
