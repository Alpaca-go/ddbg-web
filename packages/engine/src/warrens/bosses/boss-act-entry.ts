import type { CampaignLevel } from "../../../../data/src/shared/quests/basic-quests";
import type { DungeonState } from "../../shared/dungeon/dungeon";
import type { BossScriptId } from "../../core/bosses/types";
import type { WarrensBossIdentity } from "../catalog";
import { fleshIContent } from "../../../../data/src/warrens/bosses/flesh/flesh-attacks";
import {
  fleshIIContent,
  fleshIIIContent,
} from "../../../../data/src/warrens/bosses/flesh/flesh-higher";
import { swinePrinceIContent } from "../../../../data/src/warrens/bosses/swine-prince/swine-prince-attacks";
import {
  swinePrinceIIContent,
  swinePrinceIIIContent,
} from "../../../../data/src/warrens/bosses/swine-prince/swine-prince-higher";
import { vvulfIContent } from "../../../../data/src/warrens/bosses/vvulf/vvulf";
import {
  vvulfIIContent,
  vvulfIIIContent,
} from "../../../../data/src/warrens/bosses/vvulf/vvulf-higher";
import { FLESH_I_SCRIPT_ID, FLESH_II_SCRIPT_ID, FLESH_III_SCRIPT_ID } from "./flesh/script-ids";
import {
  SWINE_PRINCE_I_SCRIPT_ID,
  SWINE_PRINCE_II_SCRIPT_ID,
  SWINE_PRINCE_III_SCRIPT_ID,
} from "./swine-prince/script-ids";
import { VVULF_I_SCRIPT_ID, VVULF_II_SCRIPT_ID, VVULF_III_SCRIPT_ID } from "./vvulf/script-ids";

/** 出征身份直接来自已核实内容，查询时不载入战斗脚本。血肉只用头部引用作代表。 */
function entry(
  identity: WarrensBossIdentity,
  script: BossScriptId,
  content: {
    readonly abilities: { readonly descriptionCardId: string; readonly combatCardId: string };
    readonly faces: readonly { readonly rawId: string; readonly role?: string }[];
  },
) {
  const representative =
    identity === "flesh" ? content.faces.find((f) => f.role === "head") : content.faces[0];
  if (!representative) throw new Error("缺少首领战斗卡 " + script);
  return {
    identity,
    script,
    description: content.abilities.descriptionCardId,
    card: representative.rawId,
    ability: content.abilities.combatCardId,
  };
}
const bossesByLevel = {
  1: [
    entry("swinePrince", SWINE_PRINCE_I_SCRIPT_ID, swinePrinceIContent),
    entry("flesh", FLESH_I_SCRIPT_ID, fleshIContent),
    entry("brigandVvulf", VVULF_I_SCRIPT_ID, vvulfIContent),
  ],
  2: [
    entry("swinePrince", SWINE_PRINCE_II_SCRIPT_ID, swinePrinceIIContent),
    entry("flesh", FLESH_II_SCRIPT_ID, fleshIIContent),
    entry("brigandVvulf", VVULF_II_SCRIPT_ID, vvulfIIContent),
  ],
  3: [
    entry("swinePrince", SWINE_PRINCE_III_SCRIPT_ID, swinePrinceIIIContent),
    entry("flesh", FLESH_III_SCRIPT_ID, fleshIIIContent),
    entry("brigandVvulf", VVULF_III_SCRIPT_ID, vvulfIIIContent),
  ],
} as const;

export function warrensCampaignBossesEnabled(
  d: Pick<DungeonState, "contentPacks" | "warrensLevelOneBosses">,
): boolean {
  return d.warrensLevelOneBosses === true && d.contentPacks?.includes("warrens") === true;
}

export function warrensBossActEntry(scriptId: string, level: CampaignLevel) {
  const boss = bossesByLevel[level].find((b) => b.script === scriptId);
  return boss && { ...boss };
}

export function validWarrensBossDefeats(defeated: readonly WarrensBossIdentity[]): boolean {
  return (
    new Set(defeated).size === defeated.length &&
    defeated.every((id) => bossesByLevel[1].some((b) => b.identity === id))
  );
}

export function warrensBossThreatDescriptionCards(
  defeated: readonly WarrensBossIdentity[],
  vvulfEnabled = false,
) {
  return bossesByLevel[1]
    .filter(
      ({ identity }) =>
        !defeated.includes(identity) && (identity !== "brigandVvulf" || vvulfEnabled),
    )
    .map(({ description }) => description);
}
