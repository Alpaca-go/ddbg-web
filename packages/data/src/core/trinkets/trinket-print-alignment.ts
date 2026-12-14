import { ATTACK_TRINKET_RULES } from "./attack-trinket-rules";
import type { AttackTrinketDefinition } from "./attack-trinket-rules";
import { CORE_TRINKET_BINDINGS } from "./trinket-bindings";
import { STATUS_CHARM_RULES } from "./trinket-rules";

/**
 * 攻击饰品的结构化参数由引擎直接读取；这份校验把同一份数值对回已核准的整面签名，
 * 避免签署与使用规则各写一份后静默漂移。参数仍只由签名核准，引擎读已核准表。
 */
export function attackTrinketPrintProblem(id: keyof typeof ATTACK_TRINKET_RULES): string | null {
  const binding = CORE_TRINKET_BINDINGS[id];
  const rule: AttackTrinketDefinition = ATTACK_TRINKET_RULES[id];
  const [front, back] = binding.faces();
  if (binding.name !== rule.name || binding.level !== rule.level)
    return `${id} 攻击饰品名称或等级与整面签名不一致`;
  if (rule.crit > 0 && !front.includes(`Crit+${rule.crit}`))
    return `${id} Crit ${rule.crit} 未出现在已核准正面`;
  if (rule.accuracy > 0 && !front.includes(`Acc+${rule.accuracy}`))
    return `${id} Acc +${rule.accuracy} 未出现在已核准正面`;
  if (rule.penalty < 0 && !back.includes(`Acc${rule.penalty}`))
    return `${id} Acc ${rule.penalty} 未出现在已核准背面`;
  if (
    rule.damage !== undefined &&
    !(front.includes("{damage}") && front.includes(` +${rule.damage}`))
  )
    return `${id} Damage +${rule.damage} 未出现在已核准正面`;
  if (
    rule.woundOnDamage !== undefined &&
    !(back.includes("{wound}") && back.includes(`suffer ${rule.woundOnDamage} `))
  )
    return `${id} 受伤时 ${rule.woundOnDamage} 伤口未出现在已核准背面`;
  if (
    rule.useStress !== undefined &&
    !(back.includes("{stress}") && back.includes(` +${rule.useStress}`))
  )
    return `${id} 使用压力 +${rule.useStress} 未出现在已核准背面`;
  if (rule.stance !== undefined) {
    const stanceKey = `stance_${rule.stance}`;
    if ("frontStance" in binding) {
      if (binding.frontStance().key !== stanceKey)
        return `${id} 正面姿态图标与 ${rule.stance} 不一致`;
    } else if (!front.includes(`{${stanceKey}}`)) {
      return `${id} 正面缺少 ${rule.stance} 姿态图标`;
    }
  }
  if (
    rule.invertedNotInStance !== undefined &&
    !(back.includes(`{stance_${rule.invertedNotInStance}}`) && back.includes("not in"))
  )
    return `${id} 背面“不在 ${rule.invertedNotInStance}”表述与核准签名不一致`;
  if (
    rule.light !== undefined &&
    !(
      front.includes("{light}") &&
      front.includes("{compare_lte}") &&
      back.includes("{compare_gte}")
    )
  )
    return `${id} 光照条件未出现在已核准双面`;
  return null;
}

/** 状态饰品的数值与持续回合同样对回整面签名。 */
export function statusCharmPrintProblem(id: keyof typeof STATUS_CHARM_RULES): string | null {
  const binding = CORE_TRINKET_BINDINGS[id];
  const rule = STATUS_CHARM_RULES[id];
  const [front, back] = binding.faces();
  const amount = "amount" in rule ? `${rule.amount} ` : "";
  if (
    !front.includes("additional") ||
    !front.includes(`additional ${amount}`) ||
    !front.includes(`{${rule.kind}}`) ||
    !front.includes(` ${rule.duration}t`)
  )
    return `${id} 状态效果数值与已核准正面不一致`;
  if (!back.includes("-1t to a Condition")) return `${id} 背面持续时间修正与核准签名不一致`;
  return null;
}
