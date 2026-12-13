import type { CampaignLevel } from "../../../../data/src/shared/quests/basic-quests";
import type { DungeonState } from "../../shared/dungeon/dungeon";
import { fleshIIBossScript, fleshIIIBossScript } from "./flesh/flesh-higher";
import { fleshIBossScript } from "./flesh/flesh-i";
import { swinePrinceIBossScript } from "./swine-prince/swine-prince-i";
import type { WarrensBossIdentity } from "../catalog";
import { vvulfIBossScript } from "./vvulf/vvulf-i";
import { vvulfIIBossScript, vvulfIIIBossScript } from "./vvulf/vvulf-higher";
import {
  swinePrinceIIBossScript,
  swinePrinceIIIBossScript,
} from "./swine-prince/swine-prince-higher";

const levelOneBosses = [
  { identity: "swinePrince", script: swinePrinceIBossScript },
  { identity: "flesh", script: fleshIBossScript },
  { identity: "brigandVvulf", script: vvulfIBossScript },
] as const;

const levelTwoBosses = [
  { identity: "swinePrince", script: swinePrinceIIBossScript },
  { identity: "flesh", script: fleshIIBossScript },
  { identity: "brigandVvulf", script: vvulfIIBossScript },
] as const;

const bossesByLevel = {
  1: levelOneBosses,
  2: levelTwoBosses,
  3: [
    { identity: "swinePrince", script: swinePrinceIIIBossScript },
    { identity: "flesh", script: fleshIIIBossScript },
    { identity: "brigandVvulf", script: vvulfIIIBossScript },
  ],
} as const;

export function warrensCampaignBossesEnabled(
  d: Pick<DungeonState, "contentPacks" | "warrensLevelOneBosses">,
): boolean {
  return d.warrensLevelOneBosses === true && d.contentPacks?.includes("warrens") === true;
}

export function warrensBossActEntry(scriptId: string, level: CampaignLevel) {
  const boss = bossesByLevel[level].find(({ script }) => script.id === scriptId);
  const entry = boss?.script.combatEntry;
  if (!boss || !entry) return undefined;
  return {
    identity: boss.identity,
    script: boss.script.id,
    description: entry.descriptionAbilityCardId,
    card: entry.combatMonsterCardId,
    ability: entry.combatAbilityCardId,
  };
}

export function validWarrensBossDefeats(defeated: readonly WarrensBossIdentity[]): boolean {
  return (
    new Set(defeated).size === defeated.length &&
    defeated.every((id) => levelOneBosses.some(({ identity }) => identity === id))
  );
}

export function warrensBossThreatDescriptionCards(
  defeated: readonly WarrensBossIdentity[],
  vvulfEnabled = false,
) {
  return levelOneBosses
    .filter(
      ({ identity }) =>
        !defeated.includes(identity) && (identity !== "brigandVvulf" || vvulfEnabled),
    )
    .map(({ script }) => script.combatEntry!.descriptionAbilityCardId);
}
