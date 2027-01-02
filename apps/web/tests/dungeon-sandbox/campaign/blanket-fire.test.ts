import "../web-catalogs";
import { it, expect } from "vitest";
import { monsterForecast, readPreparedMonsterPlan, type Command } from "@ddbg/engine";
import { campaignAction } from "../../../src/dungeon-sandbox/campaign-action";
import {
  startBattleCommand,
  monsterSkillOptions,
} from "../../../src/battle/battle-command-options";
import { core, openCampaign } from "./starts";
import { playMissions, pending } from "./player";

it("Healing Fountain 的 Blanket Fire 从 E 指向 J 的两名英雄，预报与实际结算一致", () => {
  const quest = "quest:p002";
  const initial = openCampaign({ ...core, seed: 378, mode: "standard", questId: quest });
  let p = playMissions(initial, [{ quest, steps: ["supplies", "explore"] }], false, (x) => x);
  function step(c: Command) {
    const next = campaignAction(p, c, false);
    expect(next.commands.length, c.type).toBe(p.commands.length + 1);
    p = next;
  }
  function turn() {
    step({ type: "drawInitiative" });
    step({ type: "resolveChoice", choiceId: pending(p.game)!.id, optionId: "continue" });
    const t = p.game.battle!.encounter!.turn;
    if (!("actorId" in t)) throw Error(t.type);
    return t.actorId;
  }
  function hero(first: "forward" | "backward", second: "forward" | "backward") {
    const actorId = turn();
    for (const direction of [first, second]) step({ type: "changeStance", actorId, direction });
  }
  function monster() {
    const actorId = turn();
    step({ type: "prepareMonsterAction", actorId });
    step({ type: "moveMonsterToRange", actorId });
    return actorId;
  }
  step({ type: "prepareDungeonBattle" });
  step({ type: "prepareDungeonMonsters" });
  step({ type: "startDungeonBattle" });
  step(startBattleCommand);
  hero("backward", "forward");
  monster();
  hero("forward", "backward");
  hero("forward", "forward");
  const actorId = monster();
  const b = p.game.battle!;
  expect(b.roomName).toBe("Healing Fountain");
  const plan = readPreparedMonsterPlan(p.game)!;
  expect(plan).toMatchObject({ skill: "Blanket Fire", actorId, positioned: true });
  expect(b.entities.find((e) => e.id === actorId)?.areaId).toBe("E");
  const ids = monsterForecast(p.game)
    .map((t) => t.id)
    .sort();
  expect(ids).toEqual(
    b.entities
      .filter((e) => e.areaId === "J" && e.side === "hero")
      .map((e) => e.id)
      .sort(),
  );
  expect(ids).toHaveLength(2);
  step({
    type: "playMonsterSkill",
    ...monsterSkillOptions,
    actorId,
    skillSlot: plan.slot,
    targetId: plan.targetId,
  });
  for (const id of ids)
    expect(p.game.battle!.entities.find((e) => e.id === id)!.wounds).toBe(
      b.entities.find((e) => e.id === id)!.wounds + 2,
    );
});
