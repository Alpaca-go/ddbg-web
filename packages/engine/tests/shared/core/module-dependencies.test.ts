import { globSync, readFileSync } from "node:fs";
import { dirname, join, normalize, resolve } from "node:path";
import ts from "typescript";
import { expect, it, vi } from "vitest";

/** 只看引擎内相对静态导入与转出。类型、按需加载和外部数据目录不参与模块初始化。 */
function dependencies(file: string, text: string) {
  const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest);
  const paths: string[] = [];
  for (const node of source.statements) {
    if (ts.isImportDeclaration(node)) {
      const clause = node.importClause;
      if (clause?.isTypeOnly) continue;
      const bindings = clause?.namedBindings;
      if (
        !clause?.name &&
        bindings &&
        ts.isNamedImports(bindings) &&
        bindings.elements.length &&
        bindings.elements.every((n) => n.isTypeOnly)
      )
        continue;
    } else if (ts.isExportDeclaration(node)) {
      if (node.isTypeOnly) continue;
      const bindings = node.exportClause;
      if (
        bindings &&
        ts.isNamedExports(bindings) &&
        bindings.elements.length &&
        bindings.elements.every((n) => n.isTypeOnly)
      )
        continue;
    } else continue;
    const target = node.moduleSpecifier;
    if (target && ts.isStringLiteral(target) && target.text.startsWith("."))
      paths.push(target.text);
  }
  return paths;
}

it("区分相对值依赖、纯类型、延迟加载和副作用导入", () => {
  expect(
    dependencies(
      "entry.ts",
      `
 import type { State } from "./state";
 import { type Source } from "./source";
 export type * from "./types";
 export { type Threat } from "./threat";
 import "./setup";
 export * from "./actions";
 import { type Result, move } from "./movement";
 import * as effects from "./effects";
 export { apply } from "./command";
 const lazy = () => import("./lazy");
 `,
    ),
  ).toEqual(["./setup", "./actions", "./movement", "./effects", "./command"]);
});

it("引擎各包和共享流程的静态值依赖无环", () => {
  const root = resolve(import.meta.dirname, "../../../src");
  const files = new Set(
    globSync("**/*.ts", { cwd: root })
      .filter((path) => !path.endsWith(".d.ts"))
      .map((path) => normalize(path)),
  );
  const done = new Set<string>();
  const stack: string[] = [];
  function visit(file: string) {
    if (done.has(file)) return;
    const index = stack.indexOf(file);
    if (index !== -1)
      throw new Error("引擎模块循环依赖 " + [...stack.slice(index), file].join(" → "));
    stack.push(file);
    for (const specifier of dependencies(file, readFileSync(join(root, file), "utf8"))) {
      const base = join(dirname(file), specifier).replace(/\.js$/, ".ts");
      const target = [base, base + ".ts", join(base, "index.ts")].find((p) => files.has(p));
      if (target) visit(target);
    }
    stack.pop();
    done.add(file);
  }
  expect(files.has("index.ts")).toBe(true);
  for (const file of files) visit(file);
});

it("先独立读取遭遇再进入命令流程，装配不依赖命令模块的加载副作用", async () => {
  vi.resetModules();
  const { listRegisteredEncounterPackHooks } =
    await import("../../../src/shared/core/encounter-pack-hooks");
  const { readInitiativeActor } = await import("../../../src/shared/dungeon/encounter");
  expect(listRegisteredEncounterPackHooks()).toEqual([]);
  const state = { seed: 7, notes: [] };
  expect(readInitiativeActor(state, "hero")).toBeUndefined();
  const ids = () => listRegisteredEncounterPackHooks().map((hook) => hook.packId);
  expect(ids()).toEqual(["weald", "cove", "warrens"]);
  await import("../../../src/shared/core/command");
  expect(ids()).toEqual(["weald", "cove", "warrens"]);
  expect(state).toEqual({ seed: 7, notes: [] });
});
