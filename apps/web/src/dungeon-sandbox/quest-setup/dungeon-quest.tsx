import { PartyTactics } from "./party-tactics";
import { heroTitles } from "../../shared/hero-name";
import { lazy, useState, type ReactNode } from "react";
import {
  createCampaignQuest,
  CONTENT_PACKS,
  embarkRosterSlotIndexForStance,
  initialQuestDrawModes,
  drawInitialQuestOffers,
} from "@ddbg/engine";
import type { QuestParty, DungeonState, FormalHeroName, ContentPackId } from "@ddbg/engine";
import type { HamletQuestDrawOptionId } from "@ddbg/engine";
import { battleData as questBattleData } from "virtual:quest-battle-data";
import {
  asQuestMapPairingQuest,
  CURRENT_WARRENS_LEVEL_ONE_QUESTS,
  formalWarrensLevelOneQuestIds,
  sandboxEmbarkQuestsForPacks,
} from "../../../../../packages/data/src/shared/quests/basic-quests";
import { pickQuestMapLayoutId } from "../../../../../packages/data/src/shared/quests/quest-map-pairing";
import type { BasicQuestId } from "../../../../../packages/data/src/shared/quests/basic-quests";
import { EmbarkPartyRosterBar } from "./embark-party-roster-bar";
import { EmbarkSkillIconPicker } from "./embark-skill-icon-picker";
import { QuestSaveControls } from "../save/quest-save-controls";
import { useDungeonStore } from "../store";
import { taskSources } from "../task-sources";
import { TabletopFormalShell } from "../../tabletop/tabletop-formal-shell";
import { projectQuestSetupHeroes } from "../../tabletop/phase/project-quest-setup-heroes";
import { sceneArt, CampaignIcon } from "../../card-art/campaign-art";
import { EmbarkHeroToken } from "./embark-hero-picker";
import "./embark.css";
import { ExpeditionPrepSection } from "./expedition-prep-section";
import { moveEmbarkRosterSeatToSlot, type EmbarkRosterSlotIndex } from "@ddbg/engine";
import {
  applyRosterSlotsToParty,
  assignEmbarkRosterSlotForSeat,
  defaultPartyNames,
  formalHeroLevel1Skills,
  formalPartySlot,
  stanceLabels,
  stanceFit,
  toggleEmbarkSkillIds,
} from "./formal-party";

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

const DungeonSandbox = lazy(() =>
  import("../dungeon-sandbox").then(({ DungeonSandbox }) => ({ default: DungeonSandbox })),
);

