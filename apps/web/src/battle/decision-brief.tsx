import { useState } from "react";
import { applyCommand, type GameState, type PendingChoice } from "@ddbg/engine";
import { campaignCommand } from "../dungeon-sandbox/campaign-command";
import { areaTerrain, terrainNotes } from "./terrain";

type Brief = { game: GameState; choice: PendingChoice; name: (id: string) => string };
export function MonsterDestinations({ game, choice, name }: Brief) {
  const b = game.battle!;
  return (
    <section className="move-readout" aria-label="怪物落点比较">
      <strong>由目标玩家选择等效落点</strong>
      {choice.options.map((o) => {
        const area = b.areas.find((a) => a.id === o.id);
        if (!area) return <p key={o.id}>{o.label}</p>;
        const terrain = areaTerrain(game, area);
        const occupants = b.entities
          .filter((e) => !e.dead && e.areaId === o.id && e.id !== b.monsterAction?.actorId)
          .map(
            (e) =>
              name(e.id) + (e.statusStacks?.some((s) => s.kind === "riposte") ? "（可反击）" : ""),
          )
          .join("、");
        const notes = [
          area.elevation === "high" ? "高地" : area.elevation === "low" ? "低地" : "平地",
          ...terrainNotes(terrain),
          terrain.benefit,
          "相邻 " + area.adjacent.join("、"),
        ].filter(Boolean);
        return (
          <p key={o.id}>
            <b>
              {o.label} · {occupants || "无人"}
            </b>{" "}
            · {notes.join(" · ")}
          </p>
        );
      })}
    </section>
  );
}

export function DisplacementChoice({
  game,
  choice,
  name,
  choose,
}: Brief & { choose: (id: string) => void }) {
  const [picked, select] = useState("");
  const b = game.battle!;
  const rows = choice.options.map((o) => {
    const [id, to] = o.id.split("->");
    return { key: o.id, id: id!, to };
  });
  const ids = [...new Set(rows.map((r) => r.id))];
  const active = picked || (ids.length === 1 ? ids[0] : undefined);
  return (
    <div className="displacement">
      <div className="button-row">
        {ids.map((id) => (
          <button type="button" key={id} aria-pressed={active === id} onClick={() => select(id)}>
            {name(id)}
          </button>
        ))}
      </div>
      {active && (
        <div className="button-row">
          {rows
            .filter((r) => r.id === active)
            .map((r) => {
              const area = b.areas.find((a) => a.id === r.to);
              const used = b.entities
                .filter((h) => !h.dead && h.id !== b.monsterAction?.actorId && h.areaId === r.to)
                .reduce((n, h) => n + (h.side === "hero" ? 1 : (h.stanceSlots ?? 1)), 0);
              return (
                <button
                  key={r.key}
                  aria-label={"挤出 " + name(active) + " → 区域 " + r.to}
                  onClick={() => choose(r.key)}
                >
                  → {r.to}
                  {area && (
                    <small>
                      {" "}
                      ·{" "}
                      {area.elevation === "high"
                        ? "高地"
                        : area.elevation === "low"
                          ? "低地"
                          : "平地"}{" "}
                      · 腾位后占 {used}/{area.capacity}{" "}
                      {terrainNotes(areaTerrain(game, area)).join(" · ")}
                    </small>
                  )}
                </button>
              );
            })}
        </div>
      )}
    </div>
  );
}

// 防御窗口已锁定攻击骰。只投影同次攻击的目标和伤害，不展示后续掷骰、抽牌或死亡结果。
export function DefenceForecast({ game, choice, name }: Brief) {
  const b = game.battle;
  if (!b || !choice.id.endsWith(":defence") || !choice.options.some((o) => o.id === "continue"))
    return null;
  const result = applyCommand(
    game,
    campaignCommand(game, { type: "resolveChoice", choiceId: choice.id, optionId: "continue" }),
  );
  const hit = result.events.find(
    (e) => e.type === "monsterSkillResolved" || e.type === "monsterSkillTargetsResolved",
  );
  if (!hit || (hit.type !== "monsterSkillResolved" && hit.type !== "monsterSkillTargetsResolved"))
    return null;
  const rows = "resolutions" in hit ? hit.resolutions : [hit.resolution];
  return (
    <p className="defence-forecast">
      <b>不使用饰品时</b>{" "}
      {rows.map((row) => {
        const h = b.entities.find((e) => e.id === row.targetId);
        if (!h || row.status === "refused") return null;
        const door = h.life !== undefined && h.wounds >= h.life && (row.damageDealt ?? 0) > 0;
        return (
          <span key={h.id}>
            {" "}
            · {name(h.id)} {row.outcome === "miss" ? "落空" : "伤害 " + (row.damageDealt ?? 0)}
            {door ? " · 须掷死门骰" : ""}
          </span>
        );
      })}{" "}
      · 压力引发的被动伤口另计
    </p>
  );
}
