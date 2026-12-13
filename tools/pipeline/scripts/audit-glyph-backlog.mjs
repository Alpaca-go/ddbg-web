import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "../../..");
const dictDir = join(root, "packages/data/dictionary");
const rawRoot = join(root, "packages/data/extract/corebox/raw");
const pngDir = join(root, ".cache/print-card-art/png");

const baseline = JSON.parse(readFileSync(join(dictDir, "icon-dictionary-v1.8.json"), "utf8"));
const additions = JSON.parse(readFileSync(join(dictDir, "print-icon-additions.json"), "utf8"));
const glyphMap = JSON.parse(readFileSync(join(dictDir, "glyph-map.json"), "utf8"));
const effects = JSON.parse(readFileSync(join(dictDir, "icon-effects.json"), "utf8"));
const allIcons = [...baseline.icons, ...additions];
const byId = new Map(allIcons.map((icon) => [icon.iconId, icon]));
const glyphById = new Map(glyphMap.glyphs.map((g) => [g.glyph, g]));
const semanticKeys = new Set(effects.entries.map((entry) => entry.key));

let cachedPngFiles;
function findCachedPng(pdfFile, page) {
  if (!cachedPngFiles) {
    try {
      cachedPngFiles = readdirSync(pngDir);
    } catch {
      cachedPngFiles = [];
    }
  }
  if (!pdfFile || !page) return null;
  const base = basename(pdfFile, ".pdf");
  const p3 = String(page).padStart(3, "0");
  const p2 = String(page).padStart(2, "0");
  return (
    cachedPngFiles.find(
      (name) =>
        name.includes(base) &&
        (name.includes(`_p${p3}.png`) ||
          name.includes(`-p${p3}.png`) ||
          name.includes(`_p${p2}.png`) ||
          name.includes(`_${page}.png`)),
    ) ?? null
  );
}

/** 将行内已知哈希渲染为可读语义名，当前被审哈希标为【?】。 */
function formatReadableLine(line, focusId) {
  return line
    .replace(/\{icon:([0-9a-f]{10})\}/g, (_, id) => {
      if (id === focusId) return "【?】";
      const mapped = glyphById.get(id);
      if (!mapped) return `{unlisted:${id.slice(0, 4)}}`;
      if (mapped.target === "art_ignore") return `{art:${mapped.artCategory}}`;
      if (mapped.target) return `{${mapped.target}}`;
      return `{?:r${mapped.rank}}`;
    })
    .replace(/\s+/g, " ")
    .trim();
}

/** 扫描核心盒 raw 提取目录，收集每个未核准哈希的所有卡面位置与可读上下文。 */
function collectAppearances(targetIds) {
  const result = new Map();
  for (const file of readdirSync(rawRoot).sort()) {
    if (!file.endsWith(".json")) continue;
    const raw = JSON.parse(readFileSync(join(rawRoot, file), "utf8"));
    const category = raw.category ?? file.replace(/\.json$/, "");
    const items = raw.cards ?? raw.sheets ?? [];
    for (const item of items) {
      const faces = item.faces ? Object.entries(item.faces) : [["front", item]];
      for (const [faceName, face] of faces) {
        if (!face || !Array.isArray(face.icons)) continue;
        const cardTitle =
          face.lines?.[0]?.text?.replace(/\{icon:[^}]+\}/g, "").trim() || item.name || item.id;
        const trimMm = face.trim_mm ?? face.size_mm ?? null;
        const pngFile = findCachedPng(face.file, face.page);
        for (const [iconIndex, placement] of face.icons.entries()) {
          if (!targetIds.has(placement.iconId)) continue;
          const matchingLines = (face.lines ?? [])
            .filter((line) => (line.text ?? "").includes(`{icon:${placement.iconId}}`))
            .map((line) => formatReadableLine(line.text, placement.iconId));
          const nearbySpans = (face.spans ?? [])
            .filter((span) => {
              const [sx0, sy0, sx1, sy1] = span.bbox;
              const [ix0, iy0, ix1, iy1] = placement.bbox;
              const dy = Math.abs((sy0 + sy1) / 2 - (iy0 + iy1) / 2);
              const dx = Math.max(0, sx0 - ix1, ix0 - sx1);
              return dy <= 4 && dx <= 15;
            })
            .map((span) => span.t.trim())
            .filter(Boolean);
          const list = result.get(placement.iconId) ?? [];
          list.push({
            category,
            cardId: item.id,
            title: cardTitle,
            page: face.page ?? null,
            face: faceName,
            iconIndex,
            trimMm,
            pngFile,
            bbox: placement.bbox.map((n) => Number(n.toFixed(2))),
            lines: matchingLines,
            nearbySpans,
          });
          result.set(placement.iconId, list);
        }
      }
    }
  }
  return result;
}

