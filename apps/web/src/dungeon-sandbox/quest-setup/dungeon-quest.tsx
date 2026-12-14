import { useEffect, useState, type ReactNode } from "react";
import {
  createCampaignQuest,
  CONTENT_PACKS,
  FORMAL_HERO_NAMES,
  heroHasUnwiredCombatSkills,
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
import { DungeonSandbox } from "../dungeon-sandbox";
import { QuestSaveControls } from "../save/quest-save-controls";
import { useDungeonStore } from "../store";
import { taskSources } from "../task-sources";
import { TabletopFormalShell } from "../../tabletop/tabletop-formal-shell";
import { projectQuestSetupHeroes } from "../../tabletop/phase/project-quest-setup-heroes";
import {
  EMBARK_BEGIN_BUTTON_HEIGHT_PX,
  EMBARK_BEGIN_BUTTON_WIDTH_PX,
  embarkBeginButtonHoverUrl,
  embarkBeginButtonUrl,
} from "../../card-art/resolve-assets-plus-art";
import { EmbarkHeroToken } from "./embark-hero-picker";
import { ExpeditionPrepSection } from "./expedition-prep-section";
import { moveEmbarkRosterSeatToSlot, type EmbarkRosterSlotIndex } from "@ddbg/engine";
import {
  applyRosterSlotsToParty,
  assignEmbarkRosterSlotForSeat,
  defaultPartyNames,
  formalHeroLevel1Skills,
  formalPartySlot,
  stanceLabels,
  toggleEmbarkSkillIds,
} from "./formal-party";

const DEFAULT_QUEST_SEED = 1;

function resolveQuestSeed(): number {
  const raw = new URLSearchParams(window.location.search).get("seed");
  if (raw === null || raw.trim() === "") return DEFAULT_QUEST_SEED;
  const n = Number(raw);
  if (!Number.isSafeInteger(n) || n < 0 || n > 0xffffffff) return DEFAULT_QUEST_SEED;
  return n;
}

export function DungeonQuest() {
  const beginTask = useDungeonStore((s) => s.beginTask);
  useEffect(() => {
    for (const src of [embarkBeginButtonUrl(), embarkBeginButtonHoverUrl()]) {
      const img = new Image();
      img.src = src;
    }
  }, []);
  const [started, setStarted] = useState(false),
    [prepStep, setPrepStep] = useState<"party" | "expedition">("party"),
    [questId, setQuestId] = useState<BasicQuestId>("quest:p001"),
    [mode, setMode] = useState<DungeonState["mode"]>("standard"),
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
  const [rosterSlotBySeat, setRosterSlotBySeat] = useState<(number | null)[]>(() => [
    null,
    null,
    null,
    null,
  ]);
  const partyNames = party.map(
    (hero) =>
      questBattleData.heroStats.find((s) => s.id === hero.heroStatId)!.name as FormalHeroName,
  );
  const moveRosterSeat = (fromSeat: number, toSlot: EmbarkRosterSlotIndex) => {
    const next = moveEmbarkRosterSeatToSlot(rosterSlotBySeat, fromSeat, toSlot);
    setRosterSlotBySeat(next);
    setParty((partyState) => applyRosterSlotsToParty(partyState, next, skillsConfirmedBySeat));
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
  const drawEnabled = drawModes.length > 0;
  const effectiveDrawMode = drawModes.some((plan) => plan.optionId === drawMode)
    ? drawMode
    : (drawModes[0]?.optionId ?? drawMode);
  const activeDrawnMode =
    drawnMode && drawModes.some((plan) => plan.optionId === drawnMode) ? drawnMode : null;
  const initialDraw =
    drawEnabled && activeDrawnMode
      ? drawInitialQuestOffers(
          resolveQuestSeed(),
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
    : availableQuests;
  const selectedQuest = startQuests.find((q) => q.id === questId) ?? startQuests[0]!;
  const setupHeroes = projectQuestSetupHeroes(party, partyNames);
  const setupSeed = resolveQuestSeed();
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
    if (drawEnabled && !initialDraw) {
      setError("请先抽取首趟任务");
      return;
    }
    const seed = resolveQuestSeed();
    try {
      const game = createCampaignQuest(
        seed,
        selectedQuest.id,
        mode,
        party,
        taskSources,
        contentPacks,
        drawEnabled && drawnMode ? drawnMode : undefined,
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
        ...(drawEnabled && drawnMode ? { initialQuestDrawMode: drawnMode } : {}),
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
        drawEnabled && !initialDraw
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
          awaitingDraw={drawEnabled && !initialDraw}
          drawControls={
            drawEnabled ? (
              <fieldset>
                <legend>首趟任务抽选</legend>
                <label>
                  首趟任务抽法
                  <select
                    aria-label="首趟任务抽法"
                    value={effectiveDrawMode}
                    disabled={activeDrawnMode !== null}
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
                  disabled={activeDrawnMode !== null}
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
            ) : undefined
          }
          onQuestIdChange={setQuestId}
          onBack={() => {
            setError("");
            setPrepStep("party");
          }}
          onEmbark={embark}
          error={error}
          embarking={false}
        />
        <QuestSaveControls onLoad={() => setStarted(true)} />
      </>,
    );
  }

  return shell(
    <main className="shell">
      <header className="ov-heading">
        <div>
          <p className="ov-eyebrow">01 / THREAT &amp; HEROES</p>
          <h1>开局建队</h1>
          <p className="ov-heading__sub">
            正式 {FORMAL_HERO_NAMES.length} 名英雄开局四人 · 选定 I 级起始技能 · 单设备 1–4
            人轮流操作 · <a href="/?view=battle">打开战斗沙盒</a>
          </p>
        </div>
        <div className="embark-mode-toggle" role="group" aria-label="任务模式">
          <button
            type="button"
            className="ov-toggle-btn"
            data-testid="embark-mode-standard"
            aria-pressed={mode === "standard"}
            onClick={() => setMode("standard")}
          >
            标准模式
          </button>
          <button
            type="button"
            className="ov-toggle-btn"
            data-testid="embark-mode-radiant"
            aria-pressed={mode === "radiant"}
            onClick={() => setMode("radiant")}
          >
            Radiant
          </button>
          <button
            type="button"
            className="ov-toggle-btn"
            data-testid="embark-mode-stygian"
            aria-pressed={mode === "stygian"}
            onClick={() => setMode("stygian")}
            title={stygianHint}
          >
            Stygian
          </button>
        </div>
      </header>
      {mode === "stygian" && (
        <p
          className="ov-frame tt-rule-box"
          data-testid="embark-stygian-warning"
          style={{ marginBottom: "0.75rem" }}
        >
          <span className="tt-rule-box__title">Stygian 模式规则提醒</span>
          <span className="tt-rule-box__text">{stygianHint}</span>
        </p>
      )}
      <section className="ov-frame" style={{ padding: "0.9rem" }}>
        <fieldset
          className="ov-pack-bar ov-frame"
          aria-label="战役内容包"
          data-testid="campaign-content-packs"
        >
          <legend className="sr-only">战役内容包（可多选）</legend>
          <span className="ov-pack-bar__title">战役内容包</span>
          {CONTENT_PACKS.map((pack) => {
            const checked = contentPacks.includes(pack.id);
            return (
              <label
                key={pack.id}
                className={`ov-pack-pill${checked ? " ov-pack-pill--on" : ""}`}
                title={pack.description}
              >
                <input
                  type="checkbox"
                  data-testid={`content-pack-${pack.id}`}
                  checked={checked}
                  disabled={pack.id === "core"}
                  onChange={(event) => {
                    setDrawnMode(null);
                    setContentPacks((previous) =>
                      event.target.checked
                        ? [...previous, pack.id]
                        : previous.filter((id) => id !== pack.id),
                    );
                  }}
                />
                {pack.name}
              </label>
            );
          })}
          <span className="ov-pack-bar__hint">
            全部 {FORMAL_HERO_NAMES.length} 名英雄与技能始终可选；开局后不可更改内容包
          </span>
        </fieldset>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setError("");
            setPrepStep("expedition");
          }}
        >
          <div className="embark-party-grid" data-testid="embark-party-grid">
            {party.map((hero, index) => {
              const name = partyNames[index]!;
              const confirmed = skillsConfirmedBySeat[index]!;
              const gapLabel = heroHasUnwiredCombatSkills(name) ? "技能效果未接线" : "";
              return (
                <fieldset
                  key={index}
                  className="embark-seat-column"
                  aria-label={[`席位 ${index + 1} · ${stanceLabels[hero.stance]}`, gapLabel]
                    .filter(Boolean)
                    .join(" · ")}
                >
                  <div className="ov-seat-head">
                    <span>
                      席位 0{index + 1} · {stanceLabels[hero.stance]}
                    </span>
                    <span
                      className={confirmed ? "ov-seat-status--locked" : "ov-seat-status--editing"}
                    >
                      {confirmed ? "✓ 已确认" : `配置中 (${hero.skillIds.length}/3)`}
                    </span>
                  </div>
                  <div className="embark-seat">
                    <EmbarkHeroToken
                      seatIndex={index}
                      heroName={name}
                      heroStatId={hero.heroStatId}
                      partyNames={partyNames}
                      heroLocked={skillsConfirmedBySeat[index]!}
                      onSelect={(next) => {
                        setSkillsConfirmedBySeat((prev) =>
                          prev.map((confirmed, i) => (i === index ? false : confirmed)),
                        );
                        setRosterSlotBySeat((prev) =>
                          prev.map((slot, i) => (i === index ? null : slot)),
                        );
                        setParty(
                          party.map((h, i) => (i === index ? formalPartySlot(next, index) : h)),
                        );
                      }}
                    />
                    <div
                      className="embark-seat-skills"
                      role="group"
                      aria-label={`${name} 起始技能（已选 ${hero.skillIds.length}/3）`}
                    >
                      <EmbarkSkillIconPicker
                        seatIndex={index}
                        heroName={name}
                        skills={formalHeroLevel1Skills(name)}
                        selectedSkillIds={hero.skillIds}
                        skillsConfirmed={skillsConfirmedBySeat[index]!}
                        onSkillsConfirmedChange={(confirmed) => {
                          if (confirmed) {
                            const { rosterSlot, stance } = assignEmbarkRosterSlotForSeat(
                              index,
                              hero.skillIds,
                              rosterSlotBySeat,
                              skillsConfirmedBySeat,
                            );
                            setRosterSlotBySeat((prev) =>
                              prev.map((value, i) => (i === index ? rosterSlot : value)),
                            );
                            setParty((prev) =>
                              prev.map((h, i) => (i === index ? { ...h, stance } : h)),
                            );
                          } else {
                            setRosterSlotBySeat((prev) =>
                              prev.map((value, i) => (i === index ? null : value)),
                            );
                            setParty((prev) =>
                              prev.map((h, i) =>
                                i === index
                                  ? {
                                      ...h,
                                      stance: formalPartySlot(partyNames[index]!, index).stance,
                                    }
                                  : h,
                              ),
                            );
                          }
                          setSkillsConfirmedBySeat((prev) =>
                            prev.map((value, i) => (i === index ? confirmed : value)),
                          );
                        }}
                        onToggleSkill={(skillId) =>
                          setParty(
                            party.map((h, i) =>
                              i !== index
                                ? h
                                : {
                                    ...h,
                                    skillIds: toggleEmbarkSkillIds(h.skillIds, skillId),
                                  },
                            ),
                          )
                        }
                      />
                    </div>
                  </div>
                </fieldset>
              );
            })}
          </div>
          <div className="embark-party-footer">
            <button
              type="submit"
              className="embark-begin-btn"
              data-testid="embark-begin-btn"
              aria-label="前往出征准备"
            >
              <span className="embark-begin-btn__stack">
                <span className="embark-begin-btn__art">
                  <img
                    src={embarkBeginButtonUrl()}
                    alt=""
                    width={EMBARK_BEGIN_BUTTON_WIDTH_PX}
                    height={EMBARK_BEGIN_BUTTON_HEIGHT_PX}
                    className="embark-begin-btn__img embark-begin-btn__img--default"
                  />
                  <img
                    src={embarkBeginButtonHoverUrl()}
                    alt=""
                    width={EMBARK_BEGIN_BUTTON_WIDTH_PX}
                    height={EMBARK_BEGIN_BUTTON_HEIGHT_PX}
                    className="embark-begin-btn__img embark-begin-btn__img--hover"
                  />
                </span>
                <span className="embark-begin-btn__label" aria-hidden="true">
                  Begin
                </span>
              </span>
            </button>
            <EmbarkPartyRosterBar
              partyNames={partyNames}
              portraitRevealedBySeat={skillsConfirmedBySeat}
              rosterSlotBySeat={rosterSlotBySeat}
              onMoveRosterSeat={moveRosterSeat}
            />
          </div>
          {error && <p role="alert">{error}</p>}
        </form>
      </section>
      <QuestSaveControls onLoad={() => setStarted(true)} />
    </main>,
  );
}
