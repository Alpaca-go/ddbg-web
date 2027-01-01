import type { ContentPackId, DungeonState, FormalHeroName, QuestParty } from "@ddbg/engine";
import { heroTitles } from "../../shared/hero-name";
import { formalHeroLevel1Skills, stanceFit, stanceLabels } from "./formal-party";
import { expeditionModes, regionNames } from "./expedition-settings";

const modeNames = { radiant: "Radiant", standard: "标准模式", stygian: "Stygian" };

export function ModeStats({ mode }: { mode: DungeonState["mode"] }) {
  const { gold, rolled, chosen, exploration } = expeditionModes[mode];
  return (
    <dl className="mode-stats" aria-label="开局资源">
      <div>
        <dt>起始 </dt>
        <dd>{gold} 金</dd>
      </div>
      <div>
        <dt>每人补给骰</dt>
        <dd>{rolled} 颗</dd>
      </div>
      {chosen > 0 && (
        <div>
          <dt>每人自选</dt>
          <dd>{chosen} 颗</dd>
        </div>
      )}
      <div>
        <dt>探索骰</dt>
        <dd>{exploration} 颗</dd>
      </div>
    </dl>
  );
}

export function ExpeditionSummary({
  mode,
  contentPacks,
  party,
  partyNames,
}: {
  mode: DungeonState["mode"];
  contentPacks: readonly ContentPackId[];
  party: QuestParty;
  partyNames: readonly FormalHeroName[];
}) {
  const fits = party.map((hero, i) => stanceFit(partyNames[i]!, hero.skillIds, hero.stance));
  const ready = fits.flatMap((f) => f.picked);
  const miss = partyNames.filter((_, i) => fits[i]!.count === 0);
  const outOfPosition = party.flatMap((hero, i) =>
    formalHeroLevel1Skills(partyNames[i]!)
      .filter((s) => hero.skillIds.includes(s.id) && !s.stances.includes(hero.stance))
      .map((skill) => ({ skill, hero: partyNames[i]! })),
  );
  return (
    <section className="expedition-summary" aria-label="本次战役设置">
      <h2>{modeNames[mode]}</h2>
      <ModeStats mode={mode} />
      <p>启用地点 · {contentPacks.map((id) => regionNames[id]).join("、")}</p>
      <dl className="start-readiness">
        <div>
          <dt>当前姿态可用</dt>
          <dd>
            {ready.length} / {party.flatMap((h) => h.skillIds).length} 招
          </dd>
        </div>
        <div>
          <dt>其中治疗技能</dt>
          <dd>{ready.filter((s) => s.heal).length} 招</dd>
        </div>
      </dl>
      {outOfPosition.length > 0 && (
        <div className="expedition-mismatch">
          <strong>换位后可用</strong>
          {outOfPosition.map(({ hero, skill }) => (
            <span key={skill.id}>
              {heroTitles[hero]} · {skill.name}
              <small>{skill.stances.map((s) => stanceLabels[s]).join("、")}</small>
            </span>
          ))}
        </div>
      )}
      {miss.length > 0 && (
        <p className="estate-risk">
          {miss.map((n) => heroTitles[n]).join("、")}需要换位才能施放起始技能。
        </p>
      )}
    </section>
  );
}
