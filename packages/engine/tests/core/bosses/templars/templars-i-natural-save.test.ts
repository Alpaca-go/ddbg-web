import { createCoreDungeonQuest } from "../../../../src/shared/dungeon/dungeon-quest-entry";
import type { CoreQuestSources } from "../../../../src/shared/dungeon/dungeon-quest-entry";
import { expect, it } from "vitest";
import { applyCommand } from "../../../../src/shared/core/command";
import type { Command, GameState } from "../../../../src/shared/core/command";
import { coreQuestSources } from "../../../helpers/core-quest";
import { naturalParty, naturalQuest } from "../../../helpers/natural-quest";
import { useCombatProvisions } from "../../../helpers/weald-face-the-threat-natural-prefix";
import {
  computeRuleStateDigest,
  projectRuleStateCore,
} from "../../../../src/shared/quest/rule-state-projection";
import {
  createCompactQuestSave,
  createQuestSave,
  loadQuestSave,
} from "../../../../src/shared/quest/quest-save";
import {
  TEMPLAR_IMPALER_MONSTER_CARD_ID,
  TEMPLAR_WARLORD_MONSTER_CARD_ID,
} from "../../../../src/core/bosses/templars/darkest-templars-skills-acc";

const preTemplarsSources = (): CoreQuestSources => ({
  ...coreQuestSources,
  catalog: {
    ...coreQuestSources.catalog,
    monsters: coreQuestSources.catalog.monsters.filter(
      (c) => c.id !== TEMPLAR_WARLORD_MONSTER_CARD_ID && c.id !== TEMPLAR_IMPALER_MONSTER_CARD_ID,
    ),
  },
});

// 同一种子、同一初始队伍，先集中攻击 Warlord。只记录玩家的走位、姿态和选技。
function templarActions() {
  const impaler = "darkest-mid-boss:quest:p017:0";
  const warlord = "darkest-mid-boss:quest:p017:1";
  const cast =
    (skillId: string) =>
    (targetId: string) =>
    (actorId: string): Command => ({
      type: "playHeroSkill",
      actorId,
      targetId,
      skillId,
      face: "front",
    });
  const move =
    (...path: string[]) =>
    (actorId: string): Command => ({ type: "moveHero", actorId, path });
  const back = (actorId: string): Command => ({
    type: "changeStance",
    actorId,
    direction: "backward",
  });
  const forward = (actorId: string): Command => ({
    type: "changeStance",
    actorId,
    direction: "forward",
  });
  const zeal = cast("hero_skill:core:h01:p004");
  const ifItBleeds = cast("hero_skill:core:h02:p031");
  const pistol = cast("hero_skill:core:h04:p067");
  const shot = cast("hero_skill:core:h04:p073");
  const judgement = cast("hero_skill:core:h05:p088");
  const grace = cast("hero_skill:core:h05:p094");
  const both = (actorId: string): Command => ({
    type: "playHeroSkillTargets",
    actorId,
    skillId: "hero_skill:core:h01:p004",
    targetIds: [impaler, warlord],
  });
  const actions = [
    move("D"),
    zeal(warlord),
    ifItBleeds(warlord),
    cast("hero_skill:core:h02:p034")(warlord),
    pistol(warlord),
    shot(impaler),
    judgement(warlord),
    grace("hero-3"),
    back,
    move("G", "I"),
    both,
    pistol(warlord),
    move("I"),
    judgement(warlord),
    move("G"),
    back,
    zeal(warlord),
    move("J"),
    pistol(impaler),
    shot(warlord),
    judgement(warlord),
    forward,
    ifItBleeds(impaler),
    move("D"),
    forward,
    judgement(impaler),
    grace("hero-1"),
    pistol(impaler),
    forward,
    move("C"),
    zeal(impaler),
    move("D", "C"),
    pistol(impaler),
    move("G", "F"),
    cast("hero_skill:core:h05:p097")("hero-0"),
    zeal(impaler),
    back,
    ifItBleeds(impaler),
    pistol(impaler),
  ];
  return (state: GameState) => {
    const turn = state.battle!.encounter!.turn;
    if (turn.type !== "hero") throw new Error("等待英雄行动");
    const aid = useCombatProvisions(state);
    if (aid) return aid;
    const action = actions.shift();
    if (!action) throw new Error("已用尽六轮行动");
    return action(turn.actorId);
  };
}

