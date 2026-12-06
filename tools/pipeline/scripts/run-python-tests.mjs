#!/usr/bin/env node
/**
 * 跨平台运行 tools/pipeline/print-card-art Python 单元测试。
 * 依次探测 python3 / python / py -3，避免 Windows 缺少 python3 命令时直接报 ENOENT。
 */
import { spawnSync } from "node:child_process";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const pipelineDir = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const unittestArgs = [
  "-m",
  "unittest",
  "discover",
  "-s",
  "print-card-art/tests",
  "-p",
  "test_*.py",
];

const candidates = [
  { command: "python3", prefix: [] },
  { command: "python", prefix: [] },
  ...(process.platform === "win32" ? [{ command: "py", prefix: ["-3"] }] : []),
];

for (const candidate of candidates) {
  const probe = spawnSync(candidate.command, [...candidate.prefix, "--version"], {
    cwd: pipelineDir,
    stdio: "pipe",
    encoding: "utf8",
  });
  if (probe.status !== 0) continue;
  const run = spawnSync(candidate.command, [...candidate.prefix, ...unittestArgs], {
    cwd: pipelineDir,
    stdio: "inherit",
  });
  process.exit(run.status ?? 1);
}

console.error(
  "未找到可用的 Python 3 解释器（已尝试 python3 / python" +
    (process.platform === "win32" ? " / py -3" : "") +
    "）；请安装 Python 3 后再运行 test:print-card-art。",
);
process.exit(1);
