import {
  newlyDefeatedIds,
  removeCasualties,
  endAfterCasualties,
} from "../../../shared/dungeon/encounter";
import type { ApplyResult, GameState } from "../../../shared/core/command";
import type { BattleEntity } from "../../../shared/battle/battle";
import { rejectBattleCommand } from "../../../shared/battle/battle";
import { readHeroPassiveDefence } from "../../../shared/battle/battle-skill-status";
import { addStatusStack, statusProjection } from "../../../shared/core/status";
import { triggerBattlePassive } from "../../../shared/battle/battle-passive";
import { resolveBattlePressure } from "../../../shared/core/pressure";
import { higherRuinsThreat } from "./higher-ruins-threat";

/** 初始部署与后续召唤都属于 spawned；每个 Unholy 分别触发一次压力事件。 */
export function applyHigherRuinsBattleSpawn(before: GameState, result: ApplyResult): ApplyResult {
  if (result.events.some((e) => e.type === "commandRefused")) return result;
  let b = result.state.battle;
  if (!b?.encounter) return result;
  const effect = higherRuinsThreat(result.state.dungeon, "dungeon");
  if (!effect) return result;
  const initial = !before.battle?.encounter;
  if (effect.kind === "battleMarkAll" && initial) {
    const entities: BattleEntity[] = [];
    for (const e of b.entities) {
      if (e.side !== "hero" || e.dead) {
        entities.push(e);
        continue;
      }
      const defence = readHeroPassiveDefence(b, e);
      if (!defence) return rejectBattleCommand(before, "Fanatic 威胁缺完整英雄防御");
      let stacks = e.statusStacks ?? [];
      for (const kind of effect.alsoDebuff ? (["mark", "debuff"] as const) : (["mark"] as const)) {
        const added = addStatusStack(stacks, { kind, duration: effect.amount }, "target", defence);
        if (added.status === "refused") return rejectBattleCommand(before, added.reason);
        stacks = added.stacks;
      }
      entities.push({
        ...e,
        statusStacks: stacks,
        ...statusProjection(stacks, e.innateProtection),
      });
    }
    return { ...result, state: { ...result.state, battle: { ...b, entities } } };
  }
  if (effect.kind !== "unholySpawnStress") return result;
  const old = new Set(initial ? [] : before.battle?.entities.map((e) => e.id));
  const spawned = b.entities.filter(
    (e) =>
      e.side === "monster" &&
      !e.dead &&
      !old.has(e.id) &&
      b!.monsters
        ?.find((c) => c.id === e.monsterCardId)
        ?.type_position_tags?.some((tag) => tag.toLowerCase() === "unholy"),
  );
  const events = [...result.events];
  for (const monster of spawned) {
    const applied = triggerBattlePassive(
      b,
      result.state.seed,
      b.entities.filter((e) => e.side === "hero" && !e.dead).map((e) => e.id),
      { type: "stress", amount: 1 },
    );
    if (applied.status === "refused") return rejectBattleCommand(before, applied.reason);
    b = applied.battle;
    events.push(...applied.events, {
      type: "dungeonUpdated",
      message: `Fear of the Beyond：${monster.id} 生成，全体压力 +1`,
    });
  }
  if (!spawned.length) return result;
  const pressure = resolveBattlePressure({
    ...result,
    state: { ...result.state, battle: b },
    events,
  });
  if (pressure.events.some((e) => e.type === "commandRefused")) return pressure;
  const removed = removeCasualties(
    pressure,
    newlyDefeatedIds(result.state.battle!, pressure.state.battle!.entities),
  );
  return endAfterCasualties(removed) ?? removed;
}