export function DungeonQuest({ sandbox = false }: { sandbox?: boolean }) {
  const beginTask = useDungeonStore((s) => s.beginTask);
  const [started, setStarted] = useState(false),
    [prepStep, setPrepStep] = useState<"party" | "expedition">("party"),
    [questId, setQuestId] = useState<BasicQuestId>("quest:p001"),
    [mode, setMode] = useState<DungeonState["mode"]>("standard"),
    [seedText, setSeedText] = useState(() => String(resolveQuestSeed())),
    [error, setError] = useState("");
  const [contentPacks, setContentPacks] = useState<ContentPackId[]>(["core"]);
  const [drawMode, setDrawMode] = useState<HamletQuestDrawOptionId>("hamlet-quest-draw:ruins-two");
  const [drawnMode, setDrawnMode] = useState<HamletQuestDrawOptionId | null>(null);
  const [party, setParty] = useState<QuestParty>(() =>
    defaultPartyNames.map((name, index) => formalPartySlot(name, index)),
  );
  const [skillsConfirmedBySeat, setSkillsConfirmedBySeat] = useState(() => [
    false,
    false,
    false,
    false,
  ]);
  const [focusSeat, focus] = useState<number | null>(null);
  const [pickedSeat, pick] = useState<number | null>(null);
  const rosterSlotBySeat = party.map((hero) => embarkRosterSlotIndexForStance(hero.stance));
  const partyNames = party.map(
    (hero) =>
      questBattleData.heroStats.find((s) => s.id === hero.heroStatId)!.name as FormalHeroName,
  );
  const moveRosterSeat = (fromSeat: number, toSlot: EmbarkRosterSlotIndex) => {
    const next = moveEmbarkRosterSeatToSlot(rosterSlotBySeat, fromSeat, toSlot);
    setParty((partyState) => applyRosterSlotsToParty(partyState, next));
  };
  if (started) return <DungeonSandbox formal />;

  const stygianLocations = CONTENT_PACKS.filter(
    (p) => p.id !== "core" && contentPacks.includes(p.id),
  ).map((p) => p.name);
  const stygianHint =
    "Stygian：起始 0 金，自有 Boss Abilities 的角色（含 Cauldron）技能 +1 Crit。核心 17 张普通房间使用 Stygian 卡。" +
    (stygianLocations.length
      ? `${stygianLocations.join("、")} 各替换九张普通房，Boss 房不替换。`
      : "");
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
  const preEmbarkPhase = prepStep === "expedition" ? "expeditionPrep" : "questSetup";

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
      setStarted(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  const shell = (children: ReactNode) => (
    <TabletopFormalShell
      questSetupActive={prepStep === "party"}
      preEmbarkPhase={preEmbarkPhase}
      setupHeroes={setupHeroes}
      setupQuest={
        !sandbox && !initialDraw
          ? { questLabel: "待抽选首趟任务", questCardId: "", layoutId: "" }
          : setupQuest
      }
    >
      {children}
    </TabletopFormalShell>
  );

  if (prepStep === "expedition") {
    return shell(
      <>
        <ExpeditionPrepSection
          quests={startQuests}
          questId={selectedQuest.id}
          awaitingDraw={!sandbox && !initialDraw}
          drawControls={
            sandbox ? (
              <p>自由选关 · 跳过首趟抽选，可直接测试首领任务。</p>
            ) : hasLocationOptions ? (
              <fieldset>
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
                  disabled={activeDrawnMode !== null || seed === null}
                  onClick={() => setDrawnMode(effectiveDrawMode)}
                >
                  抽取首趟任务
                </button>
                <p>
                  {initialDraw
                    ? "从抽出的两张任务中选择一张，另一张永久弃置。"
                    : "按地点选择抽法，再抽取两张任务。"}
                </p>
              </fieldset>
            ) : (
              <fieldset>
                <legend>首趟任务抽选（规则书 2 选 1）</legend>
                <button
                  type="button"
                  disabled={activeDrawnMode !== null || seed === null}
                  onClick={() => setDrawnMode("hamlet-quest-draw:ruins-two")}
                >
                  抽取首趟任务
                </button>
                {initialDraw && <p>从抽出的两张任务中选择一张，另一张永久弃置。</p>}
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
          onBack={() => {
            setError("");
            setPrepStep("party");
          }}
          onEmbark={embark}
          error={seed === null ? "战役种子必须为 0 到 4294967295 之间的整数" : error}
          canEmbark={seed !== null}
        />
        <QuestSaveControls onLoad={() => setStarted(true)} />
      </>,
    );
  }

  const incomplete = partyNames.filter((_, i) => party[i]!.skillIds.length !== 3);
  const fits = party.map((hero, i) => stanceFit(partyNames[i]!, hero.skillIds, hero.stance));
  const warnings = fits.flatMap((fit, i) =>
    fit.count
      ? []
      : [
          heroTitles[partyNames[i]!]! +
            "建议" +
            (fit.bestCount ? "换到" + fit.best + "位" : "更换技能"),
        ],
  );
  return shell(
    <main className="muster">
      <header className="muster-heading">
        <h1>{sandbox ? "自由选关 · 建队" : "开局建队"}</h1>
        <p>点击立牌换人，每人选 3 项技能。锁定后仍可调位，自动站位可单独使用。</p>
      </header>
      <form
        id="muster-form"
        onSubmit={(event) => {
          event.preventDefault();
          if (incomplete.length) return;
          setError("");
          setPrepStep("expedition");
        }}
      >
        <div className="embark-party-grid" data-testid="embark-party-grid">
          {party
            .map((hero, index) => ({ hero, index }))
            .sort((a, b) => rosterSlotBySeat[b.index]! - rosterSlotBySeat[a.index]!)
            .map(({ hero, index }) => {
              const name = partyNames[index]!;
              const locked = skillsConfirmedBySeat[index]!;
              return (
                <fieldset
                  className="embark-seat-column"
                  data-linked={focusSeat === index || pickedSeat === index}
                  data-warning={fits[index]!.count === 0}
                  onMouseEnter={() => focus(index)}
                  onMouseLeave={() => focus(null)}
                  onFocus={() => focus(index)}
                  onBlur={() => focus(null)}
                  key={index}
                  aria-label={`席位 ${index + 1} · ${stanceLabels[hero.stance]}`}
                >
                  <EmbarkHeroToken
                    seatIndex={index}
                    heroName={name}
                    stance={hero.stance}
                    selectedSkills={hero.skillIds}
                    partyNames={partyNames}
                    heroLocked={locked}
                    onSelect={(next) => {
                      setParty(
                        party.map((h, i) =>
                          i === index ? { ...formalPartySlot(next, index), stance: h.stance } : h,
                        ),
                      );
                    }}
                  />
                  <div
                    className="embark-seat-skills"
                    role="group"
                    aria-label={`${name} 起始技能（已选 ${hero.skillIds.length}/3）`}
                  >
                    <EmbarkSkillIconPicker
                      key={name}
                      seatIndex={index}
                      heroName={name}
                      skills={formalHeroLevel1Skills(name)}
                      selectedSkillIds={hero.skillIds}
                      skillsConfirmed={locked}
                      usable={fits[index]!.count}
                      onAuto={() =>
                        moveRosterSeat(
                          index,
                          assignEmbarkRosterSlotForSeat(
                            index,
                            hero.skillIds,
                            rosterSlotBySeat,
                            skillsConfirmedBySeat,
                          ).rosterSlot,
                        )
                      }
                      onSkillsConfirmedChange={(confirmed) => {
                        setSkillsConfirmedBySeat((prev) =>
                          prev.map((value, i) => (i === index ? confirmed : value)),
                        );
                      }}
                      onToggleSkill={(id) =>
                        setParty(
                          party.map((h, i) =>
                            i === index
                              ? { ...h, skillIds: toggleEmbarkSkillIds(h.skillIds, id) }
                              : h,
                          ),
                        )
                      }
                    />
                  </div>
                </fieldset>
              );
            })}
        </div>
      </form>
      <aside className="campaign-settings" aria-label="战役设置">
        <h2>
          <CampaignIcon name="map" />
          战役设置
        </h2>
        <div role="group" className="embark-mode-toggle" aria-label="任务模式">
          {(["radiant", "standard", "stygian"] as const).map((value) => (
            <button
              type="button"
              key={value}
              data-testid={`embark-mode-${value}`}
              aria-pressed={mode === value}
              onClick={() => setMode(value)}
            >
              {value === "radiant" ? "Radiant" : value === "standard" ? "标准模式" : "Stygian"}
            </button>
          ))}
        </div>
        {mode === "stygian" && (
          <p className="embark-roster-hint" data-testid="embark-stygian-warning">
            {stygianHint}
          </p>
        )}
        <fieldset aria-label="战役内容包" data-testid="campaign-content-packs">
          <legend>战役内容包</legend>
          {CONTENT_PACKS.map((pack) => (
            <label
              key={pack.id}
              className="region-choice"
              title={pack.description}
              style={{
                backgroundImage: `linear-gradient(90deg, #090706ef, #0b090735 68%, #08070699),${sceneArt(pack.id === "core" ? "ruins" : pack.id)}`,
              }}
            >
              <strong>
                {
                  ({ core: "核心包", weald: "荒野", cove: "海湾", warrens: "兽窟" } as const)[
                    pack.id
                  ]
                }
              </strong>
              <span>{pack.id === "core" ? "Ruins" : pack.name}</span>
              <input
                type="checkbox"
                data-testid={`content-pack-${pack.id}`}
                checked={contentPacks.includes(pack.id)}
                disabled={pack.id === "core"}
                onChange={(event) => {
                  setDrawnMode(null);
                  const checked = event.currentTarget.checked;
                  setContentPacks((previous) =>
                    checked ? [...previous, pack.id] : previous.filter((id) => id !== pack.id),
                  );
                }}
              />
            </label>
          ))}
        </fieldset>
        <p>18 名英雄全开放，出征后锁定内容包。</p>
        <QuestSaveControls onLoad={() => setStarted(true)} />
      </aside>
      <footer className="embark-party-footer">
        <EmbarkPartyRosterBar
          partyNames={partyNames}
          rosterSlotBySeat={rosterSlotBySeat}
          onMoveRosterSeat={moveRosterSeat}
          selected={pickedSeat}
          select={pick}
          focusSeat={focusSeat}
          focus={focus}
        />
        <div className="muster-next">
          {incomplete.length > 0 ? (
            <p role="alert">
              {incomplete.map((name) => heroTitles[name]).join("、")}还需选满 3 项技能
            </p>
          ) : warnings.length ? (
            <p className="party-warning" role="alert">
              {warnings.join("，")}，或调整技能后再出发。也可继续。
            </p>
          ) : (
            <p>当前姿态可用 {fits.reduce((n, f) => n + f.count, 0)}/12 项技能</p>
          )}
          <button
            type="submit"
            form="muster-form"
            className="campaign-primary"
            data-testid="embark-begin-btn"
            disabled={incomplete.length > 0}
          >
            前往出征准备
          </button>
        </div>
      </footer>
      <div className="training-link">
        <PartyTactics
          party={party}
          names={partyNames}
          onApply={(next) => {
            pick(null);
            setParty(next);
          }}
        />
        <a href="/?view=battle" aria-label="打开战斗沙盒">
          <CampaignIcon name="guild" />
          战斗沙盒
        </a>
      </div>
    </main>,
  );
}
