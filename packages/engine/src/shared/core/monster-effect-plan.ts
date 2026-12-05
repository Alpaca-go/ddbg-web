import {
  TEMPLARS,
  TEMPLAR_MIDDLE_ATTACK_SLOT,
} from "../../../../data/src/core/bosses/templars/templars";
import { monsterEffectPlanSchema } from "../../../../data/src/shared/monsters/monster-effects";
import type { MonsterEffectPlan } from "../../../../data/src/shared/monsters/monster-effects";
import type { HeroSkillCardView, SkillSegment } from "../../core/heroes/hero-skill";

/** R21、Q-163：cleanse 的 Remove 行按卡面顺序归一为 bleed、blight 两枚图标。 */
const CLEANSE_ORDER = ["bleed", "blight"] as const;

/** 核准位置已在构建时核对。直接将效果投影到现有状态和位移结算器。 */
export function compileApprovedMonsterEffectPlan(
  view: HeroSkillCardView,
  effects: MonsterEffectPlan["effects"],
) {
  return compileMonsterEffects(view, effects, (key) => ({
    type: "icon",
    icon: { key, naming: "confirmed" },
  }));
}

/**
 * 只改写「Remove[:]{kind}{kind}」这一种尾段：图标归一（Blight 的 Remove 行印刷的是
 * `blight_resist` 变体）并按 CLEANSE_ORDER 排序。其他内容原样返回，交给比较拒绝。
 */
function canonicalRemoveSignature(signature: string): string {
  const at = signature.indexOf("Remove");
  if (at < 0) return signature;
  const head = signature.slice(0, at);
  const tail = signature.slice(at).replace(/^Remove:?/, "");
  if (tail.replace(/\{[a-z_]+\}/g, "") !== "") return signature;
  const keys = [...tail.matchAll(/\{([a-z_]+)\}/g)].map((match) => match[1]!);
  if (
    keys.length === 0 ||
    keys.some((key) => !CLEANSE_ORDER.some((kind) => key === kind || key === `${kind}_resist`))
  )
    return signature;
  const kinds = CLEANSE_ORDER.filter((kind) =>
    keys.some((key) => key === kind || key === `${kind}_resist`),
  );
  return `${head}Remove${kinds.map((kind) => `{${kind}}`).join("")}`;
}

