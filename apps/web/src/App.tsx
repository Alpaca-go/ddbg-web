import { lazy, Suspense } from "react";
import { discoverArt } from "./card-art/private-art";

const artwork = discoverArt();
async function withArtwork<T>(view: Promise<T>) {
  const [ready] = await Promise.all([view, artwork]);
  return ready;
}

const TabletopView = lazy(() =>
  withArtwork(import("./tabletop")).then((mod) => ({ default: mod.TabletopView })),
);
const BattleSandbox = lazy(() => withArtwork(import("./battle/battle-sandbox")));
const DungeonSandbox = lazy(() =>
  withArtwork(import("./dungeon-sandbox/dungeon-sandbox")).then((mod) => ({
    default: mod.DungeonSandbox,
  })),
);
const DungeonQuest = lazy(() =>
  withArtwork(import("./dungeon-sandbox/quest-setup/dungeon-quest")).then((mod) => ({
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
