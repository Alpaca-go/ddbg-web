import type { SkillOpportunity } from "./battle-intent";
import type { HeroSkillCardView, SkillStance } from "@ddbg/engine";
import { readHeroSkillStanceMarks, HERO_SKILL_STANCE_DISPLAY_ORDER } from "@ddbg/engine";
import { stanceLabelZh } from "../tabletop/tabletop-stance-label";
import { SkillEmblem, SkillPrintPreview } from "../card-art/skill-emblem";

export function BattleSkillButton({
  skill,
  stance,
  back,
  selected,
  opportunity,
  used,
  index,
  pick,
}: {
  skill: HeroSkillCardView & {
    name: string;
    level: number;
    back_face_skill?: { readonly name: string } | null | undefined;
  };
  stance: SkillStance | undefined;
  back: boolean;
  selected: boolean;
  used: boolean;
  opportunity: SkillOpportunity | undefined;
  index: number;
  pick: () => void;
}) {
  const name = (back && skill.back_face_skill?.name) || skill.name;
  const label = name + " " + (["I", "II", "III"][skill.level - 1] ?? skill.level);
  const marks = readHeroSkillStanceMarks(skill);
  const positions = marks
    ? HERO_SKILL_STANCE_DISPLAY_ORDER.filter((id) => marks[id] === "lit")
    : [];
  const shortcut = index < 9 ? String(index + 1) : undefined;
  const outOfPosition = stance && positions.length > 0 && !positions.includes(stance);
  const state =
    opportunity === "角色"
      ? "有目标"
      : opportunity === "自身"
        ? "自身"
        : opportunity === "空区"
          ? "可选空区"
          : opportunity === "未找到"
            ? outOfPosition
              ? "需换位"
              : "暂无目标"
            : undefined;
  const hint = used
    ? "本回合已用"
    : positions.length
      ? "卡面姿态 · " + positions.map(stanceLabelZh).join("、")
      : undefined;
  return (
    <SkillPrintPreview id={skill.id} back={back}>
      <button
        type="button"
        className="battle-ability"
        data-testid={"card-face-" + skill.id}
        aria-label={label}
        aria-pressed={selected}
        aria-keyshortcuts={used ? undefined : shortcut}
        aria-description={[state, hint].filter(Boolean).join(" · ") || undefined}
        data-available={opportunity && opportunity !== "未找到"}
        data-off-stance={outOfPosition}
        disabled={used}
        onClick={pick}
      >
        <SkillEmblem id={skill.id} back={back} />
        {shortcut && <kbd aria-hidden="true">{shortcut}</kbd>}
        <span>{label}</span>
        {used ? (
          <small>本回合已用</small>
        ) : (
          positions.length > 0 && (
            <span className="ability-ranks" aria-hidden="true">
              {HERO_SKILL_STANCE_DISPLAY_ORDER.map((id) => (
                <i key={id} data-lit={positions.includes(id)} data-current={id === stance}>
                  {stanceLabelZh(id).slice(0, 1)}
                </i>
              ))}
            </span>
          )
        )}
        {!used && state && <small className="ability-ready">{state}</small>}
      </button>
    </SkillPrintPreview>
  );
}
