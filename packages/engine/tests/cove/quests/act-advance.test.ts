import { expect, it } from "vitest";
import { applyCommand } from "../../../src/shared/core/command";
import type { GameState } from "../../../src/shared/core/command";
import type { DungeonState } from "../../../src/shared/dungeon/dungeon";
import { ruinsActReadyFixture } from "../../helpers/ruins-act";
import { actThreeCompleteFixture } from "../../helpers/act-three-complete";
import { getBossScript } from "../../../src/core/bosses/registry";
import { ensureCampaignBossScriptsRegistered } from "../../../src/shared/core/registry";
import { nextExpeditionLocationDecks } from "../../../src/shared/hamlet/hamlet-location-embark";
import { requiresRuinsActAdvance } from "../../../src/shared/hamlet/act-transition-readiness";
import { darkestActEntryPending } from "../../../src/core/quests/darkest-entry";
import { locationThreatPool } from "../../../src/core/bosses/location-threat-pool";

const advance = { type: "advanceRuinsAct" } as const;

function coveVictory(level: 1 | 2, mixed: boolean): GameState & { dungeon: DungeonState } {
  const original = ruinsActReadyFixture(level, "necromancer");
  const contentPacks = mixed ? (["core", "weald", "cove"] as const) : (["core", "cove"] as const);
  ensureCampaignBossScriptsRegistered(contentPacks);
  const script = `boss:cove:siren:${level}` as const;
  const combatEntry = getBossScript(script)!.combatEntry!;
  const first = level === 1 ? "quest:cove:p001" : "quest:cove:p006";
  const second = level === 1 ? "quest:cove:p002" : "quest:cove:p007";
  const expedition = {
    ...original.dungeon!,
    contentPacks,
    locationBossThreats: true as const,
    bossLocationSources: true as const,
    ...(mixed
      ? { wealdHigherBosses: true as const, wealdHigherQuestOffers: "tasks-v1" as const }
      : {}),
    activeBossThreatScriptId: script,
  };
  const { activeBossThreatScriptId: _active, ...returned } = expedition;
  void _active;
  const decks = nextExpeditionLocationDecks(expedition, "quest:p019")!;
  const trinkets = original.dungeon!.trinkets!;
  return {
    ...original,
    dungeon: {
      ...returned,
      ...decks,
      bossExpeditionRegion: "cove" as const,
      defeatedRuinsBossIdentities: [],
      defeatedWealdBossIdentities: mixed && level === 2 ? (["hag"] as const) : [],
      defeatedCoveBossIdentities: ["siren"] as const,
      completedRegularQuests: [
        { questId: first, campaignLevel: level },
        { questId: second, campaignLevel: level },
      ],
      discardedQuests: level === 1 ? [first, second] : ["quest:p019", first, second],
      trinkets:
        level === 1
          ? trinkets
          : applyCommand(coveVictory(1, mixed), advance).state.dungeon!.trinkets!,
      bossCombatThreatCeased: script,
      imminentThreatDescriptionCardId: combatEntry.descriptionAbilityCardId,
      faceTheThreatEmbarkPlan: {
        ...original.dungeon!.faceTheThreatEmbarkPlan!,
        resolvedScriptId: script,
        combatEntry,
      },
    },
  };
}

it.each([
  [1, false],
  [2, true],
] as const)("Cove Boss 胜利在第 %i 幕原子升幕（混选 Weald=%s）", (level, mixed) => {
  const state = coveVictory(level, mixed);
  const target = level === 1 ? 2 : 3;
  const before = state.dungeon;
  expect(before.monsterPool?.coveMonsterLevel).toBe(level === 1 ? undefined : level);
  expect(requiresRuinsActAdvance(before)).toBe(true);
  expect(applyCommand(state, { type: "drawHamletEvent" }).state).toBe(state);
  const result = applyCommand(state, advance);
  expect(result.events.filter((event) => event.type === "commandRefused")).toEqual([]);
  const next = result.state.dungeon!;
  expect(next.campaignLevel).toBe(target);
  expect(next.monsterPool?.coveMonsterLevel).toBe(target);
  // 累加制：II 幕 = I+II（57 张），III 幕 = I+II+III（67 张）
  expect(next.monsterPool?.remaining).toHaveLength(target === 2 ? 57 : 67);
  expect(next.trinkets?.level).toBe(target);
  expect(next.discardedQuests).toHaveLength(mixed ? 30 : 10);
  expect(next.defeatedCoveBossIdentities).toEqual(["siren"]);
  expect(locationThreatPool(before, target)).toContain(next.imminentThreatDescriptionCardId);
  expect(requiresRuinsActAdvance(next)).toBe(false);
  expect(darkestActEntryPending(next)).toBe(false);
  expect(applyCommand(state, advance)).toEqual(result);
  expect(applyCommand(result.state, advance).state).toBe(result.state);
  expect(applyCommand(result.state, { type: "drawHamletEvent" }).state).not.toBe(result.state);
});