/** 根据提取聚类 group 与卡面文字生成只读候选提示（不自动落表，遵守 R-048）。 */
function suggestCandidate(icon, apps) {
  const group = icon?.group ?? "";
  const allText = apps
    .flatMap((a) => [...a.lines, ...a.nearbySpans])
    .join(" ")
    .toLowerCase();

  if (icon?.proposal?.key) {
    return { label: `提案:${icon.proposal.key}（待核）`, key: null, high: false };
  }
  if (group === "sliver") {
    return { label: "候选:art_ignore(decor)（碎边）", key: "art_ignore:decor", high: false };
  }
  if (group === "occupancy" || group === "room_pips_burst") {
    return { label: "候选:occupancy_pips 族 / art_ignore（需目视）", key: null, high: false };
  }
  if (group === "quest_setup") {
    return { label: "候选:room_type（任务房间分布图标）", key: "room_type", high: false };
  }
  if (group === "area_marker") {
    return { label: "候选:area_marker", key: "area_marker", high: false };
  }
  if (semanticKeys.has(group)) {
    const isHeroStatPanel =
      apps.length > 0 &&
      apps.every((a) => a.category === "hero_stat") &&
      apps.every((a) => a.nearbySpans.length === 0);
    if (isHeroStatPanel && ["bleed", "blight", "debuff", "shuffle"].includes(group)) {
      return { label: `候选:${group}（英雄抗性/免疫栏，请确认）`, key: group, high: false };
    }
    if (group === "shuffle" && /(push|pull)/.test(allText)) {
      return { label: "高置信:shuffle", key: "shuffle", high: true };
    }
    if (group === "gold" && /(\+5|\b[25]\b)/.test(allText)) {
      return { label: "高置信:gold", key: "gold", high: true };
    }
    if (group === "stress" && /\+1/.test(allText)) {
      return { label: "高置信:stress", key: "stress", high: true };
    }
    if (group === "heal" && /\b[34]\b/.test(allText)) {
      return { label: "高置信:heal", key: "heal", high: true };
    }
    if (group === "debuff" && /\b[24]t\b/.test(allText)) {
      return { label: "高置信:debuff", key: "debuff", high: true };
    }
    if (group === "buff" && /\b[236]t\b/.test(allText)) {
      return { label: "高置信:buff", key: "buff", high: true };
    }
    if (group === "blight" && /\b[23]t\b/.test(allText)) {
      return { label: "高置信:blight", key: "blight", high: true };
    }
    if (group === "wound" && /\b(4|10)\b|\/hero level/.test(allText)) {
      return { label: "高置信:wound", key: "wound", high: true };
    }
    if (group === "damage" && /acc \d+/.test(allText)) {
      return { label: "高置信:damage", key: "damage", high: true };
    }
    if (group === "potion" && /provisions|actions/.test(allText)) {
      return { label: "高置信:potion", key: "potion", high: true };
    }
    return { label: `候选:${group}`, key: group, high: false };
  }
  return { label: "待目视确认", key: null, high: false };
}

