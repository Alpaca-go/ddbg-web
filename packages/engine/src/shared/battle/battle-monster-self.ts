import type { BattleEntity } from "./battle";
import { rejectBattleCommand } from "./reject-battle-command";
import type { PreparedMonsterAction } from "./battle-monster-action";
import { readMonsterSelfStatuses } from "../core/monster-self-status";
import { applyBattleSkillStatuses } from "./battle-skill-status";
import { statusProjection } from "../core/status";
import type { ApplyResult, GameState } from "../core/command";
import { finishTurn } from "../dungeon/encounter";

export function settleMonsterSelfSkill(
  state: GameState,
  actor: BattleEntity,
  action: PreparedMonsterAction,
  self: Extract<ReturnType<typeof readMonsterSelfStatuses>, { status: "ready" }>,
): ApplyResult {
  const battle = state.battle!;
  if (actor.wounds >= actor.life!) return rejectBattleCommand(state, "死亡的怪物不能使用自身技能");
  const applied = applyBattleSkillStatuses(
    battle,
    battle.entities,
    actor.id,
    [],
    undefined,
    battle.rngCursor,
    self.effects,
  );
  if (applied.status === "refused") return rejectBattleCommand(state, applied.reason);
  // 自身治疗与 Remove 在同一路径、不掷命中，Remove 清空该状态的全部堆叠。
  const entities = applied.entities.map((entity) => {
    if (entity.id !== actor.id) return entity;
    const wounds = Math.max(0, entity.wounds - (self.selfHeal ?? 0));
    if (!self.cleanse) return wounds === entity.wounds ? entity : { ...entity, wounds };
    const stacks = (entity.statusStacks ?? []).filter(
      (stack) => stack.kind !== "bleed" && stack.kind !== "blight",
    );
    return {
      ...entity,
      wounds,
      bleed: [] as readonly string[],
      blight: [] as readonly string[],
      ...(entity.statusStacks === undefined
        ? {}
        : { statusStacks: stacks, ...statusProjection(stacks, entity.innateProtection) }),
    };
  });
  return finishTurn(
    {
      ...state,
      battle: {
        ...battle,
        entities,
        monsterAction: null,
      },
    },
    actor.id,
    [
      {
        type: "monsterSelfSkillResolved",
        actorId: actor.id,
        skillSlot: action.skillSlot,
        skillId: `${actor.monsterCardId}:skill${action.skillSlot}`,
        selectionRoll: action.selectionRoll,
        effects: self.effects,
        ...(self.selfHeal === undefined ? {} : { selfHeal: self.selfHeal }),
        ...(self.cleanse ? { cleanse: true as const } : {}),
        message: "怪物纯自身状态技能已生效；不掷攻击骰",
      },
      ...applied.events,
    ],
  );
}

export function finishMonsterSelfAfterMove(state: GameState): ApplyResult {
  const battle = state.battle!;
  const action = battle.monsterAction!;
  const actor = battle.entities.find(({ id }) => id === action.actorId);
  const card = battle.monsters?.find(({ id }) => id === actor?.monsterCardId);
  if (!actor || !card || !action.selfAfterMove || !action.positioned)
    return rejectBattleCommand(state, "怪物自身技能缺少已完成的房间定位");
  const self = readMonsterSelfStatuses(card, action.skillSlot);
  return self.status === "ready"
    ? settleMonsterSelfSkill(state, actor, action, self)
    : rejectBattleCommand(state, "房间定位后的自身技能无效");
}
