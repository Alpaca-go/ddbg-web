import type { ContentPackId, DungeonState, FormalHeroName, QuestParty } from "@ddbg/engine";
import { heroTitles } from "../../shared/hero-name";
import { stanceFit } from "./formal-party";
import { modeSummary, regionNames } from "./expedition-settings";

const modeNames = { radiant: "Radiant", standard: "标准模式", stygian: "Stygian" };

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
  return (
    <section className="expedition-summary" aria-label="本次战役设置">
      <h2>{modeNames[mode]}</h2>
      <p>{modeSummary(mode)}</p>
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
      {miss.length > 0 && (
        <p className="estate-risk">
          {miss.map((n) => heroTitles[n]).join("、")}需要换位才能施放起始技能。
        </p>
      )}
    </section>
  );
}
