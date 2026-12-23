import { describe, expect, it } from "vitest";
import { loadNormalizedCorebox } from "../../../../data/src/core/write";
import { applyAncestor1ImperfectReflectionDeath } from "../../../src/core/bosses/ancestor/ancestor1-reflections-death";
import { IMPERFECT_REFLECTION_MONSTER_CARD_ID } from "../../../src/core/bosses/ancestor/ancestor1-reflections-guard";
import { ANCESTOR_2_MONSTER_CARD_ID } from "../../../src/core/bosses/ancestor/ancestor2-swift-teleportation";
import { expandDarkestMidBossInitiativeDeckSides } from "../../../src/core/bosses/darkest/darkest-mid-boss-deploy";
import { ensureDarkestMidBossScriptsRegistered } from "../../../src/core/bosses/darkest/darkest-mid-boss-scripts";
import { expandFanaticIInitiativeDeckSides } from "../../../src/core/bosses/fanatic/fanatic-i-combat-runtime";
import { ensureFanaticIBossScriptRegistered } from "../../../src/core/bosses/index";
import { clearFinalFormCompanions } from "../../../src/core/bosses/final/gestating-heart-summon";
import { clearMammothCystCompanions } from "../../../src/core/bosses/mammoth-cyst/darkest-mammoth-cyst-combat-runtime";
import { createBattleState } from "../../../src/shared/battle/battle";
import { nextBattleRoll } from "../../../src/shared/battle/battle-roll";
import { applyCommand, type GameState } from "../../../src/shared/core/command";
import type { MonsterCardView } from "../../../src/shared/core/monster-skill";
import { selectMonsterSkill } from "../../../src/shared/core/monster-stance";
import { createCoreDungeonQuest } from "../../../src/shared/dungeon/dungeon-quest-entry";
import { coreParty, coreQuestSources } from "../../helpers/core-quest";
import { finalPreparationFixture } from "../../helpers/final-preparation";

const coreData = loadNormalizedCorebox();

