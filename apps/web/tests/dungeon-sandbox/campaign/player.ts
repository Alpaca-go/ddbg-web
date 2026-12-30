import {
  blacksmithOptions,
  currentHamletHero,
  hamletActionOptions,
  isQuestProvisionId,
  readHeroProfile,
  type Command,
  type GameState,
  type PendingChoice,
} from "@ddbg/engine";
import {
  heroSkillOptions,
  monsterSkillOptions,
  startBattleCommand,
} from "../../../src/battle/battle-command-options";
import { campaignAction } from "../../../src/dungeon-sandbox/campaign-action";
import {
  advanceActCommand,
  initialThreatCommand,
} from "../../../src/dungeon-sandbox/campaign-options";
import {
  simpleOrders,
  type HeroAction,
  type Mission,
  type Order,
  type fight,
  type use,
} from "./choices";

export type Progress = Parameters<typeof campaignAction>[0];
export function pending(game: GameState): PendingChoice | null | undefined {
  const d = game.dungeon!;
  return (
    game.inventoryOverflowHold?.choice ??
    game.trinketChoice?.choice ??
    d.deathTrinketChoice ??
    d.replacementPreparation?.choice ??
    game.battle?.pending?.choice ??
    d.pending
  );
}

function address<T>(list: readonly T[], index: number): T {
  const target = list[index - 1];
  if (target === undefined) throw new Error(`第 ${index} 项超出当前 ${list.length} 项`);
  return target;
}
function provision(game: GameState, order: ReturnType<typeof use>): Command {
  const b = game.battle,
    d = game.dungeon!;
  const pool = b ? b.provisions : d.explorationSetup?.provisions;
  const item = pool?.find((p) => p.face === order.face && !isQuestProvisionId(p.id));
  if (!item) throw new Error("缺少可用补给 " + order.face);
  const target = b ? address(b.entities, order.target) : address(d.heroes, order.target);
  return { type: "useProvision", provisionId: item.id, targetId: target.id, effect: order.effect };
}

function heroCommand(game: GameState, actorId: string, action: HeroAction): Command {
  if (typeof action === "string") return { type: "changeStance", actorId, direction: action };
  if (action.kind === "move") return { type: "moveHero", actorId, path: action.path };
  if (action.kind === "supply") return provision(game, action);
  const entities = game.battle!.entities;
  const actor = entities.find((e) => e.id === actorId)!;
  const skillId = address(actor.skillIds, action.slot);
  const target = (n: number) => address(entities, n).id;
  return action.kind === "skill"
    ? {
        type: "playHeroSkill",
        ...heroSkillOptions,
        actorId,
        skillId,
        targetId: target(action.target),
      }
    : {
        type: "playHeroSkillTargets",
        ...heroSkillOptions,
        actorId,
        skillId,
        targetIds: action.targets.map(target),
      };
}

