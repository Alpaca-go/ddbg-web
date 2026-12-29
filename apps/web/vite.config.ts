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
            {
              name: "card-art-maps",
              test: /apps[\\/]web[\\/]src[\\/]card-art[\\/].*-print-art-map\.json/,
            },
            { name: "data-core", test: /packages[\\/]data[\\/]normalized[\\/]corebox/ },
            {
              name: "data-weald",
              test: /packages[\\/]data[\\/]normalized[\\/]extension[\\/]weald/,
            },
            { name: "data-cove", test: /packages[\\/]data[\\/]normalized[\\/]extension[\\/]cove/ },
            {
              name: "data-warrens",
              test: /packages[\\/]data[\\/]normalized[\\/]extension[\\/]warrens/,
            },
            { name: "data-runtime", test: /packages[\\/]data[\\/](?:src|dictionary)[\\/]/ },
            { name: "vendor", test: /node_modules/ },
            // 战斗、村庄与地点注册相互依赖，整组打包，避免跨分包循环初始化。
            {
              name: "engine-rules",
              test: /packages[\\/]engine[\\/]src[\\/]shared[\\/]battle[\\/]battle\.ts$/,
              includeDependenciesRecursively: true,
            },
            { name: "engine", test: /packages[\\/]engine[\\/]src[\\/]/ },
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