/** 原始整行签名守门，再把复合行拆成既有结算器支持的原语；不修改卡面数据。 */
export function compileMonsterEffectPlan(
  view: HeroSkillCardView,
  input: MonsterEffectPlan,
):
  | { status: "refused"; reason: string }
  | { status: "ready"; view: HeroSkillCardView; selfLight: number; targetLight: number } {
  const refuse = (reason: string) => ({ status: "refused" as const, reason });
  const parsed = monsterEffectPlanSchema.safeParse(input);
  if (!parsed.success) return refuse("怪物效果计划缺值或不合法");
  const plan = parsed.data;
  const signatures = view.effect_lines.map((line) =>
    line
      .map((s) => (s.type === "text" ? s.text : `{${s.icon.key}}`))
      .join("")
      .replace(/\s+/g, ""),
  );
  if (JSON.stringify(signatures) !== JSON.stringify(plan.signatures))
    return refuse("怪物效果计划与卡面整行不符");
  // 旧目录的 Fate’s Pull 只接受已核实的抗性图样变体。
  const witchPull =
    view.id === "monster_medium:p066:skill3" &&
    signatures.length === 1 &&
    signatures[0] === "{target_effects}{shuffle_resist}Pull2,{stress}+1";
  const legacyBodySlam = view.id === `${TEMPLARS.impaler.id}:skill${TEMPLAR_MIDDLE_ATTACK_SLOT}`;
  let previousScope = "";
  const plannedSignature = plan.effects
    .map((effect) => {
      const scope = effect.type === "damageBonus" ? "target" : effect.scope;
      const prefix =
        scope === previousScope ? "" : scope === "self" ? "{self_effects}Self" : "{target_effects}";
      previousScope = scope;
      let token: string;
      switch (effect.type) {
        case "status":
          token = `${effect.amount ?? ""}{${effect.kind}}${effect.duration}t`;
          break;
        case "heal":
          token = `{heal}${effect.amount}`;
          break;
        case "stress":
          token = `{stress}+${effect.amount}`;
          break;
        case "light":
          token = `{light}${effect.amount > 0 ? "+" : ""}${effect.amount}`;
          break;
        case "damageBonus":
          token = `{damage}+${effect.amount}vs{mark}`;
          break;
        case "shuffle":
          token = `{shuffle}${effect.direction === "push" ? "Push" : "Pull"}${effect.distance}`;
          break;
        case "disease":
          token = "{disease}";
          break;
        case "negativeQuirk":
          token = "{negative_quirk}";
          break;
        case "cleanse":
          token = `Remove${CLEANSE_ORDER.filter((kind) => effect.kinds.includes(kind))
            .map((kind) => `{${kind}}`)
            .join("")}`;
          break;
      }
      return prefix + token;
    })
    .join("");
  if (
    signatures.length === 0 ||
    canonicalRemoveSignature(
      signatures
        .join("")
        .replace(/\{shuffle_resist\}/g, witchPull ? "{shuffle}" : "{shuffle_resist}")
        .replace(/\{self_plate\}/g, "") // 「Self」文字底板是版面装饰，不是效果原语
        .replace(/,/g, "")
        .replace(/PitToss$/, (word) => (legacyBodySlam ? "" : word))
        .replace(/Teleport/g, "") // White Cell Stalk · boss_ability:p031 Teleport 落点由运行时（R-195），印刷整行仅签名守门
        .replace(/\{summon\}/g, "") // Echoing Disassembly / Necromancer 等 · summon 几何 hold，图标仅签名守门
        .replace(/\{damage_or_heal_combined_marker\}(?=\{heal\})/g, "")
        .replace(/\{damage_or_heal_combined_marker\}(\d+)\{heal\}/g, "{heal}$1")
        .replace(/\{heal\}(?:\{heal\})?(\d+)(?:\{heal\})?/g, "{heal}$1"),
    ) !== canonicalRemoveSignature(plannedSignature)
  )
    return refuse("怪物原语内容或作用范围与整行卡面不符");
  const icons = new Map<string, Extract<SkillSegment, { type: "icon" }>>();
  for (const segment of view.effect_lines.flat()) {
    if (segment.type !== "icon") continue;
    if (!segment.icon.key || !["confirmed", "confirmed_rulebook"].includes(segment.icon.naming))
      return refuse("怪物效果包含未确认图标");
    icons.set(segment.icon.key, segment);
  }
  if (witchPull) {
    const original = icons.get("shuffle_resist")!;
    icons.set("shuffle", { ...original, icon: { ...original.icon, key: "shuffle" } });
  }
  return compileMonsterEffects(view, plan.effects, (key) => icons.get(key));
}