describe("核心盒首领机制与伴随怪结算审计回归测试", () => {
  it("狂热者火刑架被摧毁后仍维持每轮 3 张怪物先攻牌；圣殿骑士按存活主体数量每只 2 张先攻牌", () => {
    ensureFanaticIBossScriptRegistered();
    ensureDarkestMidBossScriptsRegistered();

    const fanaticCard = coreData.monster_large.cards.find(
      (c) => c.id === "monster_large:p008",
    )! as unknown as MonsterCardView;
    const pyreCard = coreData.monster_large.cards.find(
      (c) => c.id === "monster_large:p011",
    )! as unknown as MonsterCardView;
    const fanaticOnly = createBattleState(7, {
      heroStats: [],
      skills: [],
      monsters: [fanaticCard, pyreCard],
      areas: [{ id: "A", elevation: "normal", adjacent: [], capacity: 6 }],
      entities: [
        {
          id: "fanatic",
          side: "monster",
          hero: null,
          monsterCardId: fanaticCard.id,
          life: fanaticCard.life!,
          dodge: 0,
          areaId: "A",
          stance: "aggressive",
          stanceSlots: 2,
          wounds: 0,
          skillIds: [],
          guard: false,
          dead: false,
          bleed: [],
          blight: [],
        },
        {
          id: "pyre",
          side: "monster",
          hero: null,
          monsterCardId: pyreCard.id,
          life: pyreCard.life!,
          dodge: 0,
          areaId: "A",
          stance: "ranged",
          stanceSlots: 2,
          wounds: pyreCard.life!,
          skillIds: [],
          guard: false,
          dead: true,
          bleed: [],
          blight: [],
        },
      ],
      light: 5,
    });
    const fanaticGame: GameState = {
      ...fanaticOnly,
      dungeon: {
        ...createCoreDungeonQuest(7, "quest:p019", "standard", coreParty, coreQuestSources)
          .dungeon!,
        activeBossThreatScriptId: "boss:ruins:fanatic:1",
        faceTheThreatEmbarkPlan: {
          questId: "quest:p019",
          resolvedScriptId: "boss:ruins:fanatic:1",
          roomCardId: "room:ruins:13",
        } as never,
      },
    };
    const fanaticDeck = expandFanaticIInitiativeDeckSides(
      ["hero", "hero", "hero", "hero", "monster"],
      fanaticGame.battle!,
      fanaticGame,
    );
    expect(fanaticDeck.filter((s) => s === "monster")).toHaveLength(3);

    // Templars：击杀其中一只后，剩余 1 只存活圣殿骑士只保留 2 张怪物先攻牌（而非 4 张）
    const templarsQuest = createCoreDungeonQuest(
      7,
      "quest:p017",
      "radiant",
      coreParty,
      coreQuestSources,
    );
    const objRoom = templarsQuest.dungeon!.rooms.find((r) => r.kind === "objective")!;
    const prepped = applyCommand(
      {
        ...templarsQuest,
        dungeon: { ...templarsQuest.dungeon!, phase: "awaitingRoom", position: objRoom.id },
      },
      { type: "prepareDungeonBattle" },
    ).state;
    const deployed = applyCommand(prepped, { type: "deployTemplarsI" }).state;
    const oneTemplarDead: GameState = {
      ...deployed,
      battle: {
        ...deployed.battle!,
        entities: deployed.battle!.entities.map((e) =>
          e.id === "darkest-mid-boss:quest:p017:1" ? { ...e, dead: true, wounds: e.life! } : e,
        ),
      },
    };
    const templarsDeck = expandDarkestMidBossInitiativeDeckSides(
      ["hero", "hero", "hero", "hero", "monster"],
      oneTemplarDead.battle!,
      oneTemplarDead,
    );
    expect(templarsDeck.filter((s) => s === "monster")).toHaveLength(2);
  });

  it("猛犸囊肿与终局先祖第一形态/孕育之心死亡时自动清除伴随怪；多只不完美倒影同次死亡按只数累计 10 点伤害", () => {
    ensureDarkestMidBossScriptsRegistered();
    const base = finalPreparationFixture("quest:p016");
    const begun = applyCommand(base, { type: "beginFinalPreparation" }).state;
    const ready: GameState = {
      ...begun,
      dungeon: {
        ...begun.dungeon!,
        finalBattleProvisions: "ready",
        hamlet: {
          ...begun.dungeon!.hamlet!,
          phase: "preparationComplete",
          remainingDays: 0,
          day: 4,
        },
      },
    };
    const deployed = applyCommand(applyCommand(ready, { type: "prepareFinalBattleForms" }).state, {
      type: "deployFinalBattleForm",
    }).state;

    // 构造两只 Imperfect Reflection 同次被范围技能击杀：Ancestor 1 应承受 20 点伤口（10 * 2）
    const ancestorEntity = deployed.battle!.entities.find((e) => e.id === "final-ancestor1-actor")!;
    const twoImperfects: GameState = {
      ...deployed,
      battle: {
        ...deployed.battle!,
        entities: deployed.battle!.entities.map((e) =>
          e.id.startsWith("final-ancestor1-support-")
            ? { ...e, monsterCardId: IMPERFECT_REFLECTION_MONSTER_CARD_ID, dead: true }
            : e,
        ),
      },
    };
    const afterDoubleDeath = applyAncestor1ImperfectReflectionDeath(
      { state: twoImperfects, events: [] },
      ["final-ancestor1-support-0", "final-ancestor1-support-1"],
    );
    expect(
      afterDoubleDeath.result.state.battle!.entities.find((e) => e.id === ancestorEntity.id)!
        .wounds,
    ).toBe(20);

    // Ancestor 1 本体死亡时，场上仍存活的倒影一同标记死亡
    const bossKilled: GameState = {
      ...deployed,
      battle: {
        ...deployed.battle!,
        entities: deployed.battle!.entities.map((e) =>
          e.id === ancestorEntity.id ? { ...e, dead: true, wounds: e.life! } : e,
        ),
      },
    };
    const clearedFinal = clearFinalFormCompanions({ state: bossKilled, events: [] }, [
      ancestorEntity.id,
    ]);
    expect(
      clearedFinal.result.state
        .battle!.entities.filter((e) => e.side === "monster")
        .every((e) => e.dead),
    ).toBe(true);

    // Mammoth Cyst 本体死亡时，伴随 White Cell Stalk 一同标记死亡
    const mammothQuest = createCoreDungeonQuest(
      7,
      "quest:p018",
      "radiant",
      coreParty,
      coreQuestSources,
    );
    const room = mammothQuest.dungeon!.rooms.find((r) => r.kind === "objective")!;
    const mammothPrep = applyCommand(
      {
        ...mammothQuest,
        dungeon: { ...mammothQuest.dungeon!, phase: "awaitingRoom", position: room.id },
      },
      { type: "prepareDungeonBattle" },
    ).state;
    const mammothDep = applyCommand(mammothPrep, { type: "deployMammothCystI" }).state;
    const cystId = mammothDep.battle!.entities.find((e) => e.side === "monster")!.id;
    const withStalkKilledBoss: GameState = {
      ...mammothDep,
      battle: {
        ...mammothDep.battle!,
        entities: [
          ...mammothDep.battle!.entities.map((e) =>
            e.id === cystId ? { ...e, dead: true, wounds: e.life! } : e,
          ),
          {
            id: "stalk-1",
            side: "monster",
            hero: null,
            monsterCardId: "monster_medium:p104",
            life: 16,
            dodge: 4,
            areaId: "B",
            stance: "defensive",
            stanceSlots: 1,
            wounds: 0,
            skillIds: [],
            guard: false,
            dead: false,
            bleed: [],
            blight: [],
          },
        ],
      },
    };
    const clearedMammoth = clearMammothCystCompanions({ state: withStalkKilledBoss, events: [] }, [
      cystId,
    ]);
    expect(clearedMammoth.result.state.battle!.entities.find((e) => e.id === "stalk-1")?.dead).toBe(
      true,
    );
  });

  it("终局先祖第二形态在开战射程外时按 Speed 移入射程并完成攻击与回合末瞬移，不再报错拒绝", () => {
    const base = finalPreparationFixture("quest:p017");
    const begun = applyCommand(base, { type: "beginFinalPreparation" }).state;
    const ready: GameState = {
      ...begun,
      dungeon: {
        ...begun.dungeon!,
        finalBattleProvisions: "ready",
        hamlet: {
          ...begun.dungeon!.hamlet!,
          phase: "preparationComplete",
          remainingDays: 0,
          day: 4,
        },
      },
    };
    const deployed = applyCommand(applyCommand(ready, { type: "prepareFinalBattleForms" }).state, {
      type: "deployFinalBattleForm",
    }).state;
    const started = applyCommand(deployed, { type: "startBattle" }).state;
    const boss = started.battle!.entities.find(
      (e) => e.monsterCardId === ANCESTOR_2_MONSTER_CARD_ID,
    )!;
    const card = started.battle!.monsters!.find((c) => c.id === ANCESTOR_2_MONSTER_CARD_ID)!;

    // 对齐选招骰至 slot 3（射程 0，而开局 Boss 在 E，四名英雄在 K/I/C，均不在同一区域）
    let cursor = started.battle!.rngCursor;
    while (
      selectMonsterSkill(card, ["aggressive", "defensive"], nextBattleRoll(started.seed, cursor))
        .status !== "selected" ||
      (
        selectMonsterSkill(
          card,
          ["aggressive", "defensive"],
          nextBattleRoll(started.seed, cursor),
        ) as { skillSlot: number }
      ).skillSlot !== 3
    ) {
      cursor += 1;
    }

    let game: GameState = {
      ...started,
      battle: {
        ...started.battle!,
        rngCursor: cursor,
        encounter: {
          round: 1,
          deck: ["hero", "monster"],
          actedIds: [],
          turn: { type: "monster", actorId: boss.id },
        },
      },
    };

    let res = applyCommand(game, { type: "prepareMonsterAction", actorId: boss.id });
    expect(res.events.some((e) => e.type === "commandRefused")).toBe(false);
    for (
      let step = 0;
      (res.pendingChoice ||
        res.state.battle?.monsterAction ||
        res.state.battle?.shuffleIntents.length) &&
      step < 20;
      step++
    ) {
      game = res.state;
      if (res.pendingChoice) {
        res = applyCommand(game, {
          type: "resolveChoice",
          choiceId: res.pendingChoice.id,
          optionId: res.pendingChoice.options[0]!.id,
        });
      } else if (game.battle!.shuffleIntents.length) {
        res = applyCommand(game, { type: "resolveShuffles" });
      } else if (game.battle!.monsterAction?.positioned) {
        const ma = game.battle!.monsterAction;
        res = applyCommand(game, {
          type: "playMonsterSkill",
          actorId: ma.actorId,
          skillSlot: ma.skillSlot,
          targetId: ma.targetId,
        });
      } else {
        break;
      }
      expect(res.events.some((e) => e.type === "commandRefused")).toBe(false);
    }
    expect(res.state.battle!.encounter!.turn.type).not.toBe("monster");
  });
});
