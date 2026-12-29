import { gzipSync } from "node:zlib";
import type { Plugin } from "vite";

/** 按实际产物的静态依赖计数。建队和出征入口本身是动态导入，分别作为统计起点。 */
export function campaignBundleCheck(): Plugin {
  return {
    name: "ddbg-campaign-bundle-check",
    apply: "build",
    generateBundle: {
      order: "post",
      handler(_, bundle) {
        const scripts = Object.values(bundle).filter((file) => file.type === "chunk");
        const builders = scripts.flatMap((chunk) =>
          Object.entries(chunk.modules)
            .filter(
              ([id, info]) =>
                id.includes("/packages/data/src/") &&
                id.endsWith(".build.ts") &&
                info.renderedLength > 0,
            )
            .map(([id]) => id),
        );
        if (builders.length) this.error("正式脚本不应执行数据构建器 " + builders.join("、"));
        const graph = new Map(scripts.map((chunk) => [chunk.fileName, chunk]));
        const visited = new Set<string>();
        const visiting = new Set<string>();
        function visit(name: string) {
          if (visiting.has(name))
            throw new Error(`构建脚本静态循环：${[...visiting, name].join(" → ")}`);
          if (visited.has(name)) return;
          const chunk = graph.get(name);
          if (!chunk) return;
          visiting.add(name);
          chunk.imports.forEach(visit);
          visiting.delete(name);
          visited.add(name);
        }
        const report = (phase: string) => {
          let raw = 0;
          let gzip = 0;
          for (const name of visited) {
            const code = graph.get(name)!.code;
            raw += Buffer.byteLength(code);
            gzip += gzipSync(code).length;
          }
          return `${phase} ${visited.size} 个 JS，${raw} B（gzip ${gzip} B）`;
        };
        const entry = (file: string) => {
          const chunk = scripts.find((c) => c.moduleIds.some((id) => id.endsWith("/" + file)));
          if (!chunk) throw new Error("未找到战役构建入口 " + file);
          return chunk.fileName;
        };
        visit(entry("main.tsx"));
        visit(entry("dungeon-quest.tsx"));
        const muster = report("建队");
        const campaign = entry("campaign-entry.tsx");
        if (visited.has(campaign) || visited.has(entry("shared/core/command.ts")))
          this.error("建队提前引入战役或命令引擎，请检查分包和静态依赖");
        visit(campaign);
        const prep = report("出征累计");
        graph.forEach((_, name) => visit(name));
        this.info(
          `${muster}，${prep}，共 ${graph.size} 个脚本无静态循环，运行时数据构建器 ${builders.length} 个`,
        );
      },
    },
  };
}
