import { describe, expect, it } from "vitest";
import coveCurio from "../../../data/normalized/extension/cove/curio.json";
import coveRoom from "../../../data/normalized/extension/cove/room.json";
import coveMedium from "../../../data/normalized/extension/cove/monster_medium.json";
import { coveCurioFileSchema } from "../../../data/src/shared/curios/curio";
import { coveRoomFileSchema } from "../../../data/src/cove/rooms/room";
import { normalizedMonsterMediumFileSchema } from "../../../data/src/shared/schema";
import { COVE_MONSTER_CATALOG_EXCLUSIONS } from "../../../data/src/cove/monsters/excluded-monsters";
import {
  pickEmbarkQuestMapLayout,
  sandboxExpeditionEmbarkBlockReason,
} from "../../../data/src/shared/quests/quest-map-pairing";
import { asQuestMapPairingQuest, basicQuests } from "../../../data/src/shared/quests/basic-quests";
import { roomDistributionTokenTotal } from "../../../data/src/shared/quests/dungeon-layout";
import { printSourceIcon } from "../../../data/src/shared/print-icons";
import { rebuildLocationQuestDecks } from "../../src/shared/quest/location-quest-sources";
import type { MonsterPoolDeckState } from "../../src/shared/core/monster-pool-runtime";
import { dungeonMonsterPoolThrough } from "../../src/shared/core/monster-pool-runtime";
import { applyCommand } from "../../src/shared/core/command";
import {
  COVE_LEVEL_ONE_COMBAT_CARD_IDS,
  COVE_PELAGIC_GROUPER_CARD_ID,
  COVE_PELAGIC_SHAMAN_CARD_ID,
} from "../../../data/src/cove/monsters/monster-pool";
import { nextBattleRoll } from "../../src/shared/dungeon/encounter";
import { readMonsterAttackView } from "../../src/shared/core/monster-skill";
import { readMonsterSelfStatuses } from "../../src/shared/core/monster-self-status";
import { createQuestSave, loadQuestSave } from "../../src/shared/quest/quest-save";
import { createCoreDungeonQuest } from "../../src/shared/dungeon/dungeon-quest-entry";
import { coreParty, coreQuestSources } from "../helpers/core-quest";
import { COVE_APPROVED_ROOM_CARDS } from "../../src/cove/rooms/room-catalog";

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

