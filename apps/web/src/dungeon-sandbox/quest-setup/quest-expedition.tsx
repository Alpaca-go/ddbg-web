import { useState } from "react";
import { ExpeditionSummary } from "./expedition-summary";
import { createCampaignQuest, initialQuestDrawModes, drawInitialQuestOffers } from "@ddbg/engine";
import type { QuestParty, DungeonState, FormalHeroName, ContentPackId } from "@ddbg/engine";
import type { HamletQuestDrawOptionId } from "@ddbg/engine";
import {
  asQuestMapPairingQuest,
  CURRENT_WARRENS_LEVEL_ONE_QUESTS,
  formalWarrensLevelOneQuestIds,
  sandboxEmbarkQuestsForPacks,
} from "../../../../../packages/data/src/shared/quests/basic-quests";
import { pickQuestMapLayoutId } from "../../../../../packages/data/src/shared/quests/quest-map-pairing";
import type { BasicQuestId } from "../../../../../packages/data/src/shared/quests/basic-quests";
import { QuestSaveControls } from "../save/quest-save-controls";
import type { Restore } from "../save/save-mark";
import { useDungeonStore } from "../store";
import { taskSources } from "../task-sources";
import { TabletopFormalShell } from "../../tabletop/tabletop-formal-shell";
import { projectQuestSetupHeroes } from "../../tabletop/phase/project-quest-setup-heroes";
import type { FormalTools } from "../../tabletop/formal-frame";
import { ExpeditionPrepSection } from "./expedition-prep-section";

const DEFAULT_QUEST_SEED = 1;

function parseSeedInput(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const n = Number(trimmed);
  if (!Number.isSafeInteger(n) || n < 0 || n > 0xffffffff) return null;
  return n;
}

function randomQuestSeed(): number {
  if (typeof crypto !== "undefined" && typeof crypto.getRandomValues === "function") {
    const buf = new Uint32Array(1);
    crypto.getRandomValues(buf);
    return buf[0]!;
  }
  return Math.floor(Math.random() * 0x7fffffff);
}

function resolveQuestSeed(): number {
  const raw = new URLSearchParams(window.location.search).get("seed");
  if (raw === null || raw.trim() === "") return DEFAULT_QUEST_SEED;
  return parseSeedInput(raw) ?? DEFAULT_QUEST_SEED;
}

export type ExpeditionPlan = {
  questId: BasicQuestId;
  seedText: string;
  drawMode: HamletQuestDrawOptionId;
  drawnMode: HamletQuestDrawOptionId | null;
};

