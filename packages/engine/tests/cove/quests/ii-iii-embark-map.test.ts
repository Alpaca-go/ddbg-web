import { describe, expect, it } from "vitest";
import coveCurio from "../../../../data/normalized/extension/cove/curio.json";
import coveRoom from "../../../../data/normalized/extension/cove/room.json";
import coveMedium from "../../../../data/normalized/extension/cove/monster_medium.json";
import { coveCurioFileSchema } from "../../../../data/src/shared/curios/curio";
import { coveRoomFileSchema } from "../../../../data/src/cove/rooms/room";
import { normalizedMonsterMediumFileSchema } from "../../../../data/src/shared/schema";
import { COVE_MONSTER_CATALOG_EXCLUSIONS } from "../../../../data/src/cove/monsters/excluded-monsters";
import {
  pickEmbarkQuestMapLayout,
  sandboxExpeditionEmbarkBlockReason,
} from "../../../../data/src/shared/quests/quest-map-pairing";
import {
  asQuestMapPairingQuest,
  basicQuests,
  FORMAL_COVE_HIGHER_TASK_QUEST_IDS,
  sandboxEmbarkQuestsForPacks,
} from "../../../../data/src/shared/quests/basic-quests";
import { roomDistributionTokenTotal } from "../../../../data/src/shared/quests/dungeon-layout";
import { rebuildLocationQuestDecks } from "../../../src/shared/quest/location-quest-sources";
import { createCoreDungeonQuest } from "../../../src/shared/dungeon/dungeon-quest-entry";
import { coreParty, coreQuestSources } from "../../helpers/core-quest";
import { applyCommand } from "../../../src/shared/core/command";
import { dungeonMonsterPoolThrough } from "../../../src/shared/core/monster-pool-runtime";
import { readMonsterAttackView } from "../../../src/shared/core/monster-skill";
import { COVE_APPROVED_ROOM_CARDS } from "../../../src/cove/rooms/room-catalog";
import { nextCoveExpeditionDecks } from "../../../src/cove/quests/campaign-expedition";
import { readSetAsideRoomCardIds } from "../../../src/shared/dungeon/dungeon-objective";
import { closeBattleLoot } from "../../../src/shared/trinkets/loot";

const packs = ["core", "cove"] as const;

const coveSources = {
  ...coreQuestSources,
  cove: {
    curios: coveCurioFileSchema.parse(coveCurio).cards,
    rooms: coveRoomFileSchema.parse(coveRoom).cards.filter((card) => !card.boss),
    bossRoomSources: coveRoomFileSchema.parse(coveRoom).cards.filter((card) => card.boss),
    monsters: {
      medium: normalizedMonsterMediumFileSchema.parse(coveMedium).cards,
      large: [],
      excludedSources: COVE_MONSTER_CATALOG_EXCLUSIONS,
    },
  },
};

