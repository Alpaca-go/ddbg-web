import { stanceLabelZh } from "../tabletop/tabletop-stance-label";
import { readHeroSkillStanceMarks } from "@ddbg/engine";
import { useState, useEffect, useRef } from "react";
import {
  heroSkillSlotCount,
  ownedHeroSkills,
  type GameState,
  type FormalHeroName,
} from "@ddbg/engine";
import { HeroPortrait } from "../card-art/hero-portrait";
import { SkillEmblem } from "../card-art/skill-emblem";
import { heroName, partyName, playerText } from "../shared/hero-name";
import { TrinketEffects } from "./hamlet/hamlet-choice";
import type { DungeonDispatch } from "./view-props";
import { skillPreview } from "../battle/skill-requirements";
import "./estate.css";

type Props = { game: GameState; dispatch: DungeonDispatch };
export function EstateDecision({ game, dispatch }: Props) {
  const d = game.dungeon!,
    draft = d.replacementPreparation,
    estate = d.deathTrinketChoice;
  const question = estate ?? draft!.choice,
    who = partyName(game, question.actorId!);
  const turn = game.battle?.encounter?.turn;
  const current = turn?.type === "hero" ? partyName(game, turn.actorId) : undefined;
  const box = useRef<HTMLElement>(null);
  const [review, setReview] = useState("");
  const [picks, setPicks] = useState<string[]>([]);
  const [candidate, look] = useState("");
  const title = estate ? "分配遗物" : "驿站补员";
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    el.focus({ preventScroll: true });
    el.scrollIntoView({ block: "nearest" });
  }, [question.id]);
  const choose = (optionId: string) =>
    dispatch({ type: "resolveChoice", choiceId: question.id, optionId });
  const catalog = d.battleCatalog!;
  const h = draft?.hero,
    stat = catalog?.heroStats.find((s) => s.id === h?.heroStatId);
  const roster = catalog?.heroStats.find((s) => s.id === candidate);
  const items = game.battle?.trinkets ?? d.trinkets;
  const gear = items?.held.filter((t) => t.heroId === question.actorId) ?? [];
  const card = gear.find((t) => question.id.endsWith(":" + t.cardId));
  const flagged = question.options.find((o) => o.id === review);
  const old =
    flagged &&
    items?.held.find((t) => flagged.id === "replace:" + JSON.stringify([t.heroId, t.cardId]));
  const slots = h ? heroSkillSlotCount(h.level!) : 0;
  const chosen = h?.skillIds ?? [];
  const entry =
    (["aggressive", "defensive", "ranged", "support"] as const)[
      d.heroes.filter((m) => !m.dead).length + (d.preparedReplacements?.length ?? 0)
    ] ?? "support";
  const recruits = h && catalog ? ownedHeroSkills(h, catalog) : undefined;
  const levelOne = (name: string) => catalog.skills.filter((s) => s.hero === name && s.level === 1);
  const highlight = roster ? levelOne(roster.name) : [];
  const positions = (s: (typeof catalog.skills)[number]) => {
    const marks = readHeroSkillStanceMarks(s);
    return (["aggressive", "defensive", "ranged", "support"] as const)
      .filter((p) => marks?.[p] === "lit")
      .map(stanceLabelZh)
      .join("/");
  };
  return (
    <section
      ref={box}
      className="estate"
      data-testid="estate-decision"
      tabIndex={-1}
      aria-label={title}
      onClickCapture={(e) => {
        if (e.detail > 1) {
          e.preventDefault();
          e.stopPropagation();
        }
      }}
      onKeyDownCapture={(e) => {
        if (e.repeat && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          e.stopPropagation();
        }
      }}
    >
      <header>
        <strong>
          {title} · {who}
          {stat &&
            " → " +
              heroName(stat.name) +
              " " +
              stat.level +
              " 级 · 生命 " +
              stat.life +
              " · 闪避 " +
              stat.dodge +
              " · 经验 " +
              h?.xp}
        </strong>
        {game.battle && (
          <span>
            {current ? "暂停" + current + "的回合" : "战斗暂停"} ·{" "}
            {d.finalFormSequence
              ? "处理遗物后由幸存者继续，最终战不补人"
              : "处理后继续，替补战后入队"}
          </span>
        )}
      </header>
      {(estate || draft?.stage === "hero") &&
        d.heroes.some((h) => h.id === question.actorId && h.deathReason === "madness") && (
          <p className="estate-risk">
            {who}原有三张负面怪癖，
            {d.hamletReturn?.resolveRoles[question.actorId!] === "affliction"
              ? "苦难转化取得"
              : "取得"}
            第四张后发疯阵亡，与死门骰无关。
          </p>
        )}
      {estate ? (
        <>
          <p>
            存活队友可接收 · {who}还有 {gear.length} 件待处理
          </p>
          {flagged ? (
            <div className="estate-check" role="group" aria-label="确认遗物去向">
              <strong>{playerText(game, flagged.label)}</strong>
              <p>弃置后不能撤销。{old ? "原饰品将离开队伍。" : "这件遗物将离开队伍。"}</p>
              {old && <TrinketEffects id={old.cardId} face={old.face} />}
              <button onClick={() => setReview("")}>取消，重新选择</button>
              <button className="estate-risk" onClick={() => choose(flagged.id)}>
                确认弃置{old ? "旧饰品" : "遗物"}
              </button>
            </div>
          ) : (
            <div className="estate-items">
              {["take:", "replace:", "discard"].map((prefix) => (
                <div key={prefix}>
                  {estate.options
                    .filter((o) => o.id.startsWith(prefix))
                    .map((o) => (
                      <button
                        type="button"
                        key={o.id}
                        className={
                          prefix === "take:"
                            ? "estate-take"
                            : prefix === "discard"
                              ? "estate-risk"
                              : ""
                        }
                        onClick={() => (prefix === "take:" ? choose(o.id) : setReview(o.id))}
                      >
                        {playerText(game, o.label)}
                      </button>
                    ))}
                </div>
              ))}
            </div>
          )}
          {card && (
            <div className="estate-effects">
              <TrinketEffects id={card.cardId} />
              <TrinketEffects id={card.cardId} face="inverted" />
            </div>
          )}
        </>
      ) : draft?.stage === "hero" ? (
        <>
          <p>
            新英雄继承驿站 {d.stagecoachXp ?? 0} XP，消耗 1 枚等待代币。点人选查看，再确认招募。
          </p>
          <div className="estate-grid estate-candidates">
            {question.options.map((o) => {
              const s = catalog.heroStats.find((s) => s.id === o.id);
              return (
                <button
                  type="button"
                  key={o.id}
                  aria-label={o.label}
                  aria-pressed={candidate === o.id}
                  onClick={() => look(o.id)}
                >
                  {s ? (
                    <>
                      <HeroPortrait name={s.name as FormalHeroName} />
                      <span>
                        {heroName(s.name)} · 生命 {s.life}
                        {levelOne(s.name).some(
                          (x) => x.rules?.healSupport?.hit?.heal && !x.rules.healSupport.selfRange,
                        ) && <small> · 可治疗队友</small>}
                      </span>
                    </>
                  ) : (
                    o.label
                  )}
                </button>
              );
            })}
          </div>
          {candidate && (
            <div className="estate-check">
              {roster && (
                <p>
                  {heroName(roster.name)} · 闪避 {roster.dodge} ·{" "}
                  {highlight.map((s) => s.name + "（" + positions(s) + "）").join("、")}
                </p>
              )}
              <button onClick={() => choose(candidate)}>
                确认招募{roster ? heroName(roster.name) : "复活英雄"}
              </button>
            </div>
          )}
        </>
      ) : draft && h && draft.stage === "skills" ? (
        <>
          <p>
            选择初始技能（{chosen.length + picks.length}/{slots}） ·
            点击已选可撤回，确认前仅在本页保留
            <br />
            入队默认{stanceLabelZh(entry)}位 · 已选中{" "}
            {recruits?.filter(
              (s) =>
                (chosen.includes(s.id) || picks.includes(s.id)) &&
                readHeroSkillStanceMarks(s)?.[entry] === "lit",
            ).length ?? 0}{" "}
            招可用
            {picks.length > 0 && <strong role="status"> · 这 {picks.length} 招尚未写入存档</strong>}
          </p>
          <div className="estate-grid estate-skill-options">
            {recruits?.map((s) => {
              const active = picks.includes(s.id),
                locked = chosen.includes(s.id);
              const usable = readHeroSkillStanceMarks(s)?.[entry] === "lit";
              return (
                <button
                  key={s.id}
                  aria-label={"装备 " + s.name + " " + s.level}
                  aria-pressed={active || locked}
                  disabled={locked || (!active && picks.length + chosen.length >= slots)}
                  onClick={() =>
                    setPicks(active ? picks.filter((id) => id !== s.id) : [...picks, s.id])
                  }
                >
                  <SkillEmblem id={s.id} />
                  <b>
                    {active || locked ? "✓ " : ""}
                    {s.name} {s.level}
                  </b>
                  <small>
                    {positions(s)} {usable ? "· 可直接用" : "· 需换位"}
                  </small>
                  <small>{skillPreview(s)}</small>
                </button>
              );
            })}
          </div>
          <button
            className="estate-take"
            disabled={!picks.length || picks.length + chosen.length !== slots}
            onClick={() =>
              dispatch(
                { type: "resolveChoice", choiceId: question.id, optionId: picks[0]! },
                { recruit: picks, heroId: h.id },
              )
            }
          >
            确认初始技能
          </button>
        </>
      ) : (
        <>
          <p>{question.prompt} · 升级只花经验，剩余 XP 保留</p>
          <div className="estate-grid">
            {question.options.map((o) => (
              <button key={o.id} onClick={() => choose(o.id)}>
                {o.label}
              </button>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