describe("Cove I 级开图出征（整合分支）", () => {
  it("六种核准怪从正式地点牌堆部署并开战", () => {
    const game = createCoreDungeonQuest(
      17,
      "quest:cove:p002",
      "radiant",
      coreParty,
      coveSources,
      true,
      "full",
      packs,
    );
    const d = game.dungeon!;
    const lair = d.rooms.find((room) => room.kind === "lair")!;
    const roomCard = COVE_APPROVED_ROOM_CARDS[0]!;
    const pool = d.monsterPool!;
    const catalog = dungeonMonsterPoolThrough(pool, 1);
    const ground = {
      ...game,
      dungeon: {
        ...d,
        phase: "awaitingRoom" as const,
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
      },
    };
    for (const cardId of COVE_LEVEL_ONE_COMBAT_CARD_IDS) {
      const local = catalog.filter((entry) => entry.cardId === cardId);
      const common = catalog.filter(
        (entry) =>
          !entry.cardId.includes(":cove:") &&
          d.battleCatalog!.monsters.some(
            (card) => card.id === entry.cardId && !card.verification.unverified,
          ),
      );
      const first = [...local, ...common];
      const remaining = [...new Set([...first, ...catalog].map((entry) => entry.instanceId))];
      const deployed = applyCommand(
        {
          ...ground,
          dungeon: { ...ground.dungeon, monsterPool: { ...pool, remaining } },
        },
        { type: "prepareDungeonMonsters" },
      );
      expect(deployed.events.filter((event) => event.type === "commandRefused")).toEqual([]);
      expect(
        deployed.state.dungeon?.monsterPool?.active?.monsters.some(
          (entry) => entry.cardId === cardId,
        ),
      ).toBe(true);
      const started = applyCommand(deployed.state, { type: "startDungeonBattle" });
      expect(started.events.filter((event) => event.type === "commandRefused")).toEqual([]);
      expect(started.state.battle?.entities.some((entry) => entry.monsterCardId === cardId)).toBe(
        true,
      );
      const card = started.state.battle!.monsters!.find((entry) => entry.id === cardId)!;
      if (cardId === COVE_PELAGIC_GROUPER_CARD_ID) {
        expect(card).toMatchObject({
          life: 9,
          speed: 2,
          dodge: 1,
          stanceGroups: [
            { stances: ["aggressive", "defensive"], skill: 1 },
            { stances: ["ranged", "support"], skill: 2 },
          ],
          resistances: [{ key: "bleed_resist", naming: "confirmed" }],
        });
      } else if (cardId === COVE_PELAGIC_SHAMAN_CARD_ID) {
        expect(card).toMatchObject({ life: 8, speed: 3, dodge: 1 });
        expect(readMonsterAttackView(card, 1)).toMatchObject({
          status: "ready",
          view: { rules: { target: { stress: { amount: 1 } } } },
        });
        const battle = started.state.battle!;
        const shaman = battle.entities.find((entry) => entry.monsterCardId === cardId)!;
        const ally = battle.entities.find(
          (entry) => entry.side === "monster" && entry.id !== shaman.id,
        )!;
        const nextArea = battle.areas.find((area) => area.id === shaman.areaId)!.adjacent[0]!;
        let rngCursor = battle.rngCursor;
        const state = {
          ...started.state,
          battle: {
            ...battle,
            entities: battle.entities.map((entry) =>
              entry.id === shaman.id
                ? { ...entry, stance: "defensive" as const }
                : entry.id === ally.id
                  ? { ...entry, stance: "aggressive" as const, wounds: 2, areaId: nextArea }
                  : entry,
            ),
            encounter: {
              round: 1,
              deck: ["hero" as const],
              actedIds: [],
              turn: { type: "monster" as const, actorId: shaman.id },
            },
          },
        };
        while (nextBattleRoll(state.seed, rngCursor) < 6) rngCursor++;
        const support = applyCommand(
          { ...state, battle: { ...state.battle, rngCursor } },
          { type: "autoMonsterTurn", actorId: shaman.id },
        );
        expect(support.events).toContainEqual(
          expect.objectContaining({
            type: "monsterSupportResolved",
            targetId: ally.id,
            heal: 2,
            statuses: [{ kind: "buff", duration: 2 }],
          }),
        );
        expect(support.state.battle!.rngCursor).toBe(rngCursor + 1);
        const melee = applyCommand(
          {
            ...state,
            battle: {
              ...state.battle,
              entities: state.battle.entities.map((entry) =>
                entry.id === shaman.id ? { ...entry, stance: "aggressive" as const } : entry,
              ),
            },
          },
          { type: "prepareMonsterAction", actorId: shaman.id },
        );
        expect(melee.state.battle?.monsterAction).toMatchObject({
          skillSlot: 3,
          selectionRoll: null,
        });
        expect(melee.state.battle!.rngCursor).toBe(battle.rngCursor);
      } else if (cardId === "monster_medium:cove:p016") {
        expect(card).toMatchObject({ innateProtection: true, rules: { shuffleResist: true } });
        expect(readMonsterAttackView(card, 1)).toMatchObject({
          status: "ready",
          view: {
            rules: {
              statuses: [expect.objectContaining({ kind: "bleed", amount: 2, duration: 2 })],
            },
          },
        });
        expect(readMonsterSelfStatuses(card, 2)).toMatchObject({
          status: "ready",
          effects: [
            expect.objectContaining({ kind: "guard", duration: 1 }),
            expect.objectContaining({ kind: "buff", duration: 2 }),
          ],
        });
      } else if (cardId === "monster_medium:cove:p004") {
        expect(card).toMatchObject({ life: 10, speed: 1, dodge: 0 });
        for (const skill of card.skills)
          expect(readMonsterAttackView(card, skill.slot)).toMatchObject({
            status: "ready",
            view: { rules: { target: { stress: { amount: 1 } } } },
          });
      } else {
        for (const skill of card.skills)
          expect(readMonsterAttackView(card, skill.slot)).toMatchObject({
            status: "ready",
            view: {
              targetDisease: true,
              rules: {
                statuses: expect.arrayContaining([
                  expect.objectContaining({ kind: "debuff", scope: "target" }),
                ]),
              },
            },
          });
      }
    }
  });

  it.each([[COVE_LEVEL_ONE_COMBAT_CARD_IDS], [[COVE_PELAGIC_SHAMAN_CARD_ID]]] as const)(
    "Cove 出征可重放旧占位存档 %j，玩家状态仍严格比对",
    (legacyIds) => {
      const start = {
        seed: 17,
        questId: "quest:cove:p002" as const,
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
      const save = createQuestSave(start, [], game, coveSources);
      const old = structuredClone(save);
      const snapshot = old.snapshot as unknown as typeof game;
      const d = snapshot.dungeon!;
      const restoredOld = {
        ...old,
        snapshot: {
          ...snapshot,
          dungeon: {
            ...d,
            questDistribution: {
              ...d.questDistribution!,
              source: d.questDistribution!.source.replace(
                `, ${printSourceIcon("extension/cove/raw/quest.json:quest:cove:p001:front:10")}→dark`,
                "",
              ),
            },
            battleCatalog: {
              ...d.battleCatalog!,
              monsters: d.battleCatalog!.monsters.map((card) =>
                (legacyIds as readonly string[]).includes(card.id)
                  ? {
                      id: card.id,
                      name: card.name,
                      level: 1,
                      life: 1,
                      dodge: 0,
                      speed: 0,
                      stanceSlots: 1,
                      type_position_tags: card.type_position_tags,
                      stanceGroups: [],
                      resistances: [],
                      immunities: [],
                      skills: [],
                      verification: { unverified: true },
                    }
                  : card,
              ),
            },
            monsterPool: {
              ...d.monsterPool!,
              coveInstances: d.monsterPool!.coveInstances!.map((entry) => ({
                ...entry,
                combatReady:
                  entry.combatReady && !(legacyIds as readonly string[]).includes(entry.cardId),
              })),
            },
          },
        },
      };
      expect(loadQuestSave(restoredOld, coveSources).game).toEqual(
        loadQuestSave(save, coveSources).game,
      );
      restoredOld.snapshot.dungeon.gold++;
      expect(() => loadQuestSave(restoredOld, coveSources)).toThrow(/快照与回放不一致/);
    },
  );
  it("未选 Cove 包时不重建地点牌堆", () => {
    expect(() => rebuildLocationQuestDecks(coveSources, "cove", 1, ["core"])).toThrow(/Cove/);
  });

  it("core+cove 可登记怪物/奇物/房间牌堆", () => {
    const decks = rebuildLocationQuestDecks(coveSources, "cove", 1, packs);
    expect(decks.curios.filter((c) => c.id.startsWith("curio:cove:"))).toHaveLength(16);
    const pool = decks.monsterPool as MonsterPoolDeckState;
    expect(pool.location).toBe("cove");
    expect(pool.coveInstances).toHaveLength(17);
    expect(COVE_APPROVED_ROOM_CARDS).toHaveLength(9);
  });

  it("p003 底栏共 8 枚（empty×3 含灰色角标读法）可沙盒开图", () => {
    const quest = basicQuests.find((q) => q.id === "quest:cove:p003")!;
    expect(quest.distribution.counts.find((c) => c.kind === "empty")?.count).toBe(3);
    expect(roomDistributionTokenTotal(quest.distribution)).toBe(8);
    expect(sandboxExpeditionEmbarkBlockReason("cove", quest.id, packs)).toBeNull();
    expect(() => pickEmbarkQuestMapLayout(asQuestMapPairingQuest(quest), 17)).not.toThrow();
    const game = createCoreDungeonQuest(
      17,
      "quest:cove:p003",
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

  it("p005 底栏共 8 枚可过 QuestMap 校验并沙盒开图", () => {
    const quest = basicQuests.find((q) => q.id === "quest:cove:p005")!;
    expect(roomDistributionTokenTotal(quest.distribution)).toBe(8);
    expect(sandboxExpeditionEmbarkBlockReason("cove", quest.id, packs)).toBeNull();
    expect(() => pickEmbarkQuestMapLayout(asQuestMapPairingQuest(quest), 42)).not.toThrow();
    const game = createCoreDungeonQuest(
      99,
      "quest:cove:p005",
      "radiant",
      coreParty,
      coveSources,
      true,
      "full",
      packs,
    );
    const d = game.dungeon!;
    expect(d.roomCards!.cards.every((c) => c.id.startsWith("room:cove:"))).toBe(true);
    expect(d.monsterPool!.location).toBe("cove");
    expect(d.rooms).toHaveLength(8);
    expect(d.phase).toBe("awaitingProvisions");
  });

  it("p004 底栏满 8（含 lair×3）可沙盒开图", () => {
    const quest = basicQuests.find((q) => q.id === "quest:cove:p004")!;
    expect(roomDistributionTokenTotal(quest.distribution)).toBe(8);
    expect(sandboxExpeditionEmbarkBlockReason("cove", quest.id, packs)).toBeNull();
    expect(() => pickEmbarkQuestMapLayout(asQuestMapPairingQuest(quest), 1)).not.toThrow();
    const game = createCoreDungeonQuest(
      1,
      "quest:cove:p004",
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
});
