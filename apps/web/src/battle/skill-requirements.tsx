import {
  ABOMINATION_DOUBLE_FACED_SKILL_IDS,
  HERO_SKILL_STANCE_DISPLAY_ORDER,
  heroSkillUsesSelfTarget,
  readHeroSkillStanceMarks,
  readPrintedRange,
  readPrintedTargets,
} from "@ddbg/engine";
import type { HeroSkillCardView } from "@ddbg/engine";
import { ICON_EFFECT_MAP } from "../shared/icon-catalog";
import { SemanticIconBadge } from "../shared/semantic-icon-badge";

function formatStatusSuffix(status: {
  readonly amount?: number | undefined;
  readonly duration?: number | undefined;
}): string {
  const parts: string[] = [];
  if (status.amount !== undefined) parts.push(String(status.amount));
  if (status.duration !== undefined) parts.push(`${status.duration} 回合`);
  return parts.length > 0 ? ` ${parts.join("·")}` : "";
}

function formatShuffleText(sh: { readonly direction: "push" | "pull"; readonly distance: number }) {
  return `${sh.direction === "push" ? "Push" : "Pull"} ${sh.distance}`;
}

type StatusChip = {
  readonly kind: string;
  readonly scope: "self" | "target";
  readonly amount?: number | undefined;
  readonly duration?: number | undefined;
};

type ShuffleChip = {
  readonly scope: "self" | "target";
  readonly text: string;
};

type RemovalChip = {
  readonly scope: "self" | "target";
  readonly kind: "bleed" | "blight";
};

export function collectVerifiedSkillBadges(skill: HeroSkillCardView) {
  const rules = skill.rules;
  const ignoreSet = new Set<"protection" | "guard">();
  for (const item of rules?.ignores ?? []) ignoreSet.add(item.kind);
  if (rules?.directAttack?.ignoresProtection) ignoreSet.add("protection");
  if (rules?.directAttack?.ignoresGuard) ignoreSet.add("guard");

  const statusChips: StatusChip[] = [];
  const primary =
    rules?.directAttack ?? rules?.healSupport ?? rules?.buffGuard ?? rules?.control ?? undefined;
  if (primary) {
    for (const s of primary.onHit ?? []) {
      statusChips.push({ kind: s.kind, scope: "target", amount: s.amount, duration: s.duration });
    }
    for (const s of primary.onUse ?? []) {
      statusChips.push({ kind: s.kind, scope: "self", amount: s.amount, duration: s.duration });
    }
  } else {
    for (const s of rules?.statuses ?? []) {
      statusChips.push({ kind: s.kind, scope: s.scope, amount: s.amount, duration: s.duration });
    }
  }

  const shuffleChips: ShuffleChip[] = [];
  if (rules?.directAttack?.targetShuffle) {
    shuffleChips.push({
      scope: "target",
      text: formatShuffleText(rules.directAttack.targetShuffle),
    });
  }
  if (rules?.directAttack?.selfShuffle) {
    shuffleChips.push({ scope: "self", text: formatShuffleText(rules.directAttack.selfShuffle) });
  }
  if (rules?.buffGuard?.targetShuffle) {
    shuffleChips.push({ scope: "target", text: formatShuffleText(rules.buffGuard.targetShuffle) });
  }
  if (rules?.buffGuard?.selfShuffle) {
    shuffleChips.push({ scope: "self", text: formatShuffleText(rules.buffGuard.selfShuffle) });
  }
  if (rules?.control?.selfShuffle) {
    shuffleChips.push({ scope: "self", text: formatShuffleText(rules.control.selfShuffle) });
  }
  if (shuffleChips.length === 0) {
    for (const sh of rules?.shuffle ?? []) {
      shuffleChips.push({ scope: sh.scope, text: sh.text });
    }
  }

  const removalChips: RemovalChip[] = [];
  const structuredRemovals = rules?.healSupport?.removal ?? rules?.buffGuard?.removal;
  for (const rem of structuredRemovals ?? rules?.removal ?? []) {
    for (const kind of rem.kinds) {
      removalChips.push({ scope: rem.scope, kind });
    }
  }

  return {
    ignores: [...ignoreSet],
    statuses: statusChips,
    shuffles: shuffleChips,
    removals: removalChips,
  };
}

