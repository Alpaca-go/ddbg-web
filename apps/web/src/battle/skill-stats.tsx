import { heroSkillUsesSelfTarget, readPrintedRange, type HeroSkillCardView } from "@ddbg/engine";
import { ICON_EFFECT_MAP } from "../shared/icon-catalog";
import { collectVerifiedSkillBadges } from "./skill-badges";

// 沿用原行动栏的出手消耗。这里仅排版卡面值，目标修正与概率由 TargetForecast 展示。
export const skillActionCost = 1;
type Stat = [label: string, value: string | number];

export function skillStats(skill: HeroSkillCardView, back = false): Stat[] {
  const rows: Stat[] = [["消耗", skillActionCost]];
  const add = (label: string, value?: string | number) => {
    if (value !== undefined) rows.push([label, value]);
  };
  const {
    directAttack: attack,
    healSupport: heal,
    buffGuard: guard,
    control,
    special,
  } = skill.rules ?? {};
  const range = readPrintedRange(skill);
  if (heroSkillUsesSelfTarget(skill)) add("目标", "自身");
  else if (range.kind === "exact") add("距离", range.distance);
  else if (range.kind === "interval") add("距离", range.min + "–" + range.max);

  if (special?.kind === "transform") {
    const face = back ? special.back : special.front;
    if ("selfHeal" in face) add("自身治疗", face.selfHeal);
    add("自身压力", face.selfStress);
    add("队友压力", face.alliesStress);
    add(back ? "自身减益" : "自身增益", face.onUseDuration + " 回合");
    return rows;
  }
  if (special?.kind === "flare") {
    add("精准", special.hit.threshold);
    add("混合目标", special.mixedTargets);
    add("敌方减益", special.monsterDebuffDuration + " 回合");
    return rows;
  }
  if (special?.kind === "transfer") add("效果", "转移");
  add("精准", (attack ?? heal ?? control ?? guard)?.hit?.threshold);
  if (attack) {
    add("伤害", attack.hit.damage);
    add("暴击伤害", attack.critical.damage);
  } else {
    add("治疗", heal?.hit?.heal ?? heal?.targetHeal);
    add("暴击治疗", heal?.critical?.heal);
    add("目标压力", heal?.targetStress);
    add("光照", heal?.targetLight ?? guard?.selfLight ?? guard?.targetLight);
    add("自身治疗", heal?.selfHealStress?.heal ?? heal?.selfHeal);
    add("自身压力", heal?.selfHealStress?.stress ?? heal?.selfStress);
    const { statuses, shuffles, removals } = collectVerifiedSkillBadges(skill);
    for (const status of statuses) {
      const label =
        (status.scope === "self" ? "自身" : "") + (ICON_EFFECT_MAP[status.kind]?.zh ?? status.kind);
      add(label, status.duration === undefined ? status.amount : status.duration + " 回合");
    }
    if (control?.targetShuffleChoice) add("推或拉", control.targetShuffleChoice.distance);
    for (const shift of shuffles)
      add(
        shift.scope === "self" ? "自身位移" : "目标位移",
        shift.text.replace("Push", "推").replace("Pull", "拉"),
      );
    if (removals.length)
      add("移除", removals.map((r) => ICON_EFFECT_MAP[r.kind]?.zh ?? r.kind).join("、"));
    if (rows.length === 1) add("效果", "见详情");
  }
  return rows;
}

export function SkillStats({
  skill,
  back,
  compact = false,
}: {
  skill: HeroSkillCardView;
  back: boolean;
  compact?: boolean;
}) {
  const stats = skillStats(skill, back);
  return (
    <dl className="ability-stats" data-compact={compact} aria-label="卡面数值">
      {stats.slice(0, 5).map(([key, value], i) => (
        <div key={i}>
          <dt>{key}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}
