import { useState } from "react";
import {
  ABOMINATION_DOUBLE_FACED_SKILL_IDS,
  canSetEquippedSkills,
  readHeroProfile,
  readHeroSkillStanceMarks,
  HERO_SKILL_STANCE_DISPLAY_ORDER,
  type Command,
  type GameState,
} from "@ddbg/engine";
import { SkillEmblem } from "../../card-art/skill-emblem";
import { HeroSkillCardFace } from "../../card-art/hero-skill-card-face";
import { skillPreview } from "../../battle/skill-requirements";
import { stanceLabelZh } from "../tabletop-stance-label";
import type { CardInspectPayload } from "../../shared/card-inspect-modal";
import {
  cachedPrintHeroSkillUrl,
  lookupPrintHeroSkillFace,
} from "../../card-art/resolve-print-hero-skill-art";

export type Profile = NonNullable<ReturnType<typeof readHeroProfile>>;
type Entry = NonNullable<Profile["skills"]>[number];
type Inspect = (payload: CardInspectPayload) => void;
const roman = (n: number) => ["I", "II", "III"][n - 1] ?? n;

export function SkillComparison({
  skill,
  label,
  inspect,
  beast = false,
}: {
  skill: Entry["base"];
  label: string;
  inspect: Inspect;
  beast?: boolean;
}) {
  const back = beast && Object.values(ABOMINATION_DOUBLE_FACED_SKILL_IDS).includes(skill.id);
  const title = ((back && skill.back_face_skill?.name) || skill.name) + " " + roman(skill.level);
  const marks = readHeroSkillStanceMarks(skill);
  const positions =
    marks && HERO_SKILL_STANCE_DISPLAY_ORDER.filter((p) => marks[p] === "lit").map(stanceLabelZh);
  const print = lookupPrintHeroSkillFace(skill.id);
  const front = print ? cachedPrintHeroSkillUrl(print) : undefined;
  const preview = back ? "查看背面效果" : skillPreview(skill);
  return (
    <section className="skill-comparison">
      <h4>
        {label} · {title}
      </h4>
      <button
        type="button"
        aria-label={"放大 " + title}
        onClick={() =>
          inspect({
            title,
            subtitle: label,
            imageUrl: back ? front?.replace("_FRONT.pdf_", "_BACK.pdf_") : front,
            segmentLines: back
              ? skill.back_face_skill?.lines
              : skill.stats_line
                ? [skill.stats_line, ...skill.effect_lines]
                : skill.effect_lines,
            summaryZh: preview,
          })
        }
      >
        <HeroSkillCardFace skillId={skill.id} face={back ? "back" : "front"} label={title} />
      </button>
      {positions && positions.length > 0 && <p>姿态 {positions.join("、")}</p>}
      {preview && <p>{preview}</p>}
    </section>
  );
}

export function HeroSkills({
  game,
  profile,
  send,
  inspect,
  beast,
}: {
  game: GameState;
  profile: Profile;
  send: ((c: Command) => void) | undefined;
  inspect: Inspect;
  beast: boolean;
}) {
  const { hero, skills, slots } = profile;
  const [choice, choose] = useState<string>();
  const [draft, setDraft] = useState<readonly string[]>();
  if (!skills?.length) return <p>当前档案缺少完整的技能归属记录，暂不能换装。</p>;
  const active =
    skills.find((s) => s.base.id === choice) ?? skills.find((s) => s.equipped) ?? skills[0]!;
  const equipped = skills.filter((s) => s.equipped).map((s) => s.base.id);
  const selected = draft ?? equipped;
  const proposed = [...equipped, ...skills.filter((s) => !s.equipped).map((s) => s.base.id)].slice(
    0,
    slots,
  );
  const editable =
    !!send &&
    !game.trinketChoice &&
    !game.inventoryOverflowHold &&
    !game.inventoryOverflowTurn &&
    canSetEquippedSkills(game, hero.id, proposed);
  const changed =
    !!draft && (draft.length !== equipped.length || draft.some((id) => !equipped.includes(id)));
  const missing = skills.filter((s) => s.temporary && !selected.includes(s.base.id));
  const approved = editable && changed && canSetEquippedSkills(game, hero.id, selected);
  const toggle = (id: string) => {
    if (selected.includes(id)) setDraft(selected.filter((s) => s !== id));
    else if (selected.length < slots) setDraft([...selected, id]);
  };
  const inHand = selected.includes(active.base.id);
  const cost = profile.prices.skill;
  return (
    <div className="sheet-skills">
      <div className="skill-slots">
        <strong>
          {changed ? "预选" : "已装备"} {selected.length}/{slots}
        </strong>
        <span>
          拥有 {skills.length} · 永久升级每项 {cost.xp} XP + {cost.gold} 金
        </span>
      </div>
      <div className="owned-skills" aria-label="已拥有技能">
        {skills.map(({ base, current, temporary }) => {
          const equipped = selected.includes(base.id);
          return (
            <button
              type="button"
              key={base.id}
              aria-pressed={base === active.base}
              data-testid={"profile-skill-" + base.id}
              data-equipped={equipped}
              onClick={() => choose(base.id)}
            >
              <SkillEmblem id={current.id} back={beast} />
              <span>
                {(beast && current.back_face_skill?.name) || current.name} {roman(current.level)}
              </span>
              <small>
                {equipped ? (changed ? "已选" : "已装备") : "备用"}
                {temporary ? " · 铁匠" : ""}
              </small>
            </button>
          );
        })}
      </div>
      {editable ? (
        <div className="skill-edit">
          <button
            type="button"
            onClick={() => toggle(active.base.id)}
            disabled={!inHand && selected.length >= slots}
          >
            {inHand ? "卸下" : "装入"} {active.base.name}
          </button>
          <button
            type="button"
            className="campaign-primary"
            disabled={!approved}
            onClick={() => {
              if (approved)
                send?.({ type: "setEquippedSkills", actorId: hero.id, skillIds: selected });
            }}
          >
            确认换装
          </button>
          <button type="button" disabled={!draft} onClick={() => setDraft(undefined)}>
            重置选择
          </button>
          <span>
            {selected.length >= slots
              ? "先卸下一项，再装入备用技能。"
              : "还需装入 " + (slots - selected.length) + " 项。"}
          </span>
        </div>
      ) : (
        <p>回村结算完成后可免费换装。待选决定或事件结算中暂不可更换。</p>
      )}
      {missing.length > 0 && (
        <p className="sheet-warn">
          铁匠已强化 {missing.map((s) => s.base.name).join("、")}，出征前须装回原卡。
        </p>
      )}
      <div className="skill-split">
        <SkillComparison skill={active.base} label="永久" inspect={inspect} beast={beast} />
        {active.temporary ? (
          <SkillComparison
            skill={active.temporary}
            label="铁匠临时"
            inspect={inspect}
            beast={beast}
          />
        ) : active.next ? (
          <SkillComparison skill={active.next} label="公会下一级" inspect={inspect} beast={beast} />
        ) : (
          <p>{active.base.level === 3 ? "技能已达 III 级" : "无已核实的下一级卡"}</p>
        )}
      </div>
    </div>
  );
}
