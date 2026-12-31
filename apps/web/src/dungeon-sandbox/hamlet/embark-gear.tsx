import {
  canSetEquippedSkills,
  heroSkillSlotCount,
  ownedHeroSkills,
  readHeroSkillStanceMarks,
  type Command,
  type GameState,
} from "@ddbg/engine";
import { partyName } from "../../shared/hero-name";

/** 提前指出正式出征必定被拒绝的换装状态。修复用原有换装命令，保留付费强化的归还卡。 */
export function embarkGearIssues(game: GameState) {
  const d = game.dungeon,
    catalog = d?.battleCatalog;
  if (!d || !catalog || d.phase !== "inHamlet" || d.finalBattleProvisions || game.battle) return [];
  return d.heroes.flatMap((hero) => {
    if (!hero.level || !hero.skillIds || hero.dead) return [];
    const ids = hero.skillIds,
      slots = heroSkillSlotCount(hero.level);
    const plans = (hero.nextQuestSkillUpgrades ?? []).map((u) => u.originalSkillId);
    const missing = plans.filter((id) => !ids.includes(id));
    if (ids.length >= slots && !missing.length) return [];
    const owned = ownedHeroSkills(hero, catalog) ?? [];
    const name = (id: string) => owned.find((s) => s.id === id)?.name ?? "技能";
    const required = [...ids, ...missing];
    const empty = slots - ids.length;
    const repair =
      required.length <= slots
        ? [
            {
              label:
                "补齐技能 · " +
                [...missing, ...owned.map((s) => s.id).filter((id) => !required.includes(id))]
                  .slice(0, empty)
                  .map(name)
                  .map((label) => {
                    const skill = owned.find((s) => s.name === label);
                    return skill &&
                      hero.stance &&
                      readHeroSkillStanceMarks(skill)?.[hero.stance] !== "lit"
                      ? label + "（需换位）"
                      : label;
                  })
                  .join("、"),
              skillIds: [
                ...required,
                ...owned.map((s) => s.id).filter((id) => !required.includes(id)),
              ].slice(0, slots),
            },
          ]
        : ids
            .filter((id) => !plans.includes(id))
            .map((old) => ({
              label: "换下 " + name(old) + "，装回 " + name(missing[0]!),
              skillIds: ids.map((id) => (id === old ? missing[0]! : id)),
            }));
    return [
      {
        id: hero.id,
        hero: partyName(game, hero.id),
        missing: missing.map(name),
        empty,
        fixes: repair.filter((f) => canSetEquippedSkills(game, hero.id, f.skillIds)),
      },
    ];
  });
}

export function EmbarkGearWarning({
  issues,
  send,
}: {
  issues: ReturnType<typeof embarkGearIssues>;
  send: (c: Command) => void;
}) {
  if (!issues.length) return null;
  return (
    <div className="gear-warning" role="alert">
      <h4>出征前先整理技能</h4>
      {issues.map((issue) => (
        <section key={issue.id}>
          <p>
            {issue.hero}
            {issue.empty > 0 && " · " + issue.empty + " 个空槽"}
            {issue.missing.length > 0 && " · 铁匠强化需要装回 " + issue.missing.join("、")}
          </p>
          <div className="button-row">
            {issue.empty > 0 && (
              <button
                type="button"
                onClick={() => {
                  const field = document.getElementById("compare-gear-" + issue.id);
                  if (field instanceof HTMLDetailsElement) {
                    if (field.parentElement instanceof HTMLDetailsElement)
                      field.parentElement.open = true;
                    field.open = true;
                    field.focus();
                    field.scrollIntoView({ block: "start" });
                  }
                }}
              >
                比较可选技能
              </button>
            )}
            {issue.fixes.map((f) => (
              <button
                type="button"
                key={f.label}
                onClick={() =>
                  send({ type: "setEquippedSkills", actorId: issue.id, skillIds: f.skillIds })
                }
              >
                {f.label}
              </button>
            ))}
          </div>
        </section>
      ))}
      <p>也可在英雄详情中手动选择。须在抽取任务或准备最终战补给前装满技能槽。</p>
    </div>
  );
}
