// Node 24 直接读取 Vite 使用的私有别名。只转换已知的 UI 用图，原图和 dist 不变。
import { Buffer } from "node:buffer";
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  campaignFiles,
  campaignSkillFiles,
  privateArtRoots,
  variants,
  variantPath,
} from "../../../apps/web/campaign-art.ts";

const root = fileURLToPath(new URL("../../../", import.meta.url));
const web = resolve(root, "apps/web");
const roots = privateArtRoots(root);
const jobs = new Map();
function enqueue(source, ...profiles) {
  if (!existsSync(source)) return;
  for (const name of profiles) {
    const target = variantPath(roots.thumbnails, source, name);
    if (!existsSync(target)) jobs.set(target, { source, profile: variants[name] });
  }
}

for (const [name, file] of campaignFiles) {
  const source = resolve(roots.campaign, file + ".png");
  if (["weald", "ruins", "cove", "warrens"].includes(name))
    enqueue(source, "region", "region2", "scene");
  else if (name.startsWith("keeper") || name.startsWith("inside"))
    enqueue(source, "region", "region2");
  else if (
    name.startsWith("corridor") ||
    ["road", "darkest", "hamlet", "return", "expedition"].includes(name)
  )
    enqueue(source, "scene");
  else enqueue(source, "icon");
}
for (const stance of ["aggressive", "defensive", "ranged", "support"])
  enqueue(resolve(roots.extras, "hero.position." + stance + ".png"), "icon");
for (const source of campaignSkillFiles(roots.campaign).values()) enqueue(source, "icon");
if (existsSync(roots.icons)) {
  for (const path of readdirSync(roots.icons, { recursive: true })) {
    if (/^[a-z_]+[/\\][a-z_0-9.]+\.png$/i.test(path)) enqueue(resolve(roots.icons, path), "icon");
  }
}
function printMap(name) {
  return JSON.parse(
    readFileSync(resolve(web, "src/card-art", name + "-print-art-map.json"), "utf8"),
  );
}
for (const { pngRel } of printMap("hero-standee").standees)
  enqueue(resolve(roots.print, pngRel), "figure", "figure2");
for (const { pngRel, level } of printMap("hero-skill").cards)
  if (level === 1 && pngRel) enqueue(resolve(roots.print, pngRel), "skill");
for (const { pngRel } of printMap("hero-stat").faces)
  if (pngRel) enqueue(resolve(roots.print, pngRel), "stat");

if (!jobs.size) {
  console.log("没有待转换的图片。已生成的缓存可复用，无本地素材时使用文字占位。");
} else {
  // 复用工作区浏览器的 WebP 编码器，不下载内容，不需要额外的原生依赖。
  const { chromium } = createRequire(resolve(web, "package.json"))("@playwright/test");
  mkdirSync(roots.thumbnails, { recursive: true });
  // Chromium 在 Windows 上可能在工作目录写入 debug.log。
  const executable = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE;
  const executablePath = executable ? resolve(executable) : undefined;
  process.chdir(roots.thumbnails);
  const browser = await chromium.launch(executablePath ? { executablePath } : {});
  try {
    const page = await browser.newPage();
    for (const [target, { source, profile }] of jobs) {
      const data = await page.evaluate(
        async ({ png, profile: [limit, quality] }) => {
          const image = new globalThis.Image();
          image.src = "data:image/png;base64," + png;
          await image.decode();
          const canvas = globalThis.document.createElement("canvas");
          canvas.width = Math.min(image.naturalWidth, limit);
          canvas.height = Math.round((image.naturalHeight * canvas.width) / image.naturalWidth);
          const ctx = canvas.getContext("2d");
          ctx.imageSmoothingQuality = "high";
          ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
          return canvas.toDataURL("image/webp", quality);
        },
        { png: readFileSync(source, "base64"), profile },
      );
      if (!data.startsWith("data:image/webp;base64,")) throw new Error("浏览器无法生成 WebP");
      writeFileSync(target, Buffer.from(data.split(",")[1], "base64"));
    }
    console.log(`已在 .cache/web-art 生成 ${jobs.size} 张本地缩略图。`);
  } finally {
    await browser.close();
  }
}
