import { useRef, useState } from "react";
import {
  EMBARK_ROSTER_SLOT_STANCES,
  type FormalHeroName,
  type QuestParty,
  readPrintedRange,
} from "@ddbg/engine";
import { collectVerifiedSkillBadges } from "../../battle/skill-requirements";
import { heroTitles } from "../../shared/hero-name";
import { stanceFit, stanceLabels } from "./formal-party";

const order = [...EMBARK_ROSTER_SLOT_STANCES].reverse();
type Stance = (typeof order)[number];
function arrangements(slots: readonly Stance[]): Stance[][] {
  return slots.length
    ? slots.flatMap((slot) =>
        arrangements(slots.filter((s) => s !== slot)).map((tail) => [slot, ...tail]),
      )
    : [[]];
}
const formations = arrangements(order);
export function evaluateFormation(party: QuestParty, names: readonly FormalHeroName[]) {
  const rows = party.map((hero, i) =>
    order.map((s) => stanceFit(names[i]!, hero.skillIds, s).picked),
  );
  const evaluate = (placement: Stance[]) => {
    const skills = placement.map((s, i) => rows[i]![order.indexOf(s)]!);
    return {
      placement,
      skills,
      ready: skills.flat().length,
      blocked: skills.filter((a) => !a.length).length,
      changes: placement.filter((s, i) => s !== party[i]!.stance).length,
    };
  };
  const current = evaluate(party.map((h) => h.stance));
  const best = formations
    .map(evaluate)
    .sort((a, b) => a.blocked - b.blocked || b.ready - a.ready || a.changes - b.changes)[0]!;
  return { current, best, rows };
}

type Props = {
  party: QuestParty;
  names: readonly FormalHeroName[];
  onApply: (party: QuestParty) => void;
};
function FormationReview({ party, names, onApply }: Props) {
  const { current, best, rows } = evaluateFormation(party, names);
  const skills = current.skills.flat();
  const categories = [
    ["直接伤害", skills.filter((s) => s.rules?.directAttack)],
    ["治疗", skills.filter((s) => s.rules?.healSupport?.hit?.heal)],
    [
      "控制",
      skills.filter((s) => {
        const { statuses, shuffles } = collectVerifiedSkillBadges(s);
        return (
          statuses.some((st) => st.scope === "target" && st.kind === "stun") ||
          shuffles.some((sh) => sh.scope === "target")
        );
      }),
    ],
    [
      "距离 2 及以上",
      skills.filter((s) => {
        const r = readPrintedRange(s);
        return r.kind === "exact" ? r.distance >= 2 : r.kind === "interval" && r.max >= 2;
      }),
    ],
  ] as const;
  return (
    <>
      <h2>
        队伍战术 · 当前可用 {current.ready} / {party.reduce((n, h) => n + h.skillIds.length, 0)}
      </h2>
      <p>按已选技能的起手姿态统计。点亮的位置是当前站位，实战还需满足目标和距离条件。</p>
      <table>
        <thead>
          <tr>
            <th>英雄</th>
            {order.map((s) => (
              <th key={s}>{stanceLabels[s]}</th>
            ))}
            <th>当前可用技能</th>
          </tr>
        </thead>
        <tbody>
          {order.map((stance) => {
            const i = current.placement.indexOf(stance);
            return (
              <tr key={stance}>
                <th>{heroTitles[names[i]!]}</th>
                {rows[i]!.map((list, j) => (
                  <td
                    key={order[j]}
                    title={list.map((s) => s.name).join("、") || "无可用技能"}
                    data-current={stance === order[j]}
                    data-empty={!list.length}
                  >
                    {list.length}/{party[i]!.skillIds.length}
                  </td>
                ))}
                <td>{current.skills[i]!.map((s) => s.name).join(" · ") || "建议换位或更换技能"}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <ul>
        {categories.map(([label, list]) => (
          <li key={label} title={list.map((s) => s.name).join("、")}>
            {label} <b>{list.length} 项</b>
          </li>
        ))}
      </ul>
      {best.changes ? (
        <section>
          <h3>建议阵型 · 可用 {best.ready} 项</h3>
          <p>
            {order
              .map((s) => stanceLabels[s] + " · " + heroTitles[names[best.placement.indexOf(s)]!])
              .join("　→　")}
          </p>
          <p>先让更多人有技能可用，再比较可用总数和换位人数。只调整站位，保留技能和锁定状态。</p>
          <button
            type="button"
            onClick={() => onApply(party.map((h, i) => ({ ...h, stance: best.placement[i]! })))}
          >
            采用建议阵型
          </button>
        </section>
      ) : (
        <p>现有站位已覆盖最多可用技能。{best.blocked ? "如需补足，请更换技能。" : ""}</p>
      )}
    </>
  );
}
export function PartyTactics(props: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => {
          setOpen(true);
          ref.current?.showModal();
        }}
      >
        队伍战术
      </button>
      <dialog
        className="tactics-dialog"
        aria-label="队伍战术"
        ref={ref}
        onClose={() => setOpen(false)}
      >
        <button className="close-review" type="button" onClick={() => ref.current?.close()}>
          关闭
        </button>
        {open && (
          <FormationReview
            {...props}
            onApply={(p) => {
              props.onApply(p);
              ref.current?.close();
            }}
          />
        )}
      </dialog>
    </>
  );
}
