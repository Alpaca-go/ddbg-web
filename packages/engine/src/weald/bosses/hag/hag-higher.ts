import { captureHagHero, releaseHagHero } from "./hag-cauldron-runtime";
import { rejectBattleCommand } from "../../../shared/battle/reject-battle-command";
import type { GameState } from "../../../shared/core/command";

import { hagHigherContext } from "./hag-shared";
export { hagHigherContext } from "./hag-shared";

/** 技能命中和 Self Pull 先行完成；本原语只处理入锅／翻面。 */
export function captureHagHigherHero(state: GameState, level: 2 | 3, heroId: string) {
  return captureHagHero(state, heroId, hagHigherContext(level));
}
export function releaseHagHigherHero(state: GameState, level: 2 | 3, areaId?: string) {
  return releaseHagHero(state, hagHigherContext(level), areaId);
}

/** 死亡由生命／压力入口先结算；死亡英雄不释放到区域。 */
export function clearDeadHagHigherCaptive(state: GameState, level: 2 | 3) {
  const context = hagHigherContext(level);
  const b = state.battle;
  const captive = b?.hagCauldron;
  const pot = b?.entities.find(
    (e) => e.id === captive?.cauldronId && e.monsterCardId === context.fullId,
  );
  if (
    !b ||
    !captive?.hero.dead ||
    !pot ||
    !context.matchesEncounter(state) ||
    (b.pending && b.pending.type !== "hagRelease") ||
    b.entities.some((e) => e.id === captive.hero.id)
  )
    return rejectBattleCommand(state, "没有本等级已死亡的锅内英雄可清理");
  const empty = context.catalog[1]!;
  const { hagCauldron: _captive, ...rest } = b;
  void _captive;
  return {
    state: {
      ...state,
      battle: {
        ...rest,
        pending: null,
        entities: [
          ...b.entities.map((e) =>
            e.id === pot.id
              ? {
                  ...e,
                  monsterCardId: empty.id,
                  life: empty.life!,
                  wounds: 0,
                  dead: false,
                  dodge: empty.dodge!,
                  protection: empty.innateProtection!,
                  innateProtection: empty.innateProtection!,
                }
              : e,
          ),
          { ...captive.hero, areaId: pot.areaId },
        ],
      },
    },
    events: [{ type: "dungeonUpdated" as const, message: "移走死亡锅内英雄，空锅翻面并清伤口" }],
  };
}
