import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { battleDataPlugin, normalizedCatalogPlugin } from "./battle-data-plugin";
import { cardArtCachePlugin } from "./card-art-cache-plugin";

const repoRoot = resolve(fileURLToPath(new URL("../..", import.meta.url)));

/** 本地开发 / preview 默认端口（根目录 `pnpm dev` 或 `npm run dev`）。 */
export const DEV_SERVER_PORT = 8080;

export default defineConfig({
  plugins: [
    normalizedCatalogPlugin(),
    battleDataPlugin(),
    cardArtCachePlugin(repoRoot),
    react(),
    tailwindcss(),
  ],
  resolve: {
    // 直接用源码路径代替 workspace 链接，避免 node_modules 里出现第二份 engine 路径。
    alias: { "@ddbg/engine": resolve(repoRoot, "packages/engine/src/index.ts") },
  },
  build: {
    chunkSizeWarningLimit: 1250,
    rolldownOptions: {
      output: {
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
            { name: "data-runtime", test: /packages[\\/]data[\\/]src[\\/]/ },
            { name: "zod", test: /node_modules[\\/]zod[\\/]/ },
            { name: "vendor", test: /node_modules|vite[\\/]preload-helper/ },
            // 建队只需站位计算。技能及其依赖单向供主引擎调用，地点注册与战斗留在一起。
            {
              name: "engine-roster",
              test: /engine[\\/]src[\\/]shared[\\/]hamlet[\\/]embark-roster-slots\.ts$/,
            },
            {
              name: "engine-skills",
              test: /engine[\\/]src[\\/]core[\\/]heroes[\\/]hero-skill\.ts$/,
              includeDependenciesRecursively: true,
            },
            { name: "engine", test: /packages[\\/]engine[\\/]src[\\/]/ },
            // 先归并建队依赖，再归并出征与读档共用的战役模块。
            {
              name: "muster",
              test: /quest-setup[\\/]dungeon-quest\.tsx$/,
              includeDependenciesRecursively: true,
            },
            {
              name: "campaign",
              test: /(?:quest-expedition\.tsx|quest-save-runtime\.ts)$/,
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