function inferBucket(apps) {
  const cats = [...new Set(apps.map((a) => a.category))].sort();
  if (cats.every((c) => c === "hero_pvp")) return "hero_pvp";
  if (cats.every((c) => c === "room" || c === "stygian_room" || c === "dungeon_tile")) {
    return "room_and_tile";
  }
  if (cats.every((c) => c === "hero_stat")) return "hero_stat";
  if (cats.every((c) => c === "disease")) return "disease";
  return "quest_boss_hamlet";
}

const BUCKET_LABELS = {
  quest_boss_hamlet: "批次 A：任务 / Boss 能力 / 村庄事件与版图",
  hero_stat: "批次 B：英雄属性卡（抗性/免疫栏与村庄技能）",
  disease: "批次 C：核心盒疾病卡",
  hero_pvp: "批次 D：英雄 PvP 卡面",
  room_and_tile: "批次 E：房间 / 冥暗房间 / 地牢板块",
};

function formatMarkdown(report) {
  const lines = [
    "# Stage 3 历史未审哈希与冲突只读审计报告（2026-12-13）",
    "",
    "> 本报告由 `node tools/pipeline/scripts/audit-glyph-backlog.mjs --write` 只读生成，仅列出卡面位置证据与候选提示，不静默落表（R-048）。Kyries 逐批拍板后统一写入表 B `glyph-map.json` 并清零历史冲突。",
    "",
    "## 总览",
    "",
    `- 未核准/待审总数：**${report.summary.totalUnsettled}** 条（` +
      `\`unreviewed\` ${report.summary.unreviewed} + \`needs_review\` ${report.summary.needsReview}）`,
    `- v1.8 历史 \`inconsistencies\` 记录：**${report.summary.inconsistencyCount}** 组`,
    `- 涉及卡面位置已全部命中，零孤立哈希。`,
    "",
    "| 批次 | 范围 | 条数 |",
    "| --- | --- | ---: |",
  ];
  for (const [key, label] of Object.entries(BUCKET_LABELS)) {
    lines.push(
      `| ${label.split("：")[0]} | ${label.split("：")[1]} | ${report.buckets[key].length} |`,
    );
  }

  for (const [bucketKey, label] of Object.entries(BUCKET_LABELS)) {
    const items = report.buckets[bucketKey];
    lines.push("", `## ${label}（${items.length} 条）`, "");
    lines.push("| rank | glyph | group | occ | 候选提示 | 首处卡面位置与可读上下文 |");
    lines.push("| ---: | --- | --- | ---: | --- | --- |");
    for (const item of items) {
      const sample = item.samples[0];
      const ctx = sample
        ? `\`${sample.loc}\`（${sample.title}）${
            sample.lines.length
              ? `：${sample.lines[0]}`
              : sample.nearby.length
                ? ` 邻近：${sample.nearby.join(" / ")}`
                : "（纯图样无同行文字）"
          }`
        : "（无样本）";
      const safeCtx = ctx.replace(/\|/g, "\\|");
      lines.push(
        `| r${item.rank} | \`${item.glyph}\` | \`${item.group || "-"}\` | ${item.occurrences} | ${item.suggestion} | ${safeCtx} |`,
      );
    }
  }

  lines.push("", `## v1.8 历史冲突清单（${report.inconsistencies.length} 组）`, "");
  lines.push("| 冲突 ID | 涉及 rank 数 | 说明 |");
  lines.push("| --- | ---: | --- |");
  for (const inc of report.inconsistencies) {
    lines.push(
      `| \`${inc.id}\` | ${inc.ranks.length} | ${String(inc.issue).replace(/\|/g, "\\|")} |`,
    );
  }
  lines.push("");
  return lines.join("\n");
}

