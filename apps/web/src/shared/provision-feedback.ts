import {
  passiveHeal,
  readDungeonBossThreatScript,
  stressOnHeroProvisionUseFromBossThreat,
  type DungeonState,
  type ProvisionEffect,
} from "@ddbg/engine";
import type { SupplyFace } from "../card-art/provision-icon";
import { provisionLabels } from "./provision-labels";

type Target = Parameters<typeof passiveHeal>[0] & {
  readonly wounds?: number | undefined;
  readonly stress?: number | undefined;
  readonly statusStacks?: readonly { kind: string }[] | undefined;
  readonly bleed?: readonly unknown[] | undefined;
  readonly blight?: readonly unknown[] | undefined;
};

export function healLabel(target: Target | undefined) {
  const amount = target ? passiveHeal(target, 1) : 1;
  return "治疗 " + amount + (amount === 0 ? "（减疗抵消）" : amount > 1 ? "（含增益）" : "");
}

/** 已知主效果用不到仍可能触发被动。保留引擎允许的主动消耗。 */
export function provisionWarning(
  target: Target | undefined,
  effect: ProvisionEffect | undefined,
  light: number,
) {
  if (effect === "raiseLight") return light === 5 ? "光照已满" : undefined;
  if (!target) return;
  if (effect === "heal" && target.wounds === 0) return "生命已满";
  if (effect === "heal" && !passiveHeal(target, 1)) return "受减疗影响，无法恢复生命";
  if (effect === "reduceStress" && target.stress === 0) return "压力为零";
  if (effect === "clearBleed" || effect === "clearBlight") {
    const kind = effect === "clearBleed" ? "bleed" : "blight";
    const present = target.statusStacks
      ? target.statusStacks.some((s) => s.kind === kind)
      : (target[kind]?.length ?? 0) > 0;
    if (!present) return kind === "bleed" ? "没有流血" : "没有腐蚀";
  }
  return;
}

export function provisionStress(d: DungeonState | undefined, face: SupplyFace) {
  const script = d && readDungeonBossThreatScript(d);
  const amount = script ? stressOnHeroProvisionUseFromBossThreat(script, face) : 0;
  return amount > 0 ? "迫近威胁 · 使用时基础压力 +" + amount : undefined;
}

export function confirmProvision(warning: string | undefined, face: SupplyFace, hero: string) {
  if (!warning) return true;
  const subject = face === "torch" ? "" : hero + " · ";
  return window.confirm(subject + warning + "。仍要消耗 1 份" + provisionLabels[face] + "吗？");
}
