import { describe, expect, it } from "vitest";
import coveCurio from "../../../data/normalized/extension/cove/curio.json";
import coreCurioRaw from "../../../data/normalized/corebox/curio.json";
import {
  curioFileSchema,
  coveCurioFileSchema,
  buildCurioResolutionSteps,
  planCurioEffects,
} from "../../../data/src/shared/curios/curio";
import { locationCurioPool } from "../../../data/src/shared/curios/curio-pool";
import { basicQuests } from "../../../data/src/shared/quests/basic-quests";
import { applyCommand } from "../../src/shared/core/command";
import type { Command, GameState } from "../../src/shared/core/command";
import { createCoreDungeonQuest } from "../../src/shared/dungeon/dungeon-quest-entry";
import { dungeonCurioCatalogValid } from "../../src/shared/dungeon/dungeon-curio-catalog";
import { drawDungeonCurio, resolveDungeonCurio } from "../../src/shared/dungeon/dungeon-curio";
import { coreParty, coreQuestSources } from "../helpers/core-quest";
import coveRoom from "../../../data/normalized/extension/cove/room.json";
import coveMedium from "../../../data/normalized/extension/cove/monster_medium.json";
import { coveRoomFileSchema } from "../../../data/src/cove/rooms/room";
import { normalizedMonsterMediumFileSchema } from "../../../data/src/shared/schema";
import { COVE_MONSTER_CATALOG_EXCLUSIONS } from "../../../data/src/cove/monsters/excluded-monsters";
import { upgradeLegacyCatalogRules } from "../../src/shared/quest/legacy-catalog-rules";
import { createQuestSave, loadQuestSave } from "../../src/shared/quest/quest-save";
import { legacyCoveCurioCard } from "../../src/cove/quests/legacy-curio";

const packs = ["core", "cove"] as const;
const coreCurios = curioFileSchema.parse(coreCurioRaw).cards;
const coveCards = coveCurioFileSchema.parse(coveCurio).cards;
const covePool = locationCurioPool(coreCurios, { location: "cove", cards: coveCards });

const coveSources = {
  ...coreQuestSources,
  cove: {
    curios: coveCards,
    rooms: coveRoomFileSchema.parse(coveRoom).cards.filter((card) => !card.boss),
    bossRoomSources: coveRoomFileSchema.parse(coveRoom).cards.filter((card) => card.boss),
    monsters: {
      medium: normalizedMonsterMediumFileSchema.parse(coveMedium).cards,
      large: [],
      excludedSources: COVE_MONSTER_CATALOG_EXCLUSIONS,
    },
  },
};

function coveDungeonCurio(seed: number, cardId: string): GameState {
  const game = createCoreDungeonQuest(
    seed,
    "quest:cove:p003",
    "radiant",
    coreParty,
    coveSources,
    true,
    "full",
    packs,
  );
  const d = game.dungeon!;
  return {
    ...game,
    dungeon: {
      ...d,
      phase: "awaitingCurio",
      questDistribution: { ...d.questDistribution!, questId: "quest:cove:p003" },
      contentPacks: [...packs],
      curio: {
        cards: covePool,
        deck: covePool.map((c) => c.id).filter((id) => id !== cardId),
        discard: [],
        active: {
          cardId,
          heroId: "hero-0",
          rollId: "curio-roll",
          protected: false,
          effectIndex: 0,
        },
      },
      exploration: {
        from: "S",
        to: "D",
        dicePerHero: 2,
        rolls: [{ id: "curio-roll", heroId: "hero-0", face: "curio", resolved: false }],
      },
      explorationSetup: {
        dungeonLevel: 1,
        light: 5,
        provisions: ["food", "torch"].map((face, i) => ({
          id: `prov-${i}`,
          face: face as "food" | "torch",
        })),
      },
    },
  };
}