describe("Cove II/III 出征开图（包隔离）", () => {
  it("未选 Cove 包时沙盒列表不含 II/III", () => {
    const ids = sandboxEmbarkQuestsForPacks(["core"]).map((q) => q.id);
    for (const questId of FORMAL_COVE_HIGHER_TASK_QUEST_IDS) {
      expect(ids).not.toContain(questId);
    }
  });

  it("core+cove 沙盒列表含十张 II/III", () => {
    const ids = new Set(sandboxEmbarkQuestsForPacks(packs).map((q) => q.id));
    for (const questId of FORMAL_COVE_HIGHER_TASK_QUEST_IDS) {
      expect(ids.has(questId)).toBe(true);
    }
  });

  it.each([
    "quest:cove:p006",
    "quest:cove:p007",
    "quest:cove:p008",
    "quest:cove:p009",
    "quest:cove:p010",
    "quest:cove:p011",
    "quest:cove:p012",
    "quest:cove:p013",
    "quest:cove:p014",
    "quest:cove:p015",
  ] as const)("%s 底栏满 8 可沙盒开图（含 #883 lair 入典后）", (questId) => {
    const quest = basicQuests.find((q) => q.id === questId)!;
    expect(roomDistributionTokenTotal(quest.distribution)).toBe(8);
    expect(sandboxExpeditionEmbarkBlockReason("cove", questId, packs)).toBeNull();
    expect(() => pickEmbarkQuestMapLayout(asQuestMapPairingQuest(quest), 17)).not.toThrow();
    const game = createCoreDungeonQuest(
      17,
      questId,
      "radiant",
      coreParty,
      coveSources,
      true,
      "full",
      packs,
    );
    expect(game.dungeon!.phase).toBe("awaitingProvisions");
    expect(game.dungeon!.rooms).toHaveLength(8);
  });

  it("II 级可重建 Cove 地点牌堆", () => {
    expect(() => rebuildLocationQuestDecks(coveSources, "cove", 2, packs)).not.toThrow();
  });

  it("Cove III 级首次出征和回村再出征均能补齐精简目录中的通用怪物", () => {
    const commonIds = coveSources.monsters
      .filter((card) => card.location === "common" && card.level === 3)
      .map((card) => card.combatCardId);
    expect(commonIds).toHaveLength(3);
    const smallerSources = {
      ...coveSources,
      catalog: {
        ...coveSources.catalog,
        monsters: coveSources.catalog.monsters.filter((card) => !commonIds.includes(card.id)),
      },
    };
    const quest = basicQuests.find((card) => card.id === "quest:cove:p014")!;
    const initial = createCoreDungeonQuest(
      17,
      quest.id,
      "radiant",
      coreParty,
      smallerSources,
      false,
      null,
      packs,
    );
    const reembark = nextCoveExpeditionDecks(initial.dungeon!, quest, smallerSources);
    for (const catalog of [initial.dungeon!.battleCatalog!, reembark.battleCatalog]) {
      expect(
        catalog.monsters
          .filter((card) => commonIds.includes(card.id))
          .map((card) => card.id)
          .sort(),
      ).toEqual([...commonIds].sort());
    }
  });

  it.each([
    ["quest:cove:p003", 1, 1, ["quest-exception:cove:uca-major:0"]],
    [
      "quest:cove:p008",
      2,
      1,
      ["quest-exception:cove:uca-major:0", "quest-exception:cove:squiffy:0"],
    ],
    ["quest:cove:p008", 2, 2, ["quest-exception:cove:uca-major:0"]],
    ["quest:cove:p009", 2, 1, []],
    ["quest:cove:p013", 3, 1, ["quest-exception:cove:squiffy:0"]],
  ] as const)(
    "%s（DL %i，牌堆首卡占 %i 格）撤退后普通牌堆守恒",
    (questId, level, slots, forcedIds) => {
      const game = createCoreDungeonQuest(
        17,
        questId,
        "radiant",
        coreParty,
        coveSources,
        false,
        null,
        packs,
      );
      const d = game.dungeon!;
      const objective = d.rooms.find((room) => room.kind === "objective")!;
      const pool = d.monsterPool!;
      const instances = dungeonMonsterPoolThrough(pool, level);
      const drawn = instances.find((entry) =>
        slots === 2 ? entry.cardId === "monster_large:cove:p002" : entry.stanceSlots === slots,
      )!;
      const ids = instances.map((entry) => entry.instanceId);
      const aside = readSetAsideRoomCardIds(d);
      const room = applyCommand(
        {
          ...game,
          dungeon: {
            ...d,
            phase: "awaitingRoom",
            position: objective.id,
            rooms: d.rooms.map((room) =>
              room.id === objective.id ? { ...room, revealed: true } : room,
            ),
            roomCards: {
              ...d.roomCards!,
              deck: COVE_APPROVED_ROOM_CARDS.map((card) => card.id).filter(
                (id) => !aside.includes(id),
              ),
            },
            monsterPool: {
              ...pool,
              remaining: [drawn.instanceId, ...ids.filter((id) => id !== drawn.instanceId)],
            },
          },
        },
        { type: "prepareDungeonBattle" },
      );
      expect(room.events.filter((event) => event.type === "commandRefused")).toEqual([]);
      const prepared = applyCommand(room.state, { type: "prepareDungeonMonsters" });
      expect(prepared.events.filter((event) => event.type === "commandRefused")).toEqual([]);
      const deployment = prepared.state.dungeon!.monsterPool!;
      const placed = deployment.active!.monsters;
      expect(
        placed.filter((entry) => !ids.includes(entry.instanceId)).map((entry) => entry.instanceId),
      ).toEqual(forcedIds);
      expect(placed.reduce((total, entry) => total + entry.stanceSlots, 0)).toBe(4);
      if (questId === "quest:cove:p008") {
        expect(placed.map((entry) => entry.instanceId)).toEqual([...forcedIds, drawn.instanceId]);
        expect(placed[0]!.stance).toBe("aggressive");
        if (slots === 2) expect(placed[1]!.stance).toBe("ranged");
        expect(deployment.discarded).toEqual([]);
        expect(deployment.remaining).toEqual(ids.filter((id) => id !== drawn.instanceId));
      }
      if (questId === "quest:cove:p009" || questId === "quest:cove:p013")
        expect(placed.every((entry) => entry.cardId.includes(":cove:"))).toBe(true);

      const started = applyCommand(prepared.state, { type: "startDungeonBattle" });
      expect(started.events.filter((event) => event.type === "commandRefused")).toEqual([]);
      const battle = started.state.battle!;
      expect(
        battle.entities.filter((entity) => entity.side === "monster").map((entity) => entity.id),
      ).toEqual(placed.map((entry) => entry.instanceId));
      const combat = applyCommand(started.state, { type: "startBattle" });
      expect(combat.events.filter((event) => event.type === "commandRefused")).toEqual([]);
      const deep = questId === "quest:cove:p003" || questId === "quest:cove:p008";
      const returned = applyCommand(
        {
          ...combat.state,
          // 从第四轮撤退停点验证交接，抽牌和开战使用正常命令。
          battle: {
            ...combat.state.battle!,
            // 留下另一只怪物，分别覆盖击杀指定生成和额外抽到的两种战斗面后撤退。
            entities: combat.state.battle!.entities.map((e) =>
              deep && e.id === (slots === 2 ? drawn.instanceId : forcedIds[0])
                ? { ...e, dead: true, wounds: e.life! }
                : e,
            ),
            loot: closeBattleLoot(combat.state.battle!.loot),
            encounter: {
              round: 4,
              deck: [],
              actedIds: [],
              turn: { type: "finished", outcome: "retreat" },
            },
          },
        },
        { type: "finishDungeonBattle" },
      );
      expect(returned.events.filter((event) => event.type === "commandRefused")).toEqual([]);
      expect(returned.state.dungeon!.coveUcaMajorKills).toBe(deep ? 1 : undefined);
      if (slots === 2) {
        const victory = applyCommand(
          {
            ...combat.state,
            dungeon: { ...combat.state.dungeon!, coveUcaMajorKills: 2 },
            battle: {
              ...combat.state.battle!,
              loot: closeBattleLoot(combat.state.battle!.loot),
              entities: combat.state.battle!.entities.map((e) =>
                e.side === "monster" ? { ...e, dead: true, wounds: e.life! } : e,
              ),
              encounter: {
                round: 2,
                deck: [],
                actedIds: [],
                turn: { type: "finished", outcome: "victory" },
              },
            },
          },
          { type: "finishDungeonBattle" },
        );
        expect(victory.state.dungeon!.coveUcaMajorKills).toBe(4);
        expect(
          applyCommand(victory.state, { type: "finishDungeonBattle" }).state.dungeon!
            .coveUcaMajorKills,
        ).toBe(4);
      }
      const returnedPool = returned.state.dungeon!.monsterPool!;
      expect([...returnedPool.remaining!].sort()).toEqual([...ids].sort());
      expect(returnedPool.active).toBeNull();
      expect(returnedPool.discarded).toEqual([]);
      expect(returned.state.dungeon!.mustLeaveRoomId).toBe(objective.id);
      if (questId === "quest:cove:p009" || questId === "quest:cove:p013") {
        const roomCardId = room.state.dungeon!.roomCards!.active!.cardId;
        expect(returned.state.dungeon!.coveSecuredRoomCardIds).toEqual([roomCardId]);
        expect(returned.state.dungeon!.roomCards!.deck).not.toContain(roomCardId);
        expect(returned.state.dungeon!.roomCards!.discard).not.toContain(roomCardId);
      }
    },
  );

  it("II 级白、黑 Uca Major 引用可按正式地点牌堆部署并开战", () => {
    const start = {
      seed: 17,
      questId: "quest:cove:p006" as const,
      mode: "radiant" as const,
      party: coreParty.map((hero) => ({ ...hero, skillIds: [...hero.skillIds] })),
      contentPacks: [...packs],
    };
    const game = createCoreDungeonQuest(
      start.seed,
      start.questId,
      start.mode,
      coreParty,
      coveSources,
      false,
      null,
      packs,
    );
    const d = game.dungeon!;
    const lair = d.rooms.find((room) => room.kind === "lair")!;
    const roomCard = COVE_APPROVED_ROOM_CARDS[0]!;
    const instances = dungeonMonsterPoolThrough(d.monsterPool!, 2);
    const uca = instances.filter((entry) => entry.cardId.startsWith("monster_large:cove:"));
    const remaining = [...new Set([...uca, ...instances].map((entry) => entry.instanceId))];
    const prepared = applyCommand(
      {
        ...game,
        dungeon: {
          ...d,
          phase: "awaitingRoom",
          position: lair.id,
          rooms: d.rooms.map((room) => (room.id === lair.id ? { ...room, revealed: true } : room)),
          roomCards: {
            ...d.roomCards!,
            deck: COVE_APPROVED_ROOM_CARDS.filter((card) => card.id !== roomCard.id).map(
              (card) => card.id,
            ),
            active: {
              roomId: lair.id,
              cardId: roomCard.id,
              tileId: "room_tile:cove:01",
              blockedReason: "",
            },
          },
          monsterPool: { ...d.monsterPool!, remaining },
        },
      },
      { type: "prepareDungeonMonsters" },
    );
    expect(prepared.events.filter((event) => event.type === "commandRefused")).toEqual([]);
    expect(
      prepared.state.dungeon!.monsterPool!.active!.monsters.map((entry) => [
        entry.instanceId,
        entry.cardId,
        entry.stanceSlots,
      ]),
    ).toEqual([
      ["monster-deck:cove:p018", "monster_large:cove:p001", 2],
      ["monster-deck:cove:p019", "monster_large:cove:p002", 2],
    ]);
    const started = applyCommand(prepared.state, { type: "startDungeonBattle" });
    expect(started.events.filter((event) => event.type === "commandRefused")).toEqual([]);
    const battle = started.state.battle!;
    for (const entry of uca) {
      expect(battle.entities.find((actor) => actor.id === entry.instanceId)).toMatchObject({
        life: 39,
        dodge: 1,
        shuffleResist: true,
        protection: true,
      });
      const card = battle.monsters!.find((monster) => monster.id === entry.cardId)!;
      expect(readMonsterAttackView(card, 1)).toMatchObject({
        status: "ready",
        view: {
          rules: {
            statuses: [
              expect.objectContaining({ kind: "bleed", amount: 3, duration: 3 }),
              expect.objectContaining({ kind: "debuff", duration: 2 }),
            ],
          },
        },
      });
      expect(readMonsterAttackView(card, 2)).toMatchObject({
        status: "ready",
        view: { rules: { statuses: [expect.objectContaining({ kind: "stun", duration: 1 })] } },
      });
    }
  });
});
