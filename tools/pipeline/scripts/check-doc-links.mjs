import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../../../", import.meta.url));
const docs = `${root}docs`;

const files = [
  "AGENTS.md",
  "README.md",
  "docs/README.md",
  "docs/plan.md",
  "docs/rulings.md",
  "docs/rulings-notes.md",
  "docs/data-legend.md",
  "docs/id-naming-rules.md",
  "docs/repo-layout.md",
  "docs/content-data-conventions.md",
  "docs/package-structure-standard.md",
  "docs/project-cleanup-plan.md",
  "docs/icon-semantic-dictionary.md",
  "docs/print-card-art-local.md",
  ...readdirSync(`${docs}/spec`)
    .filter((name) => name.endsWith(".md"))
    .map((name) => `docs/spec/${name}`),
  "docs/plans/weald-development-plan.md",
  "docs/plans/cove-development-plan.md",
  "docs/plans/warrens-development-plan.md",
  "docs/plans/content-icon-semantic-workflow.md",
  "docs/plans/hero-skill-effect-migration.md",
  "docs/plans/PLAN-2026-12-02-icon-semantic-v2.md",
  "tools/pipeline/README.md",
  "tools/pipeline/extract-print/README.md",
  "tools/pipeline/print-card-art/README.md",
];

const failures = [];
for (const file of files) {
  const full = resolve(root, file);
  if (!existsSync(full)) {
    failures.push(`${file}: 文件不存在`);
    continue;
  }
  const text = readFileSync(full, "utf8");
  for (const match of text.matchAll(/\]\(([^)\s]+)\)/g)) {
    const raw = match[1];
    if (/^[a-z]+:/i.test(raw) || raw.startsWith("#")) continue;
    const target = raw.split("#")[0];
    if (!target) continue;
    if (!existsSync(resolve(dirname(full), target))) failures.push(`${file}: ${raw}`);
  }
}

if (failures.length) {
  console.error("living 文档存在失效相对链接：");
  for (const failure of failures) console.error(`- ${failure}`);
  process.exitCode = 1;
} else {
  console.log("living 文档链接检查通过。");
}