describe("Cove 奇物运行时", () => {
  it("自然抽到旧版挂起奇物后可读档、继续结算并严格重存", () => {
    const legacySources = {
      ...coveSources,
      cove: { ...coveSources.cove, curios: coveCards.map(legacyCoveCurioCard) },
    };
    for (let seed = 1; seed <= 300; seed++) {
      const start = {
        seed,
        questId: "quest:cove:p001" as const,
        mode: "radiant" as const,
        party: coreParty.map((hero) => ({ ...hero, skillIds: [...hero.skillIds] })),
        contentPacks: [...packs],
      };
      let game = createCoreDungeonQuest(
        seed,
        start.questId,
        start.mode,
        coreParty,
        legacySources,
        false,
        null,
        packs,
      );
      const commands: Command[] = [];
      const step = (command: Command) => {
        const result = applyCommand(game, command);
        expect(result.events.filter((event) => event.type === "commandRefused")).toEqual([]);
        commands.push(command);
        game = result.state;
      };
      const choose = (optionId: string) =>
        step({ type: "resolveChoice", choiceId: game.dungeon!.pending!.id, optionId });
      step({ type: "establishImminentThreat" });
      step({ type: "rollDungeonProvisions" });
      while (game.dungeon?.pending) choose(game.dungeon.pending.options[0]!.id);
      step({ type: "beginDungeonExploration" });
      choose(game.dungeon!.pending!.options[0]!.id);
      step({ type: "rollDungeonExploration" });
      const die = game.dungeon!.exploration!.rolls!.find(
        (roll) =>
          roll.face === "curio" &&
          game.dungeon!.pending?.options.some((option) => option.id === roll.id),
      );
      if (!die) continue;
      choose(die.id);
      if (!game.dungeon?.pending?.options.some((option) => option.id === "draw")) continue;
      choose("draw");
      if (game.dungeon!.curio?.active?.cardId !== "curio:cove:p001") continue;
      step({ type: "resolveDungeonCurio" });
      step({ type: "resolveDungeonCurio" });
      expect(game.dungeon!.curio!.active!.blockedReason).toContain("Q-60");
      const old = createQuestSave(start, commands, game, legacySources);
      const loaded = loadQuestSave(old, coveSources);
      expect(loaded.start.legacyCoveCurioCommandCount).toBe(commands.length);
      expect(loaded.game.dungeon!.cursor).toBe(game.dungeon!.cursor);
      expect(loaded.game.dungeon!.curio!.deck).toEqual(game.dungeon!.curio!.deck);
      expect(loaded.game.dungeon!.heroes).toEqual(game.dungeon!.heroes);
      const resume = { type: "resolveDungeonCurio" } as const;
      const continued = applyCommand(loaded.game, resume);
      expect(continued.state.dungeon!.gold).toBe(game.dungeon!.gold + 10);
      const resaved = createQuestSave(
        loaded.start,
        [...loaded.commands, resume],
        continued.state,
        coveSources,
      );
      expect(loadQuestSave(resaved, coveSources).game).toEqual(continued.state);
      const tampered = {
        ...old,
        snapshot: { ...game, dungeon: { ...game.dungeon!, gold: game.dungeon!.gold + 1 } },
      };
      expect(() => loadQuestSave(JSON.parse(JSON.stringify(tampered)), coveSources)).toThrow(
        /快照与回放不一致/,
      );
      return;
    }
    throw new Error("指定种子范围未自然抽到 Cove p001");
  }, 60000);

  it("旧存档只替换完全匹配历史转录的 Cove 奇物目录行", () => {
    const state = coveDungeonCurio(123, "curio:cove:p001");
    const d = state.dungeon!;
    const curio = d.curio!;
    const legacyCards = curio.cards.map((card) =>
      card.id.startsWith("curio:cove:")
        ? {
            ...card,
            rows: card.rows.map((row) =>
              row.effect?.type === "stress" || row.effect?.type === "rollProvision"
                ? row
                : { ...row, effect: null, reason: "Q-186：Cove Curio 效果图标待核对" },
            ),
          }
        : card,
    );
    const old = { ...state, dungeon: { ...d, curio: { ...curio, cards: legacyCards } } };
    const equal = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
    expect(upgradeLegacyCatalogRules(old, state, equal, false)).toEqual(state);
    const tamperedCard = legacyCards.find((card) => card.id === "curio:cove:p001")!;
    tamperedCard.rows[1]!.printed = "不同的印刷行";
    expect(upgradeLegacyCatalogRules(old, state, equal, false)).not.toEqual(state);
  });

  it("16 张均可按印刷行序生成结算步骤", () => {
    for (const card of coveCards) {
      expect(planCurioEffects(card, false).status).toBe("ready");
      expect(buildCurioResolutionSteps(card, false)).toEqual({
        status: "ready",
        steps: card.rows.map((row) => ({ tag: "effect", effect: row.effect })),
      });
    }
  });

  it("未选 Cove 包时目录无效，拒抽/拒结算", () => {
    const state = coveDungeonCurio(17, "curio:cove:p001");
    const withoutPack = {
      ...state,
      dungeon: { ...state.dungeon!, contentPacks: ["core"] as const },
    };
    expect(dungeonCurioCatalogValid(withoutPack.dungeon!)).toBe(false);
    const draw = drawDungeonCurio(
      {
        ...withoutPack,
        dungeon: {
          ...withoutPack.dungeon!,
          phase: "awaitingHazards",
          curio: { ...withoutPack.dungeon!.curio!, active: null },
        },
      },
      "curio-roll",
      "draw",
    );
    expect(draw.events[0]?.type).toBe("commandRefused");
  });

  it("p001：结算压力、状态和金币，只弃牌一次", () => {
    const initial = coveDungeonCurio(123, "curio:cove:p001");
    expect(dungeonCurioCatalogValid(initial.dungeon!)).toBe(true);
    const result = applyCommand(initial, { type: "resolveDungeonCurio" });
    expect(result.state.dungeon!.heroes.find((h) => h.id === "hero-0")!.stress).toBe(1);
    expect(result.state.dungeon!.gold).toBe(initial.dungeon!.gold + 10);
    expect(result.state.dungeon!.curio!.active).toBeNull();
    expect(result.state.dungeon!.curio!.discard).toEqual(["curio:cove:p001"]);
  });

  it("未知行仍按 Q-60 整卡挂起", () => {
    const initial = coveDungeonCurio(99, "curio:cove:p006");
    const d = initial.dungeon!;
    const cards = d.curio!.cards.map((card) =>
      card.id === "curio:cove:p006"
        ? {
            ...card,
            rows: card.rows.map((row, index) =>
              index === 3 ? { ...row, effect: null, reason: "测试未核准行" } : row,
            ),
          }
        : card,
    );
    const result = resolveDungeonCurio({
      ...initial,
      dungeon: { ...d, curio: { ...d.curio!, cards } },
    });
    expect(result.state.dungeon!.heroes.find((h) => h.id === "hero-0")!.stress).toBe(0);
    expect(result.state.dungeon!.curio!.active!.blockedReason).toContain("Q-60");
    expect(result.state.dungeon!.curio!.active!.effectIndex ?? 0).toBe(0);
  });

  it.each(["quest:cove:p010", "quest:cove:p011"] as const)(
    "任务 %s 只过滤房间奇物的奖励",
    (questId) => {
      const initial = coveDungeonCurio(123, "curio:cove:p001");
      const d = initial.dungeon!;
      const questDistribution = basicQuests.find((quest) => quest.id === questId)!.distribution;
      const roomId = d.rooms[0]!.id;
      const active = d.curio!.active!;
      const state: GameState = {
        ...initial,
        dungeon: {
          ...d,
          position: roomId,
          questDistribution,
          curioRoom: { roomId, guardRoll: 1, stage: "drawing", heroId: active.heroId },
          curio: { ...d.curio!, active: { ...active, roomId, rollId: `room-curio:${roomId}` } },
        },
      };
      const result = resolveDungeonCurio(state);
      expect(result.state.dungeon!.curio!.discard).toEqual(["curio:cove:p001"]);
      expect(result.state.dungeon!.heroes.find((h) => h.id === "hero-0")!.stress).toBe(1);
      expect(result.state.dungeon!.gold).toBe(d.gold);
      const corridor = resolveDungeonCurio({
        ...initial,
        dungeon: { ...d, questDistribution },
      });
      expect(corridor.state.dungeon!.gold).toBe(d.gold + 10);
    },
  );
});
