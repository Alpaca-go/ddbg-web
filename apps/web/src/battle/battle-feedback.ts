import type { GameEvent, GameState, StatusStack } from "@ddbg/engine";
import { ICON_EFFECT_MAP } from "../shared/icon-catalog";
import { heroName, partyName } from "../shared/hero-name";
import { playerEvent } from "../dungeon-sandbox/player-event";

type Status = StatusStack["kind"];
type Tone =
  "hit" | "crit" | "heal" | "miss" | "stress" | "relief" | "state" | "death" | "block" | "riposte";
export type Impact = {
  id: string;
  text: string;
  tone: Tone;
  icon?: Status;
  area?: string;
  critical?: boolean;
};
export type BattleLine = {
  source: GameEvent;
  round: number;
  preview: boolean;
  summary: string;
  detail: string;
  ids: string[];
  positions: Map<string, string>;
  trace?:
    | {
        actor: string;
        theme: "attack" | "support" | "move";
        targets: string[];
        path?: readonly string[];
      }
    | undefined;
  impacts: Impact[];
};
const signed = (n: number) => (n > 0 ? "+" + n : String(n));
const statusName = (k: Status) => ICON_EFFECT_MAP[k]?.zh ?? k;

function describe(game: GameState, group: GameEvent[], preview: boolean): BattleLine | undefined {
  const source = group[0]!,
    step = source.battleStep!;
  const impacts: Impact[] = [];
  const detail: string[] = [];
  const ids = new Set<string>();
  const notes: string[] = [];
  const units = group.flatMap((e) => e.battleLog?.units ?? []);
  // 回看使用当时的区域，不能把历史箭头连到已经移动的棋子上。
  const positions = new Map<string, string>();
  for (const unit of units) if (unit.areaId) positions.set(unit.id, unit.areaId);
  let trace: BattleLine["trace"];
  const name = (id: string) => {
    const u = units.find((v) => v.id === id);
    if (u?.hero) return heroName(u.hero);
    const number =
      u?.number ??
      (game.battle?.entities.filter((x) => x.side === "monster").findIndex((x) => x.id === id) ??
        -1) + 1;
    return number ? number + "号" : partyName(game, id);
  };
  const health = new Set<string>();
  let actor = "",
    roll: number | null = null;
  for (const e of group) {
    if (e.type === "commandRefused" || e.type === "turnEnded") continue;
    if (
      e.type === "heroSkillResolved" ||
      e.type === "heroSkillTargetsResolved" ||
      e.type === "monsterSkillResolved" ||
      e.type === "monsterSkillTargetsResolved"
    ) {
      actor = name(e.actorId);
      ids.add(e.actorId);
      roll = e.roll;
      if (e.phase === "ownPending") {
        detail.push((roll === null ? "技能判定" : "d10 " + roll) + " · 等待自身位移，目标尚未结算");
        continue;
      }
      detail.push(playerEvent(game, e));
      const targets = "resolutions" in e ? e.resolutions : [e.resolution];
      const first = targets.find((t) => t.status !== "refused");
      if (first && first.status === "resolved") {
        const friendly =
          game.battle?.entities.find((u) => u.id === e.actorId)?.side ===
          game.battle?.entities.find((u) => u.id === first.targetId)?.side;
        trace = {
          actor: e.actorId,
          theme:
            first.effect === "heal" || (first.effect !== "damage" && friendly)
              ? "support"
              : "attack",
          targets: targets.filter((t) => t.status !== "refused").map((t) => t.targetId),
        };
      }
      for (const r of "resolutions" in e ? e.resolutions : [e.resolution]) {
        const id = r.targetId;
        ids.add(id);
        if (r.status === "refused") continue;
        const crit = r.outcome === "crit";
        const change = step.changes.find((c) => c.id === id);
        if (r.outcome === "miss") {
          impacts.push({ id, tone: "miss", text: r.effect === "damage" ? "闪避" : "未命中" });
        } else if (r.damageDealt !== null) {
          const shield = e.protectionSaved?.find((d) => d.id === id);
          const label = crit ? "暴击" : "命中";
          impacts.push({
            id,
            tone: crit ? "crit" : "hit",
            text: label + " " + (r.damageDealt ? "−" + r.damageDealt : "0"),
          });
          if (shield)
            impacts.push({
              id,
              tone: "block",
              icon: "protection",
              text: "防护抵消 " + shield.amount,
            });
          health.add(id);
        } else if (r.effect === "heal") {
          const hp = change?.health;
          const gain = hp ? Math.max(0, hp.to - hp.from) : 0;
          if (group.some((v) => v.type === "healingPrevented" && v.entityId === id)) {
            impacts.push({ id, tone: "block", text: "禁止治疗" });
          } else {
            impacts.push({
              id,
              tone: "heal",
              text: (crit ? "暴击" : "") + "治疗 +" + gain,
              critical: crit,
            });
          }
          health.add(id);
        } else if (r.outcome) {
          impacts.push({ id, tone: crit ? "crit" : "state", text: crit ? "暴击" : "命中" });
        }
        if (r.riposteDamage !== null) {
          impacts.push({
            id: e.actorId,
            tone: "riposte",
            text: "反击 −" + r.riposteDamage,
            icon: "riposte",
          });
          health.add(e.actorId);
        }
      }
    } else if (e.type === "statusTurnStarted") {
      if (e.stunned)
        impacts.push({ id: e.entityId, tone: "state", icon: "stun", text: "眩晕触发" });
      const dots = step.changes.find((c) => c.id === e.entityId)?.dots;
      if (dots?.length && e.woundAmounts.length)
        detail.push(
          name(e.entityId) +
            " · 回合开始 · " +
            dots.map((k, i) => statusName(k) + " " + e.woundAmounts[i]).join("、"),
        );
      else if (e.woundAmounts.length) detail.push(playerEvent(game, e));
    } else if (e.type === "heroHealthResolved") {
      const r = e.resolution;
      if (r.enteredDeathDoor || r.leftDeathDoor || r.face) {
        detail.push(playerEvent(game, e));
        if (!r.deathblow)
          impacts.push({
            id: e.entityId,
            tone: "state",
            text: r.enteredDeathDoor ? "进入死门" : r.leftDeathDoor ? "离开死门" : "幸存",
          });
      }
    } else if (e.type === "casualtyRemoved" || e.type === "monsterTargetEffectsResolved") {
      continue;
    } else {
      if ("actorId" in e && e.actorId) ids.add(e.actorId);
      if ("entityId" in e) ids.add(e.entityId);
      if (e.type === "monsterActionPrepared") ids.add(e.targetId);
      if (e.type === "monsterPositioned")
        notes.push(name(e.actorId) + " " + e.from + " → " + e.to + (e.skipped ? " · 未攻击" : ""));
      if (e.type === "heroMoved")
        notes.push(name(e.actorId) + " " + [e.from, ...e.path].join(" → "));
      if (e.type === "turnStarted" && e.actorId) notes.push(name(e.actorId) + " 回合开始");
      if (e.type === "roundStarted") notes.push("第 " + e.round + " 轮开始");
      if (e.type === "turnStarted" && e.actorId === undefined) continue;
      if (e.type === "monsterActionPrepared" && e.selectionRoll != null)
        detail.push("选招 d10 " + e.selectionRoll);
      detail.push(playerEvent(game, e));
    }
  }
  for (const { id, conditions } of step.defences) {
    for (const { kind, immune } of conditions)
      impacts.push({
        id,
        tone: "block",
        text: (immune ? "免疫" : "抵抗") + statusName(kind),
        icon: kind,
      });
  }
  for (const { id, health: hp, stress, statuses, dead, area, dots, location } of step.changes) {
    ids.add(id);
    if (area) {
      positions.set(id, area.from);
      const movement = group.find(
        (e) =>
          (e.type === "heroMoved" && e.actorId === id) ||
          (e.type === "shuffleResolved" && e.entityId === id),
      );
      const path =
        movement?.type === "heroMoved" || movement?.type === "shuffleResolved"
          ? [area.from, ...movement.path]
          : [area.from, area.to];
      trace ??= { actor: id, theme: "move", targets: [], path };
    } else if (dead) positions.set(id, location);
    if (area && !group.some((e) => e.type === "monsterPositioned" || e.type === "heroMoved"))
      detail.push(name(id) + " · " + area.from + " → " + area.to);
    if (hp && !health.has(id)) {
      const diff = hp.to - hp.from;
      const dot = [...new Set(dots)].map(statusName).join("、");
      impacts.push({
        id,
        tone: diff > 0 ? "heal" : "hit",
        text: (hp.shared ? "共享生命" : diff > 0 ? "治疗" : dot || "生命") + " " + signed(diff),
        ...(dots[0] && { icon: dots[0] }),
      });
    }
    if (hp && !detail.some((s) => s.includes("生命 " + hp.from + " → " + hp.to)))
      detail.push(
        name(id) + " · " + (hp.shared ? "共享生命" : "生命") + " " + hp.from + " → " + hp.to,
      );
    if (stress)
      impacts.push({ id, tone: stress > 0 ? "stress" : "relief", text: "压力 " + signed(stress) });
    for (const { kind, count, added, cleared } of statuses) {
      const state = statusName(kind);
      const text = cleared
        ? "解除" + state
        : count < 0
          ? state + " −" + -count + " 层"
          : state +
            " " +
            added
              .map((s) => (s.amount === undefined ? "" : s.amount + "×") + s.remaining + "回合")
              .join("、");
      impacts.push({ id, tone: "state", text, icon: kind });
    }
    if (dead)
      impacts.push({
        id,
        tone: "death",
        text:
          name(id) +
          (game.battle?.entities.find((u) => u.id === id)?.side === "hero" ? " 阵亡" : " 击败"),
        area: location,
      });
  }
  for (const p of impacts) {
    ids.add(p.id);
    if (p.tone === "death" && detail.some((s) => s.includes("击败") || s.includes("阵亡")))
      continue;
    if (["stress", "relief", "state", "block", "death"].includes(p.tone))
      detail.push(p.tone === "death" ? p.text : name(p.id) + " · " + p.text);
  }
  if (!detail.length && !impacts.length) return;
  const main = impacts.find((p) => p.tone === "death") ?? impacts[0];
  const strikes = impacts.filter(
    (p) => p.tone === "hit" || p.tone === "crit" || p.tone === "miss" || p.tone === "heal",
  );
  const summary =
    main?.tone === "death" && actor && actor !== name(main.id) && main.text.includes("击败")
      ? actor + " 击败 " + name(main.id)
      : strikes.length > 1
        ? strikes.map((p) => name(p.id) + " " + p.text).join(" · ")
        : main
          ? (actor && actor !== name(main.id) ? actor + " → " : "") +
            (main.tone === "death" ? "" : name(main.id) + " ") +
            main.text
          : (notes[0] ?? detail[0]!);
  if (roll !== null && !detail.some((s) => s.includes("d10 "))) detail.unshift("d10 " + roll);
  return {
    source,
    round: step.round,
    preview,
    ids: [...ids],
    trace,
    positions,
    summary,
    detail: [...new Set(detail)].join(" · "),
    impacts,
  };
}

// 使用日志中的命令边界。一个技能和随后的生命、状态、阵亡通知只占一行。
export function battleLines(game: GameState, events: readonly GameEvent[], preview = false) {
  const lines: BattleLine[] = [];
  if (!game.battle?.encounter) return lines;
  let group: GameEvent[] = [];
  const finish = () => {
    if (!group.length) return;
    const line = describe(game, group, preview);
    if (line) lines.push(line);
  };
  for (const e of events) {
    if (e.type === "commandRefused") continue;
    if (e.battleStep) {
      finish();
      group = [];
    }
    if (e.type === "roundStarted" && e.round === 1) lines.length = 0;
    if (group.length || e.battleStep) group.push(e);
  }
  finish();
  return lines;
}
