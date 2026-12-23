import { healingTrinketReaction } from "../trinkets/trinket-reactions";
import type { ApplyResult, GameState } from "../core/command";
import { rejectBattleCommand } from "../battle/battle";
import { resolveHeroHealth } from "../../core/heroes/hero-health";
import { passiveHeal, passiveStress } from "../core/passive";
import { PROVISION_EFFECTS } from "../core/provision-use";
import type { UseProvisionCommand } from "../core/provision-use";
import { statusProjection, statusStackProblem } from "../core/status";
import { triggerDungeonPassive } from "./dungeon-passive";
import { continueDungeonExploration } from "./dungeon-exploration";
import { settleDungeonLight, useDungeonTorch } from "./dungeon-light";
import { dungeonProvisionWindow } from "./dungeon-provision-window";
import { applyBossThreatStressOnProvisionUse } from "../../core/bosses/threat-passive-runtime";
import { isQuestProvisionId } from "../quest/quest-provisions";

/** 规格书§5.2：完成效果之间使用补给；各颗是独立事件，不套休息分组。 */
export function useDungeonProvision(state: GameState, command: UseProvisionCommand): ApplyResult {
  if (command.effect === "raiseLight") return useDungeonTorch(state, command);
  const d = state.dungeon;
  const setup = d?.explorationSetup;
  const target = d?.heroes.find((h) => h.id === command.targetId);
  const provision = setup?.provisions.find((p) => p.id === command.provisionId);
  if (provision && isQuestProvisionId(provision.id))
    return rejectBattleCommand(state, "任务药水只用于净化喷泉，不能作普通药水使用");
  if (
    !d ||
    state.battle ||
    !dungeonProvisionWindow(d) ||
    !setup ||
    !target ||
    target.dead ||
    d.heroes.some(
      (h) => h.dead || !Number.isSafeInteger(h.stress) || h.stress < 0 || h.stress > 9,
    ) ||
    d.heroes.some((h) => {
      const stacks = h.statusStacks ?? h.combat?.statusStacks;
      return stacks !== undefined && !!statusStackProblem(stacks);
    }) ||
    new Set(d.heroes.map((h) => h.id)).size !== d.heroes.length ||
    !Number.isSafeInteger(setup.light) ||
    setup.light < 0 ||
    setup.light > 5 ||
    setup.provisions.length > 16 ||
    new Set(setup.provisions.map((p) => p.id)).size !== setup.provisions.length ||
    !provision ||
    !(PROVISION_EFFECTS[provision.face] as readonly string[] | undefined)?.includes(
      command.effect,
    ) ||
    d.roomCards?.active ||
    d.monsterPool?.active ||
    (d.curio?.active && d.phase !== "awaitingCurio") ||
    d.pendingCurioDraw ||
    (d.roomResolution && !d.roomResolution.completed)
  )
    return rejectBattleCommand(state, "地牢补给须在导航就绪、完整效果之间使用；补给或目标无效");
  let updated = target;
  if (command.effect === "heal") {
    if (
      target.attributesVerified !== true ||
      target.life === undefined ||
      target.wounds === undefined
    )
      return rejectBattleCommand(state, "补给治疗缺已核实Life / 伤口");
    const health = resolveHeroHealth(
      { life: target.life, wounds: target.wounds, dead: false },
      {
        type: "heal",
        amount: passiveHeal(target, healingTrinketReaction(d, target.id, target.id, 1)),
      },
    );
    if (health.status !== "resolved") return rejectBattleCommand(state, "补给治疗数据无效");
    updated = { ...target, wounds: health.state.wounds };
  } else if (command.effect === "reduceStress") {
    if (!Number.isSafeInteger(target.stress) || target.stress < 0 || target.stress > 9)
      return rejectBattleCommand(state, "补给减压缺有效压力");
    updated = {
      ...target,
      stress: Math.max(0, target.stress + passiveStress(target, -1, setup.light).amount),
    };
  } else {
    const stacks = target.statusStacks ?? target.combat?.statusStacks;
    if (!stacks || statusStackProblem(stacks))
      return rejectBattleCommand(state, "移除状态需要完整已知状态堆叠");
    const kind = command.effect === "clearBleed" ? "bleed" : "blight";
    const remaining = stacks.filter((s) => s.kind !== kind);
    updated = {
      ...target,
      statusStacks: remaining,
      ...statusProjection(remaining, target.innateProtection ?? target.combat?.innateProtection),
    };
  }
  let result: ApplyResult = {
    state: {
      ...state,
      dungeon: {
        ...d,
        pending: null,
        pressureSource:
          d.phase === "awaitingCurio"
            ? "curioProvision"
            : d.phase === "awaitingHazards"
              ? "exploration"
              : "provision",
        explorationSetup: {
          ...setup,
          provisions: setup.provisions.filter((p) => p.id !== provision.id),
        },
        heroes: d.heroes.map((h) => (h.id === target.id ? updated : h)),
      },
    },
    events: [
      {
        type: "provisionConsumed",
        entityId: target.id,
        provisionId: provision.id,
        face: provision.face,
        effect: command.effect,
        message: "探索间使用补给，效果已结算，移除一颗骰子",
      },
    ],
  };
  if (provision.face === "food") {
    const applied = triggerDungeonPassive(
      result.state.dungeon!,
      state.seed,
      [target.id],
      "foodConsumed",
    );
    if (applied.status === "refused") return rejectBattleCommand(state, applied.reason);
    result = {
      ...result,
      state: { ...state, dungeon: applied.dungeon },
      events: [...result.events, ...applied.events],
    };
  }
  const settled = settleDungeonLight(result);
  if (settled.events.some((e) => e.type === "commandRefused")) return settled;
  const threat = applyBossThreatStressOnProvisionUse(settled.state, target.id, provision.face);
  if (threat.events.some((e) => e.type === "commandRefused")) return threat;
  const merged = continueDungeonExploration({
    ...threat,
    events: [...settled.events, ...threat.events],
  });
  return {
    ...merged,
    state: {
      ...merged.state,
      dungeon: {
        ...merged.state.dungeon!,
        heroes: merged.state.dungeon!.heroes.map((h) => {
          if (!h.combat) return h;
          const stacks = h.statusStacks ?? h.combat.statusStacks;
          return {
            ...h,
            combat: {
              ...h.combat,
              wounds: h.wounds!,
              stress: h.stress,
              dead: h.dead ?? false,
              resolveTested: h.resolveTested ?? false,
              resolveCardId: h.resolveCardId ?? null,
              ...(stacks
                ? {
                    statusStacks: stacks,
                    ...statusProjection(stacks, h.innateProtection ?? h.combat.innateProtection),
                  }
                : {}),
            },
          };
        }),
      },
    },
  };
}