it("拒绝重复或与实际胜利不符的 Cove 击败记录，III 幕计入三个地点", () => {
  const state = coveVictory(2, true);
  for (const defeatedCoveBossIdentities of [["siren", "siren"], ["shambler"]] as const) {
    const invalid = { ...state, dungeon: { ...state.dungeon, defeatedCoveBossIdentities } };
    expect(applyCommand(invalid, advance).state).toBe(invalid);
  }
  const returned = {
    ...state.dungeon,
    campaignLevel: 3 as const,
    defeatedRuinsBossIdentities: ["necromancer"] as const,
  };
  expect(darkestActEntryPending(returned)).toBe(true);
  expect(darkestActEntryPending({ ...returned, contentPacks: ["core", "weald"] })).toBe(false);

  const prepared = actThreeCompleteFixture();
  const result = applyCommand(
    {
      ...prepared,
      dungeon: {
        ...prepared.dungeon!,
        contentPacks: ["core", "weald", "cove"],
        locationBossThreats: true,
        bossLocationSources: true,
        wealdHigherBosses: true,
        defeatedRuinsBossIdentities: ["necromancer"],
        defeatedWealdBossIdentities: ["hag"],
        defeatedCoveBossIdentities: ["siren"],
      },
    },
    { type: "enterDarkestDungeon" },
  );
  expect(result.pendingChoice?.options).toHaveLength(1);
});

it("村庄正式选择 II 幕 Face the Threat 后使用 Cove II 级地点牌堆", () => {
  const victory = coveVictory(2, false);
  const d = victory.dungeon;
  const active = "boss:cove:siren:2";
  const {
    bossCombatThreatCeased: _ceased,
    faceTheThreatEmbarkPlan: _plan,
    bossQuestVictory: _victory,
    ...base
  } = d;
  void _ceased;
  void _plan;
  void _victory;
  const village = applyCommand(coveVictory(1, false), advance).state;
  const hamlet = applyCommand(village, { type: "drawHamletEvent" }).state.dungeon!.hamlet!;
  const regularQuest = "quest:cove:p007";
  const { active: _event, ...hamletBeforePreparation } = hamlet;
  void _event;
  const ready: GameState = {
    ...victory,
    dungeon: {
      ...base,
      activeBossThreatScriptId: active,
      questSummary: { ...d.questSummary!, questId: regularQuest },
      discardedQuests: d.discardedQuests?.filter((id) => id !== regularQuest) ?? [],
      defeatedCoveBossIdentities: [],
      defeatedRuinsBossIdentities: ["necromancer"],
      hamlet: {
        ...hamletBeforePreparation,
        phase: "preparationComplete",
        active: null,
        remainingDays: 0,
      },
    },
  };
  const offered = applyCommand(ready, { type: "offerNextQuest" });
  expect(offered.events.filter((event) => event.type === "commandRefused")).toEqual([]);
  expect(offered.pendingChoice?.options.map((option) => option.id)).toEqual(["quest:p019"]);
  const chosen = applyCommand(offered.state, {
    type: "resolveChoice",
    choiceId: offered.pendingChoice!.id,
    optionId: "quest:p019",
  });
  expect(chosen.events.filter((event) => event.type === "commandRefused")).toEqual([]);
  expect(chosen.state.dungeon?.bossExpeditionRegion).toBe("cove");
  expect(chosen.state.dungeon?.monsterPool?.coveMonsterLevel).toBe(2);
});