function compileMonsterEffects(
  view: HeroSkillCardView,
  effects: MonsterEffectPlan["effects"],
  getIcon: (key: string) => Extract<SkillSegment, { type: "icon" }> | undefined,
) {
  const refuse = (reason: string) => ({ status: "refused" as const, reason });
  const quirkIndex = effects.findIndex((effect) => effect.type === "negativeQuirk");
  const quirkStress = effects[quirkIndex - 1];
  if (quirkIndex >= 0 && quirkStress?.type !== "stress")
    return refuse("负面怪癖需紧接已核实的目标压力（Q-193）");
  const lines: SkillSegment[][] = [];
  type Rules = NonNullable<HeroSkillCardView["rules"]>;
  type SelfRules = NonNullable<Rules["self"]>;
  type TargetRules = NonNullable<Rules["target"]>;
  const statuses: NonNullable<Rules["statuses"]>[number][] = [];
  let stress: TargetRules["stress"];
  let selfHeal: SelfRules["heal"];
  let bonus: Rules["damage"];
  let selfLight = 0,
    targetLight = 0;
  let disease = false;
  /** R21、Q-163：Remove 必须写回同一行自身状态，readVerifiedStatusEffects 才认得出。 */
  let lastSelfStatusLine: number | null = null;
  const icon = (key: string): SkillSegment => {
    const found = getIcon(key);
    if (!found) throw new Error(`怪物效果缺少原始已确认图标 ${key}`);
    return found;
  };
  const text = (text: string): SkillSegment => ({ type: "text", text });
  try {
    for (const effect of effects) {
      if (effect.type === "disease") {
        icon("disease");
        disease = true;
        continue;
      }
      if (effect.type === "negativeQuirk") {
        icon("negative_quirk");
        continue;
      }
      if (effect === quirkStress) {
        icon("stress");
        continue;
      }
      if (effect.type === "light") {
        icon("light");
        if (effect.scope === "self") selfLight += effect.amount;
        else targetLight += effect.amount;
        continue;
      }
      const scope = effect.type === "damageBonus" ? "target" : effect.scope;
      const line: SkillSegment[] = [icon(scope === "self" ? "self_effects" : "target_effects")];
      if (scope === "self") line.push(text("Self"));
      const lineIndex = lines.length;
      switch (effect.type) {
        case "heal":
          if (effect.scope === "self") {
            if (selfHeal) return refuse("怪物效果计划重复自身治疗原语");
            selfHeal = { lineIndex, amount: effect.amount, source: "print_front" };
          }
          line.push(icon("heal"), text(String(effect.amount)));
          break;
        case "status": {
          if (effect.amount !== undefined) line.push(text(String(effect.amount)));
          const segmentIndex = line.length;
          line.push(icon(effect.kind), text(`${effect.duration}t`));
          if (scope === "self") lastSelfStatusLine = lineIndex;
          statuses.push({
            kind: effect.kind,
            scope,
            duration: effect.duration,
            lineIndex,
            segmentIndex,
            ...(effect.amount === undefined ? {} : { amount: effect.amount }),
          });
          break;
        }
        case "stress":
          if (stress) return refuse("怪物效果计划重复压力原语");
          line.push(icon("stress"), text(`+${effect.amount}`));
          stress = { lineIndex, amount: effect.amount, source: "print_front" };
          break;
        case "damageBonus":
          if (bonus) return refuse("怪物效果计划重复条件伤害原语");
          line.push(icon("damage"), text(`+${effect.amount} vs `), icon("mark"));
          bonus = { lineIndex, amount: effect.amount, condition: "marked", source: "print_front" };
          break;
        case "shuffle":
          line.push(
            icon("shuffle"),
            text(`${effect.direction === "push" ? "Push" : "Pull"} ${effect.distance}`),
          );
          break;
        case "cleanse": {
          // 目前只接卡面上的整行「Remove Bleed、Blight」；少一项或多一项都拒绝，不猜。
          if (
            scope !== "self" ||
            lastSelfStatusLine === null ||
            effect.kinds.length !== CLEANSE_ORDER.length
          )
            return refuse("cleanse 需要与自身状态同一行且同时移除 Bleed / Blight");
          const target = lines[lastSelfStatusLine];
          if (!target) return refuse("cleanse 找不到自身状态行");
          target.push(text("Remove"));
          for (const kind of CLEANSE_ORDER) {
            const printed = getIcon(kind);
            const variant = kind === "blight" ? getIcon("blight_resist") : undefined;
            target.push(
              printed ??
                (variant ? { ...variant, icon: { ...variant.icon, key: kind } } : icon(kind)),
            );
          }
          continue;
        }
      }
      lines.push(line);
    }
  } catch (error) {
    return refuse(error instanceof Error ? error.message : String(error));
  }
  const base = view;
  const {
    statuses: _oldStatuses,
    damage: _oldDamage,
    self: oldSelf,
    target: oldTarget,
    ...restRules
  } = view.rules ?? {};
  void _oldStatuses;
  void _oldDamage;
  const selfRules = {
    ...(oldSelf?.range ? { range: true as const } : {}),
    ...(selfHeal ? { heal: selfHeal } : {}),
  };
  const targetRules = {
    ...(oldTarget?.header ? { header: oldTarget.header } : {}),
    ...(stress ? { stress } : {}),
  };
  const rules = {
    ...restRules,
    ...(statuses.length ? { statuses } : {}),
    ...(Object.keys(selfRules).length ? { self: selfRules } : {}),
    ...(Object.keys(targetRules).length ? { target: targetRules } : {}),
    ...(bonus ? { damage: bonus } : {}),
  };
  return {
    status: "ready" as const,
    selfLight,
    targetLight,
    view: {
      ...base,
      rules,
      effect_lines: lines,
      ...(disease ? { targetDisease: true as const } : {}),
      ...(quirkStress?.type === "stress"
        ? { targetNegativeQuirk: { stress: quirkStress.amount } }
        : {}),
    },
  };
}
