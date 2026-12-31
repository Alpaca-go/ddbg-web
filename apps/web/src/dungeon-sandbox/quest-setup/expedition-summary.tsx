import { seatOwner, usePlayers } from "../../shared/table-players";
import type { ContentPackId, DungeonState, FormalHeroName, QuestParty } from "@ddbg/engine";
import { EMBARK_ROSTER_SLOT_STANCES } from "../../../../../packages/engine/src/shared/hamlet/embark-roster-slots";
import { heroTitles } from "../../shared/hero-name";
import { stanceLabels } from "./formal-party";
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
  const table = usePlayers((s) => s.table);
  return (
    <section className="expedition-summary" aria-label="本次战役设置">
      <h2>{modeNames[mode]}</h2>
      <p>{modeSummary(mode)}</p>
      <p>启用地点 · {contentPacks.map((id) => regionNames[id]).join("、")}</p>
      <ol aria-label="当前站位">
        {[...EMBARK_ROSTER_SLOT_STANCES].reverse().map((stance) => {
          const seat = party.findIndex((h) => h.stance === stance);
          return (
            <li key={stance}>
              <span>{stanceLabels[stance]}</span>
              {heroTitles[partyNames[seat]!]} <small>{seatOwner(table, seat)}</small>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
