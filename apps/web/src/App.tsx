import { lazy, Suspense } from "react";

const TabletopView = lazy(() =>
  import("./tabletop").then((mod) => ({ default: mod.TabletopView })),
);
const BattleSandbox = lazy(() => import("./battle/battle-sandbox"));
const DungeonSandbox = lazy(() =>
  import("./dungeon-sandbox/dungeon-sandbox").then((mod) => ({ default: mod.DungeonSandbox })),
);
const DungeonQuest = lazy(() =>
  import("./dungeon-sandbox/quest-setup/dungeon-quest").then((mod) => ({
    default: mod.DungeonQuest,
  })),
);

export function App() {
  const params = new URLSearchParams(window.location.search);
  const view =
    params.get("view") === "tabletop" ? (
      <TabletopView />
    ) : params.get("view") === "battle" || params.get("phase") === "2" ? (
      <BattleSandbox />
    ) : params.get("view") === "quest-sandbox" ? (
      <DungeonQuest sandbox />
    ) : params.get("phase") === "3" && params.get("play") === "1" ? (
      <DungeonQuest />
    ) : params.get("phase") === "3" ? (
      <DungeonSandbox />
    ) : (
      <DungeonQuest />
    );
  return <Suspense fallback={<main className="panel">加载中…</main>}>{view}</Suspense>;
}
