import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { battleDataPlugin, normalizedCatalogPlugin } from "./battle-data-plugin";
import { cardArtCachePlugin } from "./card-art-cache-plugin";
import { campaignBundleCheck } from "./campaign-bundle-check";

const repoRoot = resolve(fileURLToPath(new URL("../..", import.meta.url)));

/** 本地开发 / preview 默认端口（根目录 `pnpm dev` 或 `npm run dev`）。 */
export const DEV_SERVER_PORT = 8080;

export default defineConfig({
  plugins: [
    normalizedCatalogPlugin(),
    battleDataPlugin(),
    cardArtCachePlugin(repoRoot),
    campaignBundleCheck(),
    react(),
    tailwindcss(),
  ],
  resolve: {
    // 直接用源码路径代替 workspace 链接，避免 node_modules 里出现第二份 engine 路径。
    alias: [
      { find: "@ddbg/engine", replacement: resolve(repoRoot, "packages/engine/src/index.ts") },
      // 只重定向裸包名，包装模块仍从官方 zod/v4 入口导入。
      { find: /^zod$/, replacement: resolve(repoRoot, "apps/web/src/shared/browser-zod.ts") },
    ],
  },
  build: {
    chunkSizeWarningLimit: 1250,
    rolldownOptions: {
      output: {
        // 冷读档时这些模块原先在同一任务内依次初始化。保留并行下载，只在页面上
        // 给输入与绘制留出机会。模块依赖方仍须等待校验完成，回放 Worker 不等待。
        footer(chunk) {
          if (!["data-common", "data-runtime", "engine-catalogs", "engine"].includes(chunk.name))
            return "";
          return 'if(typeof document !== "undefined") await (globalThis.scheduler?.yield?.() ?? new Promise(resolve => setTimeout(resolve, 0)));';
        },
        codeSplitting: {
          includeDependenciesRecursively: false,
          groups: [
            { name: "battle-catalogs", test: /virtual:battle-shared-data/ },
            // 先分出建队和规则速查共用的静态数据，避免词典随技能模块回引校验代码。
            {
              name: "muster-assets",
              test: /packages[\\/]data[\\/]dictionary[\\/]|card-art[\\/]hero-.*-print-art-map\.json/,
            },
            { name: "card-art-maps", test: /card-art[\\/].*-print-art-map\.json/ },
            { name: "data-catalogs", test: /packages[\\/]data[\\/]normalized[\\/]/ },
            { name: "zod", test: /node_modules[\\/]zod[\\/]|shared[\\/]browser-zod\.ts$/ },
            {
              name: "data-common",
              test: /packages[\\/]data[\\/]src[\\/]shared[\\/]/,
              includeDependenciesRecursively: true,
            },
            { name: "data-runtime", test: /packages[\\/]data[\\/]src[\\/]/ },
            // 顶层和战役共用的 React 错误边界跟随首屏框架，避免入口反向静态引用战役包。
            {
              name: "vendor",
              test: /node_modules|vite[\\/]preload-helper|shared[\\/]error-boundary\.tsx$/,
            },
            // 建队只需站位计算和模式常量，不能因此提前下载完整战役引擎。
            {
              name: "engine-roster",
              test: /engine[\\/]src[\\/]shared[\\/](?:hamlet[\\/]embark-roster-slots|dungeon[\\/]expedition-mode)\.ts$/,
            },
            {
              name: "engine-catalogs",
              test: /engine[\\/]src[\\/].*(?:-content|room(?:-tile)?-catalog|monster-pool|[\\/]hero-skill)\.ts$/,
              includeDependenciesRecursively: true,
            },
            { name: "engine", test: /packages[\\/]engine[\\/]src[\\/]/ },
            // 独立模块也用作 Worker 入口，不打入 React 和页面代码，不复制引擎。
            {
              name: "quest-replay",
              test: /save[\\/]quest-replay\.ts$/,
              includeDependenciesRecursively: true,
            },
            // 先归并建队依赖，再归并出征与读档共用的战役模块。
            {
              name: "muster",
              test: /quest-setup[\\/]dungeon-quest\.tsx$/,
              includeDependenciesRecursively: true,
            },
            {
              name: "campaign",
              test: /campaign-entry\.tsx$/,
              includeDependenciesRecursively: true,
            },
          ],
        },
      },
    },
  },
  server: {
    port: DEV_SERVER_PORT,
    strictPort: true,
  },
  preview: {
    port: DEV_SERVER_PORT,
    strictPort: true,
  },
});
