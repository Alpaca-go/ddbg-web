import { diseaseRuleById } from "../../../../data/src/core/hamlet/disease-rules";
import type { DiseaseRule } from "../../../../data/src/core/hamlet/disease";
import { quirkNames } from "../../../../data/src/core/hamlet/quirk-rules";
import type { QuirkName } from "../../../../data/src/core/hamlet/quirk-rules";
import type { StatusEffect } from "./status";

/** 已核准的 35 张怪癖名称，按印刷页序；索引 + 1 即页号。 */
export const QUIRK_NAMES: readonly QuirkName[] = quirkNames;
export type PassiveHolder = {
  readonly deathReason?: "madness";
  readonly diseaseId?: string | null;
  readonly quirkIds?: readonly string[];
  readonly heroLevel?: number;
  readonly level?: number;
};
export type PassiveTrigger =
  | "damageTaken"
  | "criticalDamage"
  | "moveAction"
  | "shuffled"
  | "foodConsumed"
  | "lightRaised"
  | "lightLowered"
  | "curioRolled"
  | "beforeCurio"
  | "rubbleResolved"
  | "hungerResolved"
  | "rolledTen"
  | "rolledOne";
export type PassivePlan = {
  readonly wounds: readonly number[];
  readonly stress: readonly number[];
  readonly statuses: readonly StatusEffect[];
  readonly discardFood: boolean;
  readonly heal: number;
};
export function hasQuirk(holder: PassiveHolder, name: QuirkName): boolean {
  const index = QUIRK_NAMES.indexOf(name);
  const id = `quirk:p${String(index + 1).padStart(3, "0")}`;
  return index >= 0 && (holder.quirkIds?.includes(id) ?? false);
}
type DiseaseEffect = DiseaseRule["effects"][number];
function diseaseEffects(
  holder: PassiveHolder,
  trigger: DiseaseRule["trigger"],
): readonly DiseaseEffect[] {
  const rule = diseaseRuleById(holder.diseaseId);
  return rule && rule.trigger === trigger ? rule.effects : [];
}
export function passiveLevel(holder: PassiveHolder): number {
  return holder.heroLevel ?? holder.level ?? 0;
}
function diseaseWounds(
  holder: PassiveHolder,
  effect: Extract<DiseaseEffect, { type: "wounds" }>,
): number {
  return effect.perHeroLevel ? effect.amount * passiveLevel(holder) : effect.amount;
}
/** R-002：一次压力事件额外压力汇总，不递归；伤口不重新触发 Damage。 */
export function passiveStress(holder: PassiveHolder, amount: number, light: number) {
  if (amount <= 0)
    return {
      amount: amount - Number(amount < 0 && hasQuirk(holder, "Resilient")),
      wounds: [] as number[],
    };
  const effects = diseaseEffects(holder, "stressSuffered");
  return {
    amount:
      amount +
      Number(light <= 2) +
      Number(hasQuirk(holder, "Nervous")) +
      effects.reduce((sum, effect) => sum + (effect.type === "stress" ? effect.amount : 0), 0),
    wounds: [
      ...(hasQuirk(holder, "Soft") ? [passiveLevel(holder)] : []),
      ...effects.flatMap((effect) =>
        effect.type === "wounds" ? [diseaseWounds(holder, effect)] : [],
      ),
    ],
  };
}
export function passiveHeal(holder: PassiveHolder, amount: number) {
  return Math.max(
    0,
    amount -
      Number(hasQuirk(holder, "Infirm")) +
      (hasQuirk(holder, "Fast Healer") ? passiveLevel(holder) : 0),
  );
}
/** R-026 / R-222：正伤害成立后，Fragile 的额外 1 Damage 与 Syphilis 的伤口合批放置。 */
export function passiveDamageWounds(holder: PassiveHolder): readonly number[] {
  return [
    ...(hasQuirk(holder, "Fragile") ? [1] : []),
    ...diseaseEffects(holder, "damageTaken").flatMap((effect) =>
      effect.type === "wounds" ? [diseaseWounds(holder, effect)] : [],
    ),
  ];
}
export function passiveVirtueThreshold(holder: PassiveHolder): number {
  return (
    2 -
    Number(hasQuirk(holder, "Mercurial")) +
    diseaseEffects(holder, "resolveTested").reduce(
      (sum, effect) => sum + (effect.type === "virtueChance" ? effect.amount : 0),
      0,
    )
  );
}
/** R-069 / Q-67：同次暴击压力先合并，修正仅在调用方应用一次。 */
export function criticalStress(holder: PassiveHolder, damaged: boolean): number {
  return (
    1 +
    Number(damaged && hasQuirk(holder, "Off Guard")) +
    Number(damaged && hasQuirk(holder, "Weak Grip"))
  );
}
export function passivePlan(holder: PassiveHolder, trigger: PassiveTrigger): PassivePlan {
  const wounds: number[] = [],
    stress: number[] = [],
    statuses: StatusEffect[] = [];
  const level = passiveLevel(holder);
  let heal = 0,
    discardFood = false;
  const status = (kind: StatusEffect["kind"], duration: number, amount?: number) =>
    statuses.push({ kind, duration, ...(amount === undefined ? {} : { amount }) });
  // 疾病规则在同一触发时机按登记的参数结算；damageTaken 的伤口与本次伤害合批，另行处理。
  const disease = (diseaseTrigger: DiseaseRule["trigger"], onlyStatuses = false) => {
    for (const effect of diseaseEffects(holder, diseaseTrigger)) {
      if (effect.type === "status") status(effect.kind, effect.duration, effect.amount);
      else if (onlyStatuses) continue;
      else if (effect.type === "stress") stress.push(effect.amount);
      else if (effect.type === "wounds") wounds.push(diseaseWounds(holder, effect));
      else if (effect.type === "discardFood") discardFood = true;
    }
  };
  if (trigger === "damageTaken") {
    if (hasQuirk(holder, "Clumsy")) status("debuff", 1);
    if (hasQuirk(holder, "Off Guard")) stress.push(1);
    disease("damageTaken", true);
  }
  if (trigger === "criticalDamage") {
    if (hasQuirk(holder, "Shocker")) status("stun", 1);
    if (hasQuirk(holder, "Weak Grip")) stress.push(1);
  }
  if (trigger === "moveAction") disease("moveAction");
  if (trigger === "shuffled") disease("shuffled");
  if (trigger === "foodConsumed") {
    if (hasQuirk(holder, "Stress Eater")) stress.push(1);
    if (hasQuirk(holder, "Stress Faster")) stress.push(-1);
    disease("foodConsumed");
  }
  if (trigger === "lightRaised") {
    if (hasQuirk(holder, "Light Sensitive")) wounds.push(2 * level);
    if (hasQuirk(holder, "Nocturnal")) stress.push(1);
    if (hasQuirk(holder, "Early Riser")) status("buff", 2);
    if (hasQuirk(holder, "Photo Mania")) stress.push(-1);
    if (hasQuirk(holder, "Warrior of Light")) heal += 2 * level;
  }
  if (trigger === "lightLowered") {
    if (hasQuirk(holder, "Night Blindness")) stress.push(1);
    if (hasQuirk(holder, "Night Owl")) stress.push(-1);
  }
  if (trigger === "curioRolled" && hasQuirk(holder, "Hoarder")) stress.push(-1);
  if (trigger === "beforeCurio" && hasQuirk(holder, "Fear of the Unknown")) stress.push(1);
  if (trigger === "rubbleResolved") disease("rubbleResolved");
  if (trigger === "hungerResolved") disease("hungerResolved");
  if (trigger === "rolledTen" && hasQuirk(holder, "Bad Gambler")) wounds.push(level);
  if (trigger === "rolledOne" && hasQuirk(holder, "Skilled Gambler")) stress.push(-1);
  return { wounds, stress, statuses, heal, discardFood };
}

export function passiveDuration(holder: PassiveHolder, effect: StatusEffect): number {
  return (
    effect.duration -
    Number(
      (effect.kind === "bleed" && hasQuirk(holder, "Clotter")) ||
        (effect.kind === "blight" && hasQuirk(holder, "Thick Blooded")) ||
        (effect.kind === "stun" && hasQuirk(holder, "Hard Noggin")),
    )
  );
}