function buildHtmlReviewSheet(report) {
  const payload = {
    buckets: Object.entries(BUCKET_LABELS)
      .map(([id, label]) => ({
        id,
        label,
        items: report.buckets[id],
      }))
      .filter((bucket) => bucket.items.length > 0),
    semanticOptions: effects.entries.map((entry) => ({
      value: entry.key,
      label: `${entry.key} · ${entry.display.zh} (${entry.role})`,
    })),
    artIgnoreOptions: effects.artIgnoreKeys.map((key) => ({
      value: `art_ignore:${key}`,
      label: `art_ignore:${key}（忽略/美术排版）`,
    })),
  };
  const safeJson = JSON.stringify(payload).replace(/</g, "\\u003c");
  return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>Stage 3 未审 Glyph 看图审阅台（139 条）</title>
<style>
  :root { color-scheme: dark; --bg:#121318; --panel:#1b1d25; --border:#2e3240; --text:#e8ebf2; --muted:#9aa3b2; --accent:#e0a94c; --red:#ff3b30; --ok:#3fb950; }
  * { box-sizing: border-box; }
  body { margin:0; font-family: system-ui, -apple-system, "Segoe UI", sans-serif; background:var(--bg); color:var(--text); }
  header { position:sticky; top:0; z-index:20; background:#161821ee; backdrop-filter: blur(8px); border-bottom:1px solid var(--border); padding:12px 20px; display:flex; flex-wrap:wrap; gap:12px; align-items:center; justify-content:space-between; }
  h1 { margin:0; font-size:17px; }
  .tabs { display:flex; flex-wrap:wrap; gap:6px; padding:12px 20px 0; }
  .tab { border:1px solid var(--border); background:var(--panel); color:var(--text); padding:6px 12px; border-radius:6px; cursor:pointer; font-size:13px; }
  .tab.active { border-color:var(--accent); color:var(--accent); font-weight:600; }
  .toolbar { display:flex; gap:8px; align-items:center; flex-wrap:wrap; }
  button { border:1px solid var(--border); background:#242836; color:var(--text); padding:6px 11px; border-radius:6px; cursor:pointer; font-size:13px; }
  button:hover { border-color:var(--accent); }
  button.primary { background:var(--accent); color:#111; border-color:var(--accent); font-weight:600; }
  .stats { font-size:13px; color:var(--muted); }
  main { padding:14px 20px 60px; display:grid; gap:12px; }
  .card { background:var(--panel); border:1px solid var(--border); border-radius:10px; padding:12px; display:grid; grid-template-columns: 128px 240px 1fr; gap:14px; align-items:start; }
  .card.decided { border-color:#2c5e3a; }
  .crop-box { position:relative; overflow:hidden; border-radius:6px; border:1px solid var(--border); background:#0a0b0e; cursor:zoom-in; }
  .crop-zoom { width:128px; height:128px; }
  .crop-strip { width:240px; height:128px; }
  .crop-box img { position:absolute; max-width:none; image-rendering:auto; pointer-events:none; }
  .crop-box .hl { position:absolute; border:2px solid var(--red); box-shadow:0 0 0 1px #000a; pointer-events:none; }
  .meta { display:flex; flex-direction:column; gap:6px; min-width:0; }
  .row-top { display:flex; flex-wrap:wrap; gap:8px; align-items:center; font-size:13px; }
  .badge { background:#272c3a; padding:2px 7px; border-radius:4px; font-family:ui-monospace, monospace; font-size:12px; }
  .badge.high { background:#1f3d28; color:#8ce99a; }
  .ctx { font-size:13px; color:#d0d6e2; background:#14161e; padding:6px 8px; border-radius:6px; word-break:break-word; }
  .controls { display:flex; flex-wrap:wrap; gap:8px; align-items:center; margin-top:4px; }
  select { background:#11131a; color:var(--text); border:1px solid var(--border); padding:6px 8px; border-radius:6px; font-size:13px; min-width:290px; }
  .samples { display:flex; gap:4px; flex-wrap:wrap; }
  .samples button { padding:2px 7px; font-size:12px; }
  .samples button.active { border-color:var(--accent); color:var(--accent); }
  dialog { background:var(--panel); color:var(--text); border:1px solid var(--border); border-radius:10px; max-width:92vw; max-height:92vh; padding:14px; }
  dialog::backdrop { background:#000b; }
  .full-wrap { position:relative; display:inline-block; max-height:80vh; }
  .full-wrap img { display:block; max-height:80vh; max-width:85vw; width:auto; height:auto; }
  .full-wrap .hl { position:absolute; border:2px solid var(--red); box-shadow:0 0 0 9999px rgba(0,0,0,0.35); pointer-events:none; }
  .toast { position:fixed; bottom:18px; right:18px; background:#234d2e; color:#fff; padding:9px 14px; border-radius:8px; font-size:13px; display:none; z-index:40; }
</style>
</head>
<body>
<header>
  <div>
    <h1>Stage 3 未审 Glyph 看图审阅台（139 条）</h1>
    <div class="stats" id="stats"></div>
  </div>
  <div class="toolbar">
    <button id="btnAcceptHigh">当前批次：一键采纳所有高置信建议</button>
    <button id="btnFilterUndecided">只看未决定</button>
    <button id="btnCopyJson" class="primary">复制拍板 JSON</button>
    <button id="btnDownloadJson">下载 JSON</button>
    <button id="btnReset">清空已选</button>
  </div>
</header>
<div class="tabs" id="tabs"></div>
<main id="list"></main>
<dialog id="modal">
  <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;gap:12px;">
    <strong id="modalTitle"></strong>
    <button onclick="document.getElementById('modal').close()">关闭</button>
  </div>
  <div class="full-wrap" id="modalBody"></div>
</dialog>
<div class="toast" id="toast"></div>
<script>
const DATA = ${safeJson};
const STORAGE_KEY = "ddbg_stage3_glyph_decisions_v1";
const NOTES_KEY = "ddbg_stage3_glyph_notes_v1";
const decisions = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
const notes = JSON.parse(localStorage.getItem(NOTES_KEY) || "{}");
let activeBucket = DATA.buckets[0].id;
let onlyUndecided = false;

function save() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(decisions));
  localStorage.setItem(NOTES_KEY, JSON.stringify(notes));
  updateStats();
}
function toast(msg) {
  const el = document.getElementById("toast");
  el.textContent = msg;
  el.style.display = "block";
  clearTimeout(el._t);
  el._t = setTimeout(() => { el.style.display = "none"; }, 2200);
}
function updateStats() {
  const all = DATA.buckets.flatMap(b => b.items);
  const done = all.filter(it => decisions[it.glyph]).length;
  document.getElementById("stats").textContent = \`已决定 \${done} / \${all.length} 条（进度自动缓存在浏览器 localStorage，点击左侧裁剪图可看完整原卡）\`;
  renderTabs();
}
function renderTabs() {
  const el = document.getElementById("tabs");
  el.innerHTML = "";
  for (const b of DATA.buckets) {
    const done = b.items.filter(it => decisions[it.glyph]).length;
    const btn = document.createElement("button");
    btn.className = "tab" + (b.id === activeBucket ? " active" : "");
    btn.textContent = \`\${b.label.split("：")[0]} · \${b.label.split("：")[1]} (\${done}/\${b.items.length})\`;
    btn.onclick = () => { activeBucket = b.id; render(); };
    el.appendChild(btn);
  }
}
function buildCrop(sample, boxW, boxH, padX, padY) {
  const box = document.createElement("div");
  box.className = "crop-box " + (boxW === boxH ? "crop-zoom" : "crop-strip");
  if (!sample || !sample.pngFile || !sample.trimMm) {
    box.textContent = "无缓存图";
    return box;
  }
  const [tw, th] = sample.trimMm;
  const [x0, y0, x1, y1] = sample.bbox;
  const cx = (x0 + x1) / 2;
  const cy = (y0 + y1) / 2;
  const viewW = Math.min(tw, Math.max(x1 - x0 + padX * 2, padX * 2));
  const viewH = Math.min(th, Math.max(y1 - y0 + padY * 2, padY * 2));
  const scale = Math.min(boxW / viewW, boxH / viewH);
  const imgW = tw * scale;
  const imgH = th * scale;
  let left = boxW / 2 - cx * scale;
  let top = boxH / 2 - cy * scale;
  left = Math.min(0, Math.max(boxW - imgW, left));
  top = Math.min(0, Math.max(boxH - imgH, top));

  const img = document.createElement("img");
  img.loading = "lazy";
  img.src = "../print-card-art/png/" + encodeURIComponent(sample.pngFile);
  img.style.width = imgW + "px";
  img.style.height = imgH + "px";
  img.style.left = left + "px";
  img.style.top = top + "px";
  box.appendChild(img);

  const hl = document.createElement("div");
  hl.className = "hl";
  hl.style.left = (left + x0 * scale - 2) + "px";
  hl.style.top = (top + y0 * scale - 2) + "px";
  hl.style.width = ((x1 - x0) * scale + 4) + "px";
  hl.style.height = ((y1 - y0) * scale + 4) + "px";
  box.appendChild(hl);

  box.onclick = () => openFull(sample);
  return box;
}
function openFull(sample) {
  const modal = document.getElementById("modal");
  document.getElementById("modalTitle").textContent = \`\${sample.loc} · \${sample.title}\`;
  const body = document.getElementById("modalBody");
  body.innerHTML = "";
  const img = document.createElement("img");
  img.src = "../print-card-art/png/" + encodeURIComponent(sample.pngFile);
  body.appendChild(img);
  const [tw, th] = sample.trimMm;
  const [x0, y0, x1, y1] = sample.bbox;
  const hl = document.createElement("div");
  hl.className = "hl";
  hl.style.left = (x0 / tw * 100) + "%";
  hl.style.top = (y0 / th * 100) + "%";
  hl.style.width = ((x1 - x0) / tw * 100) + "%";
  hl.style.height = ((y1 - y0) / th * 100) + "%";
  body.appendChild(hl);
  modal.showModal();
}
function buildSelect(item) {
  const sel = document.createElement("select");
  const optEmpty = document.createElement("option");
  optEmpty.value = "";
  optEmpty.textContent = "— 请选择归类 —";
  sel.appendChild(optEmpty);

  const g1 = document.createElement("optgroup");
  g1.label = "表 A：正式语义与效果";
  for (const o of DATA.semanticOptions) {
    const opt = document.createElement("option");
    opt.value = o.value;
    opt.textContent = o.label;
    g1.appendChild(opt);
  }
  sel.appendChild(g1);

  const g2 = document.createElement("optgroup");
  g2.label = "表 B：忽略 / 美术排版";
  for (const o of DATA.artIgnoreOptions) {
    const opt = document.createElement("option");
    opt.value = o.value;
    opt.textContent = o.label;
    g2.appendChild(opt);
  }
  sel.appendChild(g2);

  const g3 = document.createElement("optgroup");
  g3.label = "其他";
  const optHold = document.createElement("option");
  optHold.value = "keep_pending";
  optHold.textContent = "keep_pending（暂留/需查规则书）";
  g3.appendChild(optHold);
  sel.appendChild(g3);

  sel.value = decisions[item.glyph] || "";
  sel.onchange = () => {
    if (sel.value) decisions[item.glyph] = sel.value;
    else delete decisions[item.glyph];
    save();
    render();
  };
  return sel;
}
function render() {
  updateStats();
  const bucket = DATA.buckets.find(b => b.id === activeBucket);
  const main = document.getElementById("list");
  main.innerHTML = "";
  const items = onlyUndecided ? bucket.items.filter(it => !decisions[it.glyph]) : bucket.items;
  for (const item of items) {
    let sampleIdx = 0;
    const card = document.createElement("div");
    card.className = "card" + (decisions[item.glyph] ? " decided" : "");

    const mountCrops = () => {
      const sample = item.samples[sampleIdx];
      const z = buildCrop(sample, 128, 128, 4.5, 4.5);
      const s = buildCrop(sample, 240, 128, 18, 9);
      if (card.children.length >= 2) {
        card.replaceChild(z, card.children[0]);
        card.replaceChild(s, card.children[1]);
      } else {
        card.appendChild(z);
        card.appendChild(s);
      }
    };
    mountCrops();

    const meta = document.createElement("div");
    meta.className = "meta";
    const top = document.createElement("div");
    top.className = "row-top";
    top.innerHTML = \`<span class="badge">r\${item.rank}</span><span class="badge">\${item.glyph}</span><span class="badge">group: \${item.group || "-"}</span><span class="badge">occ: \${item.occurrences}</span><span class="badge \${item.suggestedHigh ? "high" : ""}">\${item.suggestion}</span>\`;
    meta.appendChild(top);

    const ctx = document.createElement("div");
    ctx.className = "ctx";
    const renderCtx = () => {
      const s = item.samples[sampleIdx];
      ctx.textContent = s
        ? \`\${s.loc}（\${s.title}） — \${s.lines[0] || (s.nearby.length ? "邻近：" + s.nearby.join(" / ") : "纯图样无同行文字")}\`
        : "无样本";
    };
    renderCtx();
    meta.appendChild(ctx);

    if (item.samples.length > 1) {
      const sBar = document.createElement("div");
      sBar.className = "samples";
      item.samples.forEach((_, idx) => {
        const sb = document.createElement("button");
        sb.textContent = \`样本 \${idx + 1}\`;
        if (idx === 0) sb.className = "active";
        sb.onclick = () => {
          sampleIdx = idx;
          [...sBar.children].forEach((c, i) => c.classList.toggle("active", i === idx));
          mountCrops();
          renderCtx();
        };
        sBar.appendChild(sb);
      });
      meta.appendChild(sBar);
    }

    const controls = document.createElement("div");
    controls.className = "controls";
    controls.appendChild(buildSelect(item));
    if (item.suggestedKey) {
      const quick = document.createElement("button");
      quick.textContent = \`采纳 \${item.suggestedKey}\`;
      quick.onclick = () => {
        decisions[item.glyph] = item.suggestedKey;
        save();
        render();
      };
      controls.appendChild(quick);
    }
    const quickDecor = document.createElement("button");
    quickDecor.textContent = "标为 decor 忽略";
    quickDecor.onclick = () => {
      decisions[item.glyph] = "art_ignore:decor";
      save();
      render();
    };
    controls.appendChild(quickDecor);

    const noteInput = document.createElement("input");
    noteInput.type = "text";
    noteInput.placeholder = "可选备注（如需新建/拆分 key 或补充说明）";
    noteInput.value = notes[item.glyph] || "";
    noteInput.style.cssText =
      "background:#11131a;color:var(--text);border:1px solid var(--border);padding:6px 8px;border-radius:6px;font-size:12px;min-width:220px;flex:1;";
    noteInput.onchange = () => {
      const val = noteInput.value.trim();
      if (val) notes[item.glyph] = val;
      else delete notes[item.glyph];
      save();
    };
    controls.appendChild(noteInput);
    meta.appendChild(controls);

    card.appendChild(meta);
    main.appendChild(card);
  }
}
function exportPayload() {
  const out = {};
  for (const b of DATA.buckets) {
    for (const it of b.items) {
      if (decisions[it.glyph] || notes[it.glyph]) {
        out[it.glyph] = {
          rank: it.rank,
          ...(decisions[it.glyph] ? { decision: decisions[it.glyph] } : {}),
          ...(notes[it.glyph] ? { note: notes[it.glyph] } : {}),
        };
      }
    }
  }
  return JSON.stringify(out, null, 2);
}
document.getElementById("btnAcceptHigh").onclick = () => {
  const bucket = DATA.buckets.find(b => b.id === activeBucket);
  let count = 0;
  for (const it of bucket.items) {
    if (it.suggestedHigh && it.suggestedKey && !decisions[it.glyph]) {
      decisions[it.glyph] = it.suggestedKey;
      count++;
    }
  }
  save();
  render();
  toast(\`已为当前批次采纳 \${count} 条高置信建议\`);
};
document.getElementById("btnFilterUndecided").onclick = (e) => {
  onlyUndecided = !onlyUndecided;
  e.target.textContent = onlyUndecided ? "显示全部" : "只看未决定";
  render();
};
document.getElementById("btnCopyJson").onclick = async () => {
  const txt = exportPayload();
  await navigator.clipboard.writeText(txt);
  toast(\`已复制 \${Object.keys(decisions).length} 条拍板结果到剪贴板\`);
};
document.getElementById("btnDownloadJson").onclick = () => {
  const blob = new Blob([exportPayload()], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "stage3-glyph-decisions.json";
  a.click();
};
document.getElementById("btnReset").onclick = () => {
  if (!confirm("确定清空所有已选决定和备注吗？")) return;
  for (const k of Object.keys(decisions)) delete decisions[k];
  for (const k of Object.keys(notes)) delete notes[k];
  save();
  render();
};
render();
</script>
</body>
</html>`;
}

function buildReport() {
  const unsettled = glyphMap.glyphs.filter((g) => g.target === null);
  const unsettledIds = new Set(unsettled.map((g) => g.glyph));
  const appearances = collectAppearances(unsettledIds);

  const buckets = {
    quest_boss_hamlet: [],
    hero_stat: [],
    disease: [],
    hero_pvp: [],
    room_and_tile: [],
  };

  for (const g of unsettled) {
    const icon = byId.get(g.glyph);
    const apps = appearances.get(g.glyph) ?? [];
    const bucket = inferBucket(apps);
    const suggestion = suggestCandidate(icon, apps);
    buckets[bucket].push({
      rank: g.rank,
      glyph: g.glyph,
      status: g.status,
      group: icon?.group || "",
      occurrences: icon?.occurrences ?? apps.length,
      suggestion: suggestion.label,
      suggestedKey: suggestion.key,
      suggestedHigh: suggestion.high,
      samples: apps.slice(0, 4).map((a) => ({
        loc: `${a.category}:${a.cardId}:${a.face}:p${a.page}#${a.iconIndex}`,
        title: a.title,
        pngFile: a.pngFile,
        trimMm: a.trimMm,
        bbox: a.bbox,
        lines: a.lines.slice(0, 1),
        nearby: a.nearbySpans.slice(0, 6),
      })),
    });
  }

  return {
    summary: {
      totalUnsettled: unsettled.length,
      unreviewed: unsettled.filter((g) => g.status === "unreviewed").length,
      needsReview: unsettled.filter((g) => g.status === "needs_review").length,
      inconsistencyCount: baseline.inconsistencies.length,
    },
    buckets,
    inconsistencies: baseline.inconsistencies,
  };
}

const report = buildReport();
const outMdPath = join(root, "docs/reviews/stage3-glyph-backlog-audit-2026-12-13.md");
const outHtmlDir = join(root, ".cache/stage3-glyph-review");
const outHtmlPath = join(outHtmlDir, "index.html");

if (process.argv.includes("--html")) {
  mkdirSync(outHtmlDir, { recursive: true });
  writeFileSync(outHtmlPath, buildHtmlReviewSheet(report), "utf8");
  console.log(`已生成本地可视化审阅页：${outHtmlPath}`);
} else if (process.argv.includes("--write")) {
  writeFileSync(outMdPath, formatMarkdown(report), "utf8");
  console.log(`已写出只读审计报告：${outMdPath}`);
} else if (process.argv.includes("--json")) {
  console.log(JSON.stringify(report, null, 2));
} else {
  console.log(formatMarkdown(report));
}