export function skillPreview(skill: HeroSkillCardView) {
  const range = readPrintedRange(skill);
  const { ignores, statuses, shuffles, removals } = collectVerifiedSkillBadges(skill);
  const attack = skill.rules?.directAttack;
  const heal = skill.rules?.healSupport?.hit?.heal;
  const effect = (key: string) => ICON_EFFECT_MAP[key]?.zh ?? key;
  return [
    range.kind === "exact"
      ? "距离 " + range.distance
      : range.kind === "interval"
        ? "距离 " + range.min + "–" + range.max
        : null,
    attack && "伤害 " + attack.hit.damage + " / 暴击 " + attack.critical.damage,
    heal !== undefined && "治疗 " + heal,
    ...ignores.map((i) => "无视" + effect(i)),
    ...statuses.map(
      (st) => (st.scope === "self" ? "自身" : "") + effect(st.kind) + formatStatusSuffix(st),
    ),
    ...shuffles.map(
      (sh) =>
        (sh.scope === "self" ? "自身" : "") + sh.text.replace("Push", "推").replace("Pull", "拉"),
    ),
    ...removals.map((rem) => (rem.scope === "self" ? "自身" : "") + "移除" + effect(rem.kind)),
  ]
    .filter(Boolean)
    .join(" · ");
}

/** 只展示引擎已核实的卡面要求，不另行判定所选目标能否出手。 */
export function SkillRequirements({ skill }: { readonly skill: HeroSkillCardView }) {
  const range = readPrintedRange(skill);
  const targets = readPrintedTargets(skill);
  const self = heroSkillUsesSelfTarget(skill);
  const stanceMarks = readHeroSkillStanceMarks(skill);
  const litStances = stanceMarks
    ? HERO_SKILL_STANCE_DISPLAY_ORDER.filter((stance) => stanceMarks[stance] === "lit")
    : [];
  const { ignores, statuses, shuffles, removals } = collectVerifiedSkillBadges(skill);

  const hasBadges =
    litStances.length > 0 ||
    ignores.length > 0 ||
    statuses.length > 0 ||
    shuffles.length > 0 ||
    removals.length > 0;

  const rangeLabel =
    range.kind === "exact"
      ? `区域距离 ${range.distance}`
      : range.kind === "interval"
        ? `区域距离 ${range.min}–${range.max}`
        : "未核实";
  const targetsLabel = self
    ? "自身"
    : targets.kind === "exact"
      ? `同一区域内最多 ${targets.max} 个目标`
      : "未核实";
  const allAllies = Object.values(ABOMINATION_DOUBLE_FACED_SKILL_IDS).includes(skill.id);

  return (
    <div className="muted" data-testid="skill-requirements">
      {hasBadges && (
        <div className="skill-req-badges" data-testid="skill-requirement-badges">
          {litStances.map((stance) => (
            <SemanticIconBadge
              key={`stance-${stance}`}
              iconKey={`stance_${stance}`}
              bracketed={false}
              extraHint="该技能可从此姿态发动"
            />
          ))}
          {ignores.map((kind) => (
            <SemanticIconBadge
              key={`ignore-${kind}`}
              iconKey={kind}
              bracketed={false}
              suffix=" 无视"
              extraHint={
                kind === "protection" ? "本次攻击无视目标的防护减伤" : "本次攻击无视目标的守护代承"
              }
            />
          ))}
          {statuses.map((st, idx) => (
            <SemanticIconBadge
              key={`status-${st.kind}-${st.scope}-${idx}`}
              iconKey={st.kind}
              bracketed={false}
              suffix={`${formatStatusSuffix(st)}${st.scope === "self" ? "（自身）" : ""}`}
            />
          ))}
          {shuffles.map((sh, idx) => (
            <SemanticIconBadge
              key={`shuffle-${idx}`}
              iconKey="shuffle"
              bracketed={false}
              suffix={` ${sh.text}${sh.scope === "self" ? "（自身）" : ""}`}
            />
          ))}
          {removals.map((rem, idx) => (
            <SemanticIconBadge
              key={`remove-${idx}-${rem.kind}`}
              iconKey={rem.kind}
              bracketed={false}
              suffix={` 移除${rem.scope === "self" ? "（自身）" : ""}`}
            />
          ))}
        </div>
      )}
      {!self && <p>卡面射程：{rangeLabel}</p>}
      <p>卡面目标：{allAllies ? "所有存活队友（跨区域）；自身效果同时结算" : targetsLabel}</p>
      {!self && (range.kind === "exact" || range.kind === "interval") && (
        <p>目标区域更低时，可额外选择射程上限 +1 的距离。</p>
      )}
      <p>出手仍须满足卡面目标类型、姿态与战斗条件。</p>
    </div>
  );
}
