import { experimentDepositGoal } from "../../warrens/rooms/experiment-deposit";
import { moveMonsterToRange } from "./battle-monster-movement";
import type { BattleEntity } from "./battle";
import {
  HAG_I_CAULDRON_FULL_MONSTER_CARD_ID,
  applyHagIBoil,
  hagIntoThePotShouldForceSkill,
  preparePounderITurn,
  readHagIIntoThePotSkillSlot,
  readHagRuntimeContext,
} from "../../weald/bosses/monster-action";
import { isMonsterSupportSkill } from "./battle-monster-support";
import {
  isCollectedVestalCard,
  isBoneBearerRally,
} from "../../core/bosses/collector/collected-vestal";
import {
  isInvokingMonster,
  moveInvokingMonster,
} from "../../core/rooms/ruins-08-invocation-chamber-battle";
import { distance, rejectBattleCommand } from "./battle";
import { statusProjection } from "../core/status";
import type { ApplyResult, GameState } from "../core/command";
import { applyEncounterCommand, nextBattleRoll, finishTurn } from "../dungeon/encounter";
import {
  applyFanaticSentenceRendered,
  fanaticSentenceRenderedShouldReplaceSkill,
} from "../../core/bosses/fanatic/fanatic-i-combat-runtime";
import {
  ancestor2SkillAiShouldReplacePrepare,
  applyAncestor2SkillFromStanceSelection,
} from "../../core/bosses/ancestor/ancestor2-skill-ai";
import {
  ancestor1SkillAiShouldReplacePrepare,
  ancestor1StanceTrackFull,
  applyAncestor1SkillFromStanceSelection,
} from "../../core/bosses/ancestor/ancestor1-skill-ai";
import {
  applyGestatingHeartDispersion,
  gestatingHeartSkillAiShouldReplacePrepare,
} from "../../core/bosses/final/gestating-heart-summon";
import {
  applyCollectorCollectAll,
  collectorCollectAllShouldReplaceSkill,
} from "../../core/bosses/collector/collector-i-combat-runtime";
import {
  applyProphetCalamitousPrognostication,
  applyProphetRubbleOfRuin,
  prophetCalamitousShouldReplaceSkill,
  prophetRubbleShouldReplaceSkill,
} from "../../core/bosses/prophet/prophet-i-combat-runtime";
import {
  readSwinePrinceIWilburMarkSkillSlot,
  swinePrinceIWilburMarkShouldForceSkill,
} from "../../warrens/bosses/swine-prince/swine-prince-i-combat-runtime";
import { prepareFleshHeartAction } from "../../warrens/bosses/flesh/flesh-i-sanguine-stroke";
import {
  prepareVvulfTimesUp,
  prepareVvulfTowerShield,
} from "../../warrens/bosses/vvulf/vvulf-i-turn";
import {
  applyHeartOfDarknessImpendingDoomFromEncounter,
  heartOfDarknessImpendingDoomShouldReplaceSkill,
} from "../../core/bosses/final/heart-of-darkness-combat-runtime";
import {
  applyMammothCystRevivify,
  MAMMOTH_REVIVIFY_SKILL_SLOT,
} from "../../core/bosses/mammoth-cyst/darkest-mammoth-cyst-skills-acc";
import { MAMMOTH_CYST_COMBAT_MONSTER_CARD_ID } from "../../core/bosses/mammoth-cyst/darkest-mammoth-cyst-combat-runtime";
import { mammothCystProductionCombatActive } from "../../core/bosses/mammoth-cyst/mammoth-cyst-i-deploy";
import {
  applyLegacyShufflingHorrorUndulations,
  allMonsterStanceSlotsFilled,
  SHUFFLING_HORROR_COMBAT_MONSTER_CARD_ID,
  SHUFFLING_HORROR_ECHOING_DISASSEMBLY_SKILL_SLOT,
  shufflingHorrorSkillEffect,
  type ShufflingHorrorEffect,
} from "../../core/bosses/shuffling-horror/darkest-shuffling-horror-combat-runtime";
import { shufflingHorrorProductionCombatActive } from "../../core/bosses/shuffling-horror/shuffling-horror-i-deploy";
import { prepareCoveMonsterAction } from "../../cove/bosses/monster-action";
import { getBossScript } from "../../core/bosses/registry";
import { resolveEncounterBossScriptId } from "../../core/bosses/encounter-rules";
import { readMonsterSelfStatuses } from "../core/monster-self-status";
import { applyBattleSkillStatuses } from "./battle-skill-status";
import type { SkillStance } from "../../core/heroes/hero-skill";
import { selectMonsterSkill } from "../core/monster-stance";
import { selectMonsterTarget } from "../core/monster-target";
import type { MonsterTargetHero } from "../core/monster-target";
import { readPrintedRange, readPrintedTargets } from "../../core/heroes/hero-skill";
import { monsterSkillTarget, readMonsterAttackView } from "../core/monster-skill";
import type { MonsterSkillSelection } from "../core/monster-stance";

