import { useState } from "react";
import type { FormalHeroName, QuestParty } from "@ddbg/engine";
import { heroTitles } from "../../shared/hero-name";
import { SkillEmblem } from "../../card-art/skill-emblem";
import { formalHeroLevel1Skills, stanceLabels, type EmbarkSkill } from "./formal-party";

type Props = {
  party: QuestParty;
  names: readonly FormalHeroName[];
  locked: readonly boolean[];
  healing: number;
  onApply: (next: QuestParty) => void;
};

function skillRole(s: EmbarkSkill) {
  return (
    [s.heal && "治疗", s.attack && "伤害", s.control && "控制", s.longRange && "距离 2 及以上"]
      .filter(Boolean)
      .join(" · ") || "其他技能"
  );
}

/** 只建议本队已解锁英雄的起手治疗。空槽优先，其次替换当前姿态未点亮的技能。 */
export function HealingReview({ party, names, locked, healing, onApply }: Props) {
  const [choice, setChoice] = useState("");
  const [replace, setReplace] = useState("");
  const candidates = party
    .flatMap((hero, i) => {
      const skills = formalHeroLevel1Skills(names[i]!);
      const equipped = skills.filter((s) => hero.skillIds.includes(s.id));
      const fits = (s: EmbarkSkill) => s.stances.includes(hero.stance);
      const outgoing = equipped
        .filter((s) => !s.heal || !fits(s))
        .sort((a, b) => Number(fits(a)) - Number(fits(b)));
      const full = equipped.length === 3;
      return skills
        .filter((s) => s.heal)
        .map((s) => {
          const blocked = hero.skillIds.includes(s.id)
            ? fits(s)
              ? "已装备"
              : "已装备，需换位"
            : locked[i]
              ? "技能已锁定"
              : !fits(s)
                ? "需要换位"
                : full && !outgoing.length
                  ? "已满配治疗"
                  : "";
          return {
            hero,
            i,
            s,
            blocked,
            full,
            outgoing,
            ready: equipped.filter(fits).length,
            priority: !full ? 0 : outgoing[0] && !fits(outgoing[0]) ? 1 : 2,
          };
        });
    })
    .sort((a, b) => Number(!!a.blocked) - Number(!!b.blocked) || a.priority - b.priority);
  const selected =
    candidates.find((c) => !c.blocked && c.s.id === choice) ??
    (!healing ? candidates.find((c) => !c.blocked) : undefined);
  const loss = selected?.full
    ? (selected.outgoing.find((s) => s.id === replace) ?? selected.outgoing[0])
    : undefined;
  const losesReady = !!loss && !!selected && loss.stances.includes(selected.hero.stance);
  function apply() {
    if (!selected || locked[selected.i] || (selected.full && !loss)) return;
    const { hero, s } = selected;
    const skillIds = loss
      ? hero.skillIds.map((id) => (id === loss.id ? s.id : id))
      : [...hero.skillIds, s.id];
    onApply(party.map((h, i) => (i === selected.i ? { ...hero, skillIds } : h)));
  }
  return (
    <>
      <h2>起手治疗 · {healing} 项</h2>
      <p>只统计已装备、起手姿态点亮且卡面有治疗命中值的技能。实战仍需满足距离、目标与命中条件。</p>
      {healing > 0 && (
        <section className="active-healers">
          {candidates
            .filter((c) => c.blocked === "已装备")
            .map(({ s, i }) => (
              <div key={s.id}>
                <b>
                  {heroTitles[names[i]!]} · {s.name}
                </b>{" "}
                · {s.reach} · 治疗 {s.healing?.amount} × {s.healing?.targets} 人
              </div>
            ))}
        </section>
      )}
      <div className="healing-options" role="group" aria-label="本队治疗技能">
        {candidates
          .filter((c) => c.blocked !== "已装备")
          .map(({ s, i, blocked }) => (
            <button
              key={s.id}
              type="button"
              disabled={!!blocked}
              aria-pressed={selected?.s.id === s.id}
              onClick={() => {
                setChoice(s.id);
                setReplace("");
              }}
            >
              <SkillEmblem id={s.id} />
              <b>
                {heroTitles[names[i]!]} · {s.name}
              </b>
              <span>{s.stances.map((p) => stanceLabels[p]).join(" / ")}</span>
              <small>
                {blocked || (s.id === candidates[0]?.s.id && !healing ? "新手建议" : "可换入")}
              </small>
            </button>
          ))}
      </div>
      {selected ? (
        <section className="healing-preview" aria-label="治疗配置预览">
          <h3>
            {heroTitles[names[selected.i]!]} · {stanceLabels[selected.hero.stance]}位
          </h3>
          {loss && (
            <label>
              换出{" "}
              <select value={loss.id} onChange={(e) => setReplace(e.target.value)}>
                {selected.outgoing.map((s) => (
                  <option value={s.id} key={s.id}>
                    {s.name} · {skillRole(s)}
                    {s.stances.includes(selected.hero.stance) ? "" : "（未点亮）"}
                  </option>
                ))}
              </select>
            </label>
          )}
          <div aria-live="polite">
            <p>
              换入 <b>{selected.s.name}</b> ·{" "}
              {selected.s.healing?.self
                ? "自身"
                : "最多 " + selected.s.healing?.targets + " 名英雄"}{" "}
              · 命中治疗 {selected.s.healing?.amount}
              {selected.s.healing?.critical && " · 暴击治疗 " + selected.s.healing.critical}
            </p>
            <p>
              此位点亮 {selected.ready} → {selected.ready + 1 - Number(losesReady)} 项 ·
              全队起手治疗 {healing} → {healing + 1} 项
            </p>
            {loss && (
              <p>
                {losesReady
                  ? "将失去 " + loss.name + " 的起手效果。"
                  : loss.name + " 当前未点亮，换出后其他姿态也无法使用。"}
              </p>
            )}
          </div>
          <button type="button" className="campaign-primary" onClick={apply}>
            确认换入 {selected.s.name}
          </button>
        </section>
      ) : (
        <p>
          {candidates.some((c) => !c.blocked)
            ? "可点选备用技能比较换入效果。"
            : candidates.length
              ? "当前没有直接可换入的技能。可先解锁技能或调整姿态。"
              : "本队没有符合条件的治疗技能。可更换英雄，也可照常出征。"}
        </p>
      )}
    </>
  );
}