export function playMissions(
  initial: Progress,
  missions: readonly Mission[],
  quick: boolean,
  observe: (current: Progress) => Progress,
) {
  let player = initial;
  let options: Record<string, number[]> = {};
  function fail(message: string): never {
    const { game, commands } = player;
    throw new Error(
      `种子 ${game.seed} · 第 ${commands.length + 1} 步 · ${game.dungeon?.questDistribution?.questId} · ${game.dungeon?.phase} · ${message}`,
    );
  }
  function submit(command: Command) {
    const next = campaignAction(player, command, quick);
    const refusal = next.events.find((e) => e.type === "commandRefused");
    if (refusal || next.commands.length <= player.commands.length)
      fail(command.type + " " + (refusal?.message ?? "没有推进"));
    player = observe(next);
  }
  function step(command: Command) {
    submit(command);
    // 这里扮演作出选择的测试玩家。自动战斗仍须把每个决定交回玩家。
    for (let i = 0; i < 128; i++) {
      const choice = pending(player.game);
      if (!choice) return;
      const topic = choice.id.split(/[:|]/, 1)[0]!;
      const answers = options[topic];
      const index =
        choice.options.length === 1 || !answers
          ? 1
          : (answers.shift() ?? fail("缺少选择 " + choice.prompt));
      submit({
        type: "resolveChoice",
        choiceId: choice.id,
        optionId: address(choice.options, index).id,
      });
    }
    fail("连续决定未结束");
  }
  function battle({ entry, rounds }: ReturnType<typeof fight>) {
    if (entry === "deployFinalBattleForm") step({ type: entry, startBattle: true });
    else {
      step({ type: "prepareDungeonBattle" });
      if (entry === "room") {
        step({ type: "prepareDungeonMonsters" });
        step({ type: "startDungeonBattle" });
      } else step({ type: entry });
      step(startBattleCommand);
    }
    const actions = rounds.map((round) => [...round]);
    for (let i = 0; i < 600; i++) {
      const b = player.game.battle!,
        encounter = b.encounter!,
        turn = encounter.turn;
      if (b.shuffleIntents.length) step({ type: "resolveShuffles" });
      else if (turn.type === "awaitingInitiative") step({ type: "drawInitiative" });
      else if (turn.type === "hero") {
        const action =
          actions[encounter.round - 1]?.shift() ??
          fail("缺少第 " + encounter.round + " 轮的英雄操作 " + turn.actorId);
        step(heroCommand(player.game, turn.actorId, action));
      } else if (turn.type === "monster") {
        const actorId = turn.actorId;
        const attack = b.monsterAction;
        if (!attack) step({ type: "prepareMonsterAction", actorId });
        else if (!attack.positioned) step({ type: "moveMonsterToRange", actorId });
        else
          step({
            type: "playMonsterSkill",
            ...monsterSkillOptions,
            actorId,
            targetId: attack.targetId,
            skillSlot: attack.skillSlot,
          });
      } else {
        if (actions.some((list) => list.length)) fail("战斗提前结束 " + entry);
        step({ type: "finishDungeonBattle" });
        return;
      }
    }
    fail("战斗未在预期步骤内结束");
  }
  function order(input: Order) {
    const game = player.game,
      d = game.dungeon!;
    if (typeof input === "string") {
      switch (input) {
        case "explore":
          step({ type: "beginDungeonExploration" });
          return step({ type: "rollDungeonExploration" });
        case "return":
          step({ type: "leaveDungeon" });
          step({ type: "summarizeDungeonQuest" });
          return step({ type: "beginReturnToHamlet" });
        case "advance":
          return step(advanceActCommand(d));
        case "guild":
          return step({ type: "visitGuild", actorId: currentHamletHero(game)!.id });
        default:
          return step({ type: simpleOrders[input] });
      }
    }
    switch (input.kind) {
      case "fight":
        return battle(input);
      case "supply":
        return step(provision(game, input));
      case "upgrade":
        return step({ type: "upgradeHamletBuilding", building: input.building });
      case "hamlet":
        return step(address(hamletActionOptions(game), input.option).command);
      case "smith":
        return step(address(blacksmithOptions(game), input.option).command);
      case "stances":
        return step({
          type: d.hamlet ? "setHamletStances" : "setDungeonStances",
          heroIds: input.order.map((n) => address(d.heroes, n).id),
        });
      case "equip": {
        const actorId = address(d.heroes, input.hero).id;
        const skills =
          readHeroProfile(game, actorId)?.skills ?? fail("找不到待装备技能 " + actorId);
        return step({
          type: "setEquippedSkills",
          actorId,
          skillIds: input.slots.map((n) => address(skills, n).base.id),
        });
      }
    }
  }
  step(initialThreatCommand(initial.game.dungeon!));
  for (const mission of missions) {
    if (player.game.dungeon?.questDistribution?.questId !== mission.quest)
      fail("预计出征 " + mission.quest);
    options = Object.fromEntries(
      Object.entries(mission.answers ?? {}).map(([key, list]) => [key, [...list]]),
    );
    for (const input of mission.steps) order(input);
    for (const [key, list] of Object.entries(options)) if (list.length) fail("多余选择 " + key);
  }
  return player;
}