export type PrepareMonsterActionCommand = {
  readonly type: "prepareMonsterAction";
  readonly actorId: string;
};

export type PreparedMonsterAction = {
  readonly actorId: string;
  readonly skillSlot: number;
  readonly targetId: string;
  readonly selectionRoll: number | null;
  /** Speed 定位最多执行一次；攻击仍走既有技能命令与 RNG。 */
  readonly positioned?: true;
  readonly selfAfterMove?: true;
  readonly shufflingHorrorEffect?: ShufflingHorrorEffect;
};

export type MonsterActionPreparedEvent = PreparedMonsterAction & {
  readonly type: "monsterActionPrepared";
  readonly message: string;
  /** 选招时的卡面信息，仅供历史日志；不参与后续行动状态。 */
  readonly skillId: string;
  readonly targetPriority: string;
};

/** 说明书 §6.10：先选招，再选目标，不移动。 */
export function prepareMonsterAction(
  state: GameState,
  command: PrepareMonsterActionCommand,
  historicalCollectorPlacement = false,
  historicalFanaticRules = false,
  historicalShufflingHorror = false,
  ancestorReplicationSlot?: number,
): ApplyResult {
  const initial = state.battle;
  if (!initial) return rejectBattleCommand(state, "尚未创建战斗沙盒");
  let battle = initial;
  const turn = battle.encounter?.turn;
  if (turn?.type !== "monster" || turn.actorId !== command.actorId)
    return rejectBattleCommand(state, "只能为当前遭遇战怪物回合选招");
  if (battle.monsterAction) return rejectBattleCommand(state, "已保存本回合选招，不能重新掷骰");
  const actor = battle.entities.find((entry) => entry.id === command.actorId);
  const card = battle.monsters?.find((entry) => entry.id === actor?.monsterCardId);
  if (!actor || actor.side !== "monster" || actor.dead || !card)
    return rejectBattleCommand(state, "怪物或已关联卡牌不可用");
  const timesUp = prepareVvulfTimesUp(state, actor.id);
  if (timesUp) return timesUp;
  if (actor.monsterCardId === HAG_I_CAULDRON_FULL_MONSTER_CARD_ID && battle.hagCauldron)
    return applyHagIBoil(state, actor.id);
  if (actor.oneBodyPoolId) {
    if (actor.life === undefined) return rejectBattleCommand(state, "One Body 部位缺少共享 Life");
  } else if (actor.life !== card.life) return rejectBattleCommand(state, "怪物或已关联卡牌不可用");
  const stances: readonly SkillStance[] = ["aggressive", "defensive", "ranged", "support"];
  const position = stances.indexOf(actor.stance!);
  if (position < 0 || (actor.stanceSlots !== 1 && actor.stanceSlots !== 2))
    return rejectBattleCommand(state, "缺少已核实的怪物姿态 / 占格数");
  const occupied = stances.slice(position, position + actor.stanceSlots);
  if (occupied.length !== actor.stanceSlots)
    return rejectBattleCommand(state, "怪物姿态占格超出轨道");
  const pounderTurn = preparePounderITurn(state, actor.id);
  if (pounderTurn) return pounderTurn;
  const cove = prepareCoveMonsterAction(state, actor.id);
  if (cove.kind === "complete") return cove.result;
  state = cove.state;
  battle = state.battle ?? battle;
  if (isInvokingMonster(battle, actor.id)) return moveInvokingMonster(state, actor.id);
  if (collectorCollectAllShouldReplaceSkill(state, actor.id)) {
    return applyCollectorCollectAll(state, actor.id, {}, historicalCollectorPlacement);
  }
  if (prophetCalamitousShouldReplaceSkill(state, actor.id)) {
    return applyProphetCalamitousPrognostication(state, actor.id);
  }
  if (prophetRubbleShouldReplaceSkill(state, actor.id)) {
    return applyProphetRubbleOfRuin(state, actor.id);
  }
  if (fanaticSentenceRenderedShouldReplaceSkill(state, actor.id)) {
    return applyFanaticSentenceRendered(state, actor.id, historicalFanaticRules);
  }
  if (heartOfDarknessImpendingDoomShouldReplaceSkill(state, actor.id)) {
    return applyHeartOfDarknessImpendingDoomFromEncounter(state, actor.id);
  }
  if (ancestor2SkillAiShouldReplacePrepare(state, actor.id)) {
    return applyAncestor2SkillFromStanceSelection(state, actor.id);
  }
  const ancestorTurn = ancestor1SkillAiShouldReplacePrepare(state, actor.id);
  if (ancestorReplicationSlot !== undefined && (!ancestorTurn || ancestor1StanceTrackFull(battle)))
    return rejectBattleCommand(state, "复制术需要 Ancestor 第一形态回合和空怪物姿态");
  if (ancestorTurn && (state.legacyAncestorReplication || ancestor1StanceTrackFull(battle))) {
    return applyAncestor1SkillFromStanceSelection(state, actor.id);
  }
  if (gestatingHeartSkillAiShouldReplacePrepare(state, actor.id)) {
    return applyGestatingHeartDispersion(state, actor.id);
  }
  const forceWilburMark = swinePrinceIWilburMarkShouldForceSkill(state, actor.id);
  const forceIntoThePot = hagIntoThePotShouldForceSkill(state, actor.id);
  const hagContext = readHagRuntimeContext(state);
  const fixedHagBoil =
    hagContext && actor.monsterCardId === hagContext.fullId && battle.hagCauldron;
  const horrorTurn =
    shufflingHorrorProductionCombatActive(state) &&
    card.id === SHUFFLING_HORROR_COMBAT_MONSTER_CARD_ID;
  let selected: MonsterSkillSelection;
  let needsRoll = false;
  if (ancestorReplicationSlot !== undefined) {
    selected = { status: "selected", skillSlot: ancestorReplicationSlot, roll: null };
  } else if (horrorTurn && !historicalShufflingHorror && !allMonsterStanceSlotsFilled(battle)) {
    selected = {
      status: "selected",
      skillSlot: SHUFFLING_HORROR_ECHOING_DISASSEMBLY_SKILL_SLOT,
      roll: null,
    };
  } else if (forceWilburMark) {
    const scriptId = resolveEncounterBossScriptId(state);
    const script = scriptId ? getBossScript(scriptId) : undefined;
    const slot = script ? readSwinePrinceIWilburMarkSkillSlot(script) : null;
    if (slot === null) {
      return rejectBattleCommand(state, "Wilbur Mark AI 未声明");
    }
    const attack = readMonsterAttackView(card, slot);
    if (attack.status === "refused") {
      return rejectBattleCommand(state, attack.reason);
    }
    selected = { status: "selected", skillSlot: slot, roll: null };
  } else if (forceIntoThePot) {
    const scriptId = readHagRuntimeContext(state)?.scriptId as `boss:${string}` | undefined;
    const script = scriptId ? getBossScript(scriptId) : undefined;
    const slot = script ? readHagIIntoThePotSkillSlot(script) : null;
    if (slot === null) {
      return rejectBattleCommand(state, "Hag Into the Pot! AI 未声明");
    }
    const attack = readMonsterAttackView(card, slot);
    if (attack.status === "refused") {
      return rejectBattleCommand(state, attack.reason);
    }
    selected = { status: "selected", skillSlot: slot, roll: null };
  } else if (fixedHagBoil) {
    // Full 仅一招，无印刷选招骰表；目标仍走普通板块英雄选区。
    const attack = readMonsterAttackView(card, 1);
    if (attack.status === "refused") return rejectBattleCommand(state, attack.reason);
    selected = { status: "selected", skillSlot: 1, roll: null };
  } else {
    let pick = selectMonsterSkill(card, occupied);
    if (pick.status === "refused") return rejectBattleCommand(state, pick.reason);
    if (pick.status === "needsRoll") {
      needsRoll = true;
      pick = selectMonsterSkill(card, occupied, nextBattleRoll(state.seed, battle.rngCursor));
    }
    if (pick.status !== "selected") {
      return rejectBattleCommand(state, pick.status === "refused" ? pick.reason : "选招骰表无效");
    }
    selected = pick;
  }

  const towerShield = prepareVvulfTowerShield(
    state,
    actor.id,
    selected.skillSlot,
    battle.rngCursor + Number(needsRoll),
  );
  if (towerShield) return towerShield;
  const fleshHeart = prepareFleshHeartAction(state, actor, selected.skillSlot);
  if (fleshHeart) return fleshHeart;

  if (
    mammothCystProductionCombatActive(state) &&
    card.id === MAMMOTH_CYST_COMBAT_MONSTER_CARD_ID &&
    selected.skillSlot === MAMMOTH_REVIVIFY_SKILL_SLOT
  ) {
    return applyMammothCystRevivify(
      {
        ...state,
        battle: {
          ...battle,
          rngCursor: battle.rngCursor + (needsRoll ? 1 : 0),
        },
      },
      actor.id,
    );
  }

  if (
    horrorTurn &&
    historicalShufflingHorror &&
    shufflingHorrorSkillEffect(card, selected.skillSlot) === "rearrangeHeroStances"
  ) {
    // 姿态重排沿用专用入口。
    return applyLegacyShufflingHorrorUndulations(
      {
        ...state,
        battle: {
          ...battle,
          rngCursor: battle.rngCursor + (needsRoll ? 1 : 0),
        },
      },
      actor.id,
    );
  }

  const self = readMonsterSelfStatuses(card, selected.skillSlot);
  if (self.status === "refused") return rejectBattleCommand(state, self.reason);
  if (self.status === "ready") {
    const action: PreparedMonsterAction = {
      actorId: actor.id,
      targetId: actor.id,
      skillSlot: selected.skillSlot,
      selectionRoll: selected.roll,
    };
    const ready = {
      ...state,
      battle: { ...battle, rngCursor: battle.rngCursor + Number(needsRoll) },
    };
    const goal = experimentDepositGoal(ready, actor.id);
    if (goal && actor.areaId !== goal)
      return moveMonsterToRange(
        {
          ...ready,
          battle: { ...ready.battle, monsterAction: { ...action, selfAfterMove: true } },
        },
        { type: "moveMonsterToRange", actorId: actor.id },
      );
    return settleMonsterSelfSkill(ready, actor, action, self);
  }
  const support =
    isCollectedVestalCard(card.id) ||
    isBoneBearerRally(card.id, selected.skillSlot) ||
    isMonsterSupportSkill(card.id, selected.skillSlot);
  const heroes: MonsterTargetHero[] = [];
  for (const hero of battle.entities.filter(
    (entry) => entry.side === (support ? "monster" : "hero") && !entry.dead,
  )) {
    if (
      !battle.areas.some((area) => area.id === actor.areaId) ||
      !battle.areas.some((area) => area.id === hero.areaId)
    )
      return rejectBattleCommand(state, "角色区域不在已核实几何内");
    if (isMonsterSupportSkill(card.id, selected.skillSlot) && hero.id === actor.id) {
      const attack = readMonsterAttackView(card, selected.skillSlot);
      if (attack.status === "refused") return rejectBattleCommand(state, attack.reason);
      const range = readPrintedRange(attack.view);
      if (
        (range.kind === "exact" && range.distance > 0) ||
        (range.kind === "interval" && range.min > 0)
      )
        continue;
    }
    const areaDistance = distance(battle.areas, actor.areaId, hero.areaId);
    heroes.push({
      id: hero.id,
      areaId: hero.areaId,
      stance: hero.stance!,
      areaDistance,
      wounds: hero.wounds,
      stress: support ? 0 : hero.stress!,
      markStacks: support ? 0 : (hero.markStacks ?? 0),
      guard: support ? false : hero.guard,
      dead: hero.dead,
    });
  }
  const target = selectMonsterTarget(
    {
      verification: card.verification,
      skills: card.skills.map((skill) => ({ slot: skill.slot, target: monsterSkillTarget(skill) })),
    },
    selected.skillSlot,
    heroes,
  );
  if (target.status === "refused") return rejectBattleCommand(state, target.reason);
  const selectionDetails = {
    skillId: `${card.id}:skill${selected.skillSlot}`,
    targetPriority: monsterSkillTarget(
      card.skills.find((skill) => skill.slot === selected.skillSlot),
    )!,
  };
  if (target.status === "noFiniteTarget") {
    const attack = readMonsterAttackView(card, selected.skillSlot);
    if (attack.status === "refused") return rejectBattleCommand(state, attack.reason);
    const targets = readPrintedTargets(attack.view);
    if (
      !["exact", "interval"].includes(readPrintedRange(attack.view).kind) ||
      targets.kind !== "exact"
    )
      return rejectBattleCommand(state, "无有限距离目标的跳过需要已核实射程与目标数量");
    const finished = applyEncounterCommand(
      {
        ...state,
        battle: {
          ...battle,
          rngCursor: battle.rngCursor + (needsRoll ? 1 : 0),
        },
      },
      { type: "finishMonsterTurn", actorId: actor.id },
    );
    return {
      ...finished,
      events: [
        {
          type: "monsterActionSkipped",
          actorId: actor.id,
          skillSlot: selected.skillSlot,
          selectionRoll: selected.roll,
          ...selectionDetails,
          message: support
            ? "没有合法友方目标，原地跳过剩余回合"
            : "Closest / Furthest 没有有限距离英雄，原地跳过剩余回合",
        },
        ...finished.events,
      ],
    };
  }
  const horrorEffect =
    horrorTurn && !historicalShufflingHorror
      ? shufflingHorrorSkillEffect(card, selected.skillSlot)
      : undefined;
  const action: PreparedMonsterAction = {
    actorId: actor.id,
    skillSlot: selected.skillSlot,
    targetId: target.targetId,
    ...(horrorEffect && { shufflingHorrorEffect: horrorEffect }),
    selectionRoll: selected.roll,
  };
  return {
    state: {
      ...state,
      battle: {
        ...battle,
        monsterAction: action,
        rngCursor: battle.rngCursor + (needsRoll ? 1 : 0),
      },
    },
    events: [
      ...cove.events,
      {
        ...action,
        ...selectionDetails,
        type: "monsterActionPrepared",
        message: support ? "已按姿态选招并确定友方目标" : "已按姿态选招并确定英雄目标",
      },
    ],
  };
}

function settleMonsterSelfSkill(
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
