import { useState } from "react";
import {
  canSetEquippedSkills,
  heroSkillSlotCount,
  ownedHeroSkills,
  readHeroSkillStanceMarks,
  type GameState,
} from "@ddbg/engine";
import { partyName } from "../../shared/hero-name";
import { stanceLabelZh } from "../../tabletop/tabletop-stance-label";
import { SkillEmblem } from "../../card-art/skill-emblem";
import { skillPreview } from "../../battle/skill-requirements";
import type { DungeonDispatch } from "../view-props";

export function Loadout({
  game,
  id,
  send,
}: {
  game: GameState;
  id: string;
  send: DungeonDispatch;
}) {
  const h = game.dungeon!.heroes.find((row) => row.id === id)!;
  const [draft, change] = useState<readonly string[]>(h.skillIds ?? []);
  const skills = ownedHeroSkills(h, game.dungeon!.battleCatalog!);
  if (!h.level || !skills || h.dead) return null;
  const equipped = h.skillIds ?? [],
    slots = heroSkillSlotCount(h.level);
  const available = skills.filter((s) => !equipped.includes(s.id));
  const name = (id: string) => skills.find((s) => s.id === id)?.name;
  const missing = slots - equipped.length;
  const ready =
    draft.length === slots
      ? draft
      : [...draft, ...available.filter((s) => !draft.includes(s.id)).map((s) => s.id)].slice(
          0,
          slots,
        );
  const added = ready.filter((s) => !equipped.includes(s)),
    removed = equipped.filter((s) => !ready.includes(s));
  return (
    <details id={"compare-gear-" + id} tabIndex={-1} open={missing > 0} className="loadout">
      <summary>
        {partyName(game, id)} · 已装备 {equipped.length}/{slots}{" "}
        {missing > 0 ? " · 需补选 " + missing + " 招" : " · 点击换装"}
      </summary>
      {missing > 0 ? (
        <p>保留 {equipped.map(name).join("、")} · 从下列技能中选取</p>
      ) : (
        <p>先取消想换下的技能，再选新技能。确认前不改变装备。</p>
      )}
      <div className="loadout-skills">
        {(missing ? available : skills).map((s) => {
          const chosen = draft.includes(s.id),
            marks = readHeroSkillStanceMarks(s);
          const positions = (["aggressive", "defensive", "ranged", "support"] as const).filter(
            (p) => marks?.[p] === "lit",
          );
          return (
            <button
              type="button"
              key={s.id}
              aria-pressed={chosen}
              disabled={!chosen && draft.length >= slots}
              onClick={() => change(chosen ? draft.filter((k) => k !== s.id) : [...draft, s.id])}
            >
              <SkillEmblem id={s.id} />
              <b>
                {chosen ? "✓ " : ""}
                {s.name} {s.level}
              </b>
              <small>
                {positions.map(stanceLabelZh).join("、")}
                {h.stance && !positions.includes(h.stance) && " · 需换位"}
              </small>
              <small>{skillPreview(s)}</small>
            </button>
          );
        })}
      </div>
      <button type="button" onClick={() => change(equipped)}>
        重置
      </button>
      <button
        type="button"
        data-testid={"set-skills-" + id}
        disabled={!added.length || !canSetEquippedSkills(game, id, ready)}
        onClick={() => send({ type: "setEquippedSkills", actorId: id, skillIds: ready })}
      >
        {removed.length > 0 && "卸下 " + removed.map(name).join("、") + " · "}
        {draft.length < slots ? "按推荐补齐" : "确认装备"} {added.map(name).join("、")}
        {added.some(
          (id) =>
            h.stance &&
            readHeroSkillStanceMarks(skills.find((s) => s.id === id)!)?.[h.stance] !== "lit",
        ) && " · 需换位"}
      </button>
    </details>
  );
}