export function QuestExpedition({
  sandbox,
  party,
  partyNames,
  mode,
  contentPacks,
  plan,
  tools,
  onBack,
  onStart,
  restore,
}: {
  sandbox: boolean;
  party: QuestParty;
  partyNames: FormalHeroName[];
  mode: DungeonState["mode"];
  contentPacks: ContentPackId[];
  plan: ExpeditionPlan | null;
  tools: FormalTools;
  onBack: (plan: ExpeditionPlan) => void;
  onStart: () => void;
  restore: Restore;
}) {
  const beginTask = useDungeonStore((s) => s.beginTask);
  const [questId, setQuestId] = useState<BasicQuestId>(plan?.questId ?? "quest:p001");
  const [seedText, setSeedText] = useState(() => plan?.seedText ?? String(resolveQuestSeed()));
  const [error, setError] = useState("");
  const [drawMode, setDrawMode] = useState<HamletQuestDrawOptionId>(
    plan?.drawMode ?? "hamlet-quest-draw:ruins-two",
  );
  const [drawnMode, setDrawnMode] = useState<HamletQuestDrawOptionId | null>(
    plan?.drawnMode ?? null,
  );

  const warrensLevelOneQuests = contentPacks.includes("warrens")
    ? CURRENT_WARRENS_LEVEL_ONE_QUESTS
    : undefined;
  const drawModes = initialQuestDrawModes(contentPacks, warrensLevelOneQuests);
  const hasLocationOptions = drawModes.length > 0;
  const effectiveDrawMode = drawModes.some((plan) => plan.optionId === drawMode)
    ? drawMode
    : (drawModes[0]?.optionId ?? drawMode);
  const activeDrawnMode =
    drawnMode &&
    !sandbox &&
    (hasLocationOptions
      ? drawModes.some((plan) => plan.optionId === drawnMode)
      : drawnMode === "hamlet-quest-draw:ruins-two")
      ? drawnMode
      : null;
  const seed = parseSeedInput(seedText);
  const initialDraw = activeDrawnMode
    ? drawInitialQuestOffers(
        seed ?? DEFAULT_QUEST_SEED,
        contentPacks,
        activeDrawnMode,
        warrensLevelOneQuests,
      )
    : null;
  const warrensQuestIds = formalWarrensLevelOneQuestIds(warrensLevelOneQuests);
  const availableQuests = sandboxEmbarkQuestsForPacks(contentPacks).filter(
    (quest) =>
      quest.expeditionRegion !== "warrens" || warrensQuestIds.some((id) => id === quest.id),
  );
  const startQuests = initialDraw
    ? initialDraw.pendingChoice.options.map((option) =>
        availableQuests.find((q) => q.id === option.id)!,
      )
    : sandbox
      ? availableQuests
      : availableQuests.filter((q) => q.level === 1 && !("bossQuest" in q));
  const selectedQuest = startQuests.find((q) => q.id === questId) ?? startQuests[0]!;
  const setupHeroes = projectQuestSetupHeroes(party, partyNames);
  const setupSeed = seed ?? DEFAULT_QUEST_SEED;
  const setupQuest = {
    questCardId: selectedQuest.id,
    questLabel: selectedQuest.name,
    dungeonLevel: "DL I",
    locationLabel: "—",
    actLabel: "—",
    xpProgress: "—",
    layoutId: pickQuestMapLayoutId(
      asQuestMapPairingQuest(selectedQuest),
      setupSeed,
      initialDraw?.cursor ?? 0,
    ),
  };

  const embark = () => {
    setError("");
    if (!sandbox && !initialDraw) {
      setError("请先抽取首趟任务");
      return;
    }
    if (seed === null) {
      setError("战役种子必须为 0 到 4294967295 之间的整数");
      return;
    }

    try {
      const game = createCampaignQuest(
        seed,
        selectedQuest.id,
        mode,
        party,
        taskSources,
        contentPacks,
        activeDrawnMode ?? undefined,
        contentPacks.includes("weald") ? "tasks-v1" : undefined,
      );
      beginTask(game, {
        seed,
        contentPacks,
        ...(game.dungeon?.wealdHigherQuestOffers
          ? { wealdHigherQuestOffers: game.dungeon.wealdHigherQuestOffers }
          : {}),
        ...(game.dungeon?.warrensLevelOneQuests
          ? { warrensLevelOneQuests: game.dungeon.warrensLevelOneQuests }
          : {}),
        ...(activeDrawnMode ? { initialQuestDrawMode: activeDrawnMode } : {}),
        questId: selectedQuest.id,
        bossEdgeRooms: true,
        mode,
        ...(game.dungeon?.stygianRoomRules
          ? { stygianRoomRules: game.dungeon.stygianRoomRules }
          : {}),
        ...(game.dungeon?.warrensGameplayRules
          ? { warrensGameplayRules: game.dungeon.warrensGameplayRules }
          : {}),
        ...(game.dungeon?.warrensStygianRoomRules
          ? { warrensStygianRoomRules: game.dungeon.warrensStygianRoomRules }
          : {}),
        party: party.map((hero) => ({ ...hero, skillIds: [...hero.skillIds] })),
      });
      onStart();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  return (
    <TabletopFormalShell
      tools={tools}
      preEmbarkPhase="expeditionPrep"
      setupHeroes={setupHeroes}
      setupQuest={
        !sandbox && !initialDraw
          ? { questLabel: "待抽选首趟任务", questCardId: "", layoutId: "" }
          : setupQuest
      }
    >
      <ExpeditionPrepSection
        summary={
          <ExpeditionSummary
            mode={mode}
            party={party}
            partyNames={partyNames}
            contentPacks={contentPacks}
          />
        }
        quests={startQuests}
        questId={selectedQuest.id}
        awaitingDraw={!sandbox && !initialDraw}
        drawControls={
          sandbox ? (
            <p>自由选关 · 跳过首趟抽选，可直接测试首领任务。</p>
          ) : hasLocationOptions ? (
            <fieldset className="draw-mode-options">
              <legend>首趟任务抽选</legend>
              <label>
                首趟任务抽法
                <select
                  aria-label="首趟任务抽法"
                  value={effectiveDrawMode}
                  disabled={activeDrawnMode !== null || seed === null}
                  onChange={(event) => setDrawMode(event.target.value as HamletQuestDrawOptionId)}
                >
                  {drawModes.map((plan) => (
                    <option key={plan.optionId} value={plan.optionId}>
                      {plan.label}
                    </option>
                  ))}
                </select>
              </label>
              <button
                type="button"
                className="quest-draw-action"
                disabled={activeDrawnMode !== null || seed === null}
                onClick={() => setDrawnMode(effectiveDrawMode)}
              >
                抽取首趟任务
              </button>
              {!initialDraw && <p>抽取后，本次抽法将锁定。</p>}
            </fieldset>
          ) : (
            <fieldset>
              <legend>首趟任务抽选（规则书 2 选 1）</legend>
              <button
                type="button"
                className="quest-draw-action"
                disabled={activeDrawnMode !== null || seed === null}
                onClick={() => setDrawnMode("hamlet-quest-draw:ruins-two")}
              >
                抽取首趟任务
              </button>
              {!initialDraw && <p>从遗迹任务堆抽取。进入地牢后，未选中的任务将永久弃置。</p>}
            </fieldset>
          )
        }
        seedControls={
          <fieldset>
            <legend>战役随机种子</legend>
            <label>
              种子
              <input
                type="number"
                min={0}
                max={4294967295}
                step={1}
                aria-label="战役随机种子"
                value={seedText}
                onChange={(event) => {
                  setDrawnMode(null);
                  setSeedText(event.target.value);
                }}
              />
            </label>
            <button
              type="button"
              onClick={() => {
                setDrawnMode(null);
                setSeedText(String(randomQuestSeed()));
              }}
            >
              随机种子
            </button>
            {activeDrawnMode && <p>更改种子后需重新抽取任务。</p>}
            <a href={sandbox ? "/" : "/?view=quest-sandbox"}>
              {sandbox ? "返回正式战役" : "自由选关（另起测试队伍）"}
            </a>
          </fieldset>
        }
        onQuestIdChange={setQuestId}
        onBack={() => onBack({ questId, seedText, drawMode, drawnMode })}
        onEmbark={embark}
        error={seed === null ? "战役种子必须为 0 到 4294967295 之间的整数" : error}
        canEmbark={seed !== null}
      />
      <QuestSaveControls restore={restore} />
    </TabletopFormalShell>
  );
}
