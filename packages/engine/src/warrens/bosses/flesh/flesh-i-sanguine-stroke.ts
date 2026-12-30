import { resolveMonsterAttackEffects } from "../../../core/heroes/hero-skill";
import { warrensStygianBossCritBonus } from "../../../core/bosses/stygian-boss-crit";
import { rejectBattleCommand } from "../../../shared/battle/battle";
import type { BattleEntity } from "../../../shared/battle/battle";
import type { ApplyResult, GameState } from "../../../shared/core/command";
import { finishTurn } from "../../../shared/dungeon/encounter-turn-end";
import { nextBattleRoll } from "../../../shared/battle/battle-roll";
import { FLESH_I_ONE_BODY_POOL_ID } from "./flesh-i";
import { usesFleshIRoomSetup, withFleshOneBodyPoolState } from "./flesh-i-combat-runtime";
import { fleshHeartI, fleshHeartII, fleshHeartIII } from "./flesh-i-catalog";

const stances = ["aggressive", "defensive", "ranged", "support"] as const;

export function prepareFleshHeartAction(
  state: GameState,
  actor: BattleEntity,
  skillSlot: number,
): ApplyResult | null {
  const battle = state.battle;
  const heart = [fleshHeartI, fleshHeartII, fleshHeartIII].find(
    ({ cardId }) => cardId === actor.monsterCardId,
  );
  if (
    !battle ||
    !heart ||
    actor.oneBodyPoolId !== FLESH_I_ONE_BODY_POOL_ID ||
    skillSlot !== heart.skill.slot ||
    !usesFleshIRoomSetup(state)
  )
    return null;

  // 射程从 0 开始，Heart 自己也是所在区域的合法怪物目标。
  const target = battle.entities
    .filter(
      (entity) =>
        entity.side === "monster" &&
        !entity.dead &&
        !entity.untargetable &&
        entity.areaId === actor.areaId,
    )
    .sort((a, b) => stances.indexOf(a.stance!) - stances.indexOf(b.stance!))[0];
  if (!target || !battle.areas.some((area) => area.id === actor.areaId))
    return rejectBattleCommand(state, "Sanguine Stroke 缺少合法友方目标");

  const roll = nextBattleRoll(state.seed, battle.rngCursor);
  const { resolution } = resolveMonsterAttackEffects(
    heart.view,
    {
      actor: { id: actor.id, wounds: actor.wounds, buffStacks: actor.buffStacks ?? 0 },
      target,
      areaDistance: 0,
      light: battle.light,
      questMonsterCritBonus: warrensStygianBossCritBonus(state.dungeon, actor.monsterCardId!),
    },
    roll,
  );
  if (resolution.status === "refused")
    return rejectBattleCommand(state, resolution.reason ?? "Sanguine Stroke 治疗结算失败");
  const heal = target.wounds - resolution.wounds;
  const entities = battle.entities.map((entity) =>
    entity.id === target.id ||
    (target.oneBodyPoolId === FLESH_I_ONE_BODY_POOL_ID &&
      entity.oneBodyPoolId === target.oneBodyPoolId)
      ? { ...entity, wounds: resolution.wounds }
      : entity,
  );
  const updated = withFleshOneBodyPoolState(battle, entities);
  return finishTurn(
    { ...state, battle: { ...updated, rngCursor: battle.rngCursor + 1 } },
    actor.id,
    [
      {
        type: "monsterSupportResolved",
        actorId: actor.id,
        targetId: target.id,
        skillSlot: heart.skill.slot,
        heal,
        statuses: [],
        message: `Sanguine Stroke 掷出 ${roll}，移除 ${heal} 个伤口`,
      },
    ],
  );
}