it("Templars I从任务起点自然探索、击败与回村；战斗中及回村存档严格回放", () => {
  const start = {
    seed: 5075,
    questId: "quest:p017",
    mode: "radiant",
    party: naturalParty,
    bossEdgeRooms: true,
  } as const;
  const checkpoints: { state: GameState; count: number }[] = [];
  let count = 0;
  const run = naturalQuest(5075, "quest:p017", false, coreQuestSources, 2, {
    heroAction: templarActions(),
    observe(state, command) {
      count++;
      if (
        command.type === "deployTemplarsI" ||
        (state.battle?.roomName === "Templars Room" && command.type === "startBattle")
      )
        checkpoints.push({ state, count });
    },
  });
  expect(run.stopReason).toBeNull();
  expect(run.commands[0]!.type).toBe("rollDungeonProvisions");
  expect(run.commands.filter((c) => c.type === "deployTemplarsI")).toHaveLength(1);
  expect(checkpoints).toHaveLength(2);
  const deployed = checkpoints[0]!.state.battle!;
  expect(
    deployed.entities.find((e) => e.monsterCardId === TEMPLAR_IMPALER_MONSTER_CARD_ID),
  ).toMatchObject({
    life: 77,
    wounds: 0,
    dead: false,
    areaId: "M",
  });
  expect(
    deployed.entities.find((e) => e.monsterCardId === TEMPLAR_WARLORD_MONSTER_CARD_ID),
  ).toMatchObject({
    life: 66,
    wounds: 0,
    dead: false,
    areaId: "C",
  });
  const started = checkpoints[1]!.state.battle!;
  expect(started.encounter!.deck).toHaveLength(8);
  expect(run.state.dungeon).toMatchObject({
    bossQuestVictory: true,
    phase: "exited",
  });
  expect(run.state.dungeon!.questSummary).toMatchObject({
    xpPerHero: 3,
    stagecoachXp: 3,
    awarded: false,
  });
  expect(run.events.some((e) => e.type === "battleFinished" && e.outcome === "victory")).toBe(true);
  for (const checkpoint of checkpoints) {
    const save = createQuestSave(
      start,
      run.commands.slice(0, checkpoint.count),
      checkpoint.state,
      coreQuestSources,
    );
    expect(loadQuestSave(JSON.parse(JSON.stringify(save)), coreQuestSources).game).toEqual(
      checkpoint.state,
    );
    const forged = JSON.parse(JSON.stringify(save));
    forged.snapshot.battle.entities.find(
      (e: { monsterCardId?: string }) => e.monsterCardId === TEMPLAR_IMPALER_MONSTER_CARD_ID,
    ).wounds++;
    expect(() => loadQuestSave(forged, coreQuestSources)).toThrow();
  }
  const rooms = run.state.dungeon!.roomCards!;
  expect(rooms.discard).toEqual([]);
  expect(rooms.deck).toHaveLength(8);
  const v1 = createQuestSave(start, run.commands, run.state, coreQuestSources);
  const v2 = createCompactQuestSave(start, run.commands, run.state, coreQuestSources);
  const old = (id: string) => ({
    ...run.state,
    dungeon: { ...run.state.dungeon!, roomCards: { ...rooms, discard: [id] } },
  });
  const compact = (game: GameState) => ({
    ...v2,
    snapshot: projectRuleStateCore(game),
    stateDigest: computeRuleStateDigest(game),
  });
  const load = (save: unknown) =>
    loadQuestSave(JSON.parse(JSON.stringify(save)), coreQuestSources).game;
  // 旧版误将专属首领房丢入普通弃牌堆，不能把另一任务的首领房当作兼容格式。
  const previous = old("room:darkest:09");
  expect(load({ ...v1, snapshot: previous })).toEqual(run.state);
  expect(load(compact(previous))).toEqual(run.state);
  expect(() => load(compact(old("room:darkest:10")))).toThrow(/快照与回放不一致/);
  let game = load(v2);
  const commands: Command[] = [...run.commands];
  const before = game.dungeon!;
  for (const type of ["beginReturnToHamlet", "finishReturnToHamlet"] as const) {
    const command = { type };
    const result = applyCommand(game, command);
    expect(result.events.some((e) => e.type === "commandRefused")).toBe(false);
    game = result.state;
    commands.push(command);
  }
  expect(game.dungeon!.phase).toBe("inHamlet");
  expect(game.dungeon!.heroes.map((h) => h.xp)).toEqual(before.heroes.map((h) => (h.xp ?? 0) + 3));
  expect(game.dungeon!.stagecoachXp).toBe((before.stagecoachXp ?? 0) + 3);
  const saved = createQuestSave(start, commands, game, coreQuestSources);
  expect(loadQuestSave(JSON.parse(JSON.stringify(saved)), coreQuestSources).game).toEqual(game);
  const forged = JSON.parse(JSON.stringify(saved));
  forged.snapshot.dungeon.gold++;
  expect(() => loadQuestSave(forged, coreQuestSources)).toThrow();
  expect(applyCommand(game, { type: "finishReturnToHamlet" }).state).toBe(game);
}, 120000);

it("preTemplars旧目录须完整重放后升级；篡改拒绝", () => {
  const start = {
    seed: 5075,
    questId: "quest:p017",
    mode: "radiant",
    party: naturalParty,
    bossEdgeRooms: true,
  } as const;
  const previous = preTemplarsSources();
  const oldGame = createCoreDungeonQuest(
    5075,
    start.questId,
    start.mode,
    start.party,
    previous,
    true,
  );
  const saved = createQuestSave(start, [], oldGame, previous);
  expect(
    loadQuestSave(JSON.parse(JSON.stringify(saved)), coreQuestSources, [previous]).game,
  ).toEqual(
    createCoreDungeonQuest(5075, start.questId, start.mode, start.party, coreQuestSources, true),
  );
  for (const field of ["gold", "cursor"] as const) {
    const forged = JSON.parse(JSON.stringify(saved));
    forged.snapshot.dungeon[field]++;
    expect(() => loadQuestSave(forged, coreQuestSources, [previous])).toThrow();
  }
}, 30000);
