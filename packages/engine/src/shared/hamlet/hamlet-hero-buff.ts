import type { DungeonState } from "../dungeon/dungeon";

export function readHeroBuffDefence(
  targetStat: NonNullable<DungeonState["battleCatalog"]>["heroStats"][number] | undefined,
): { readonly resistant: boolean; readonly immune: boolean } | null {
  if (!targetStat?.attributesVerified) return null;
  const buff = targetStat.rules?.buffDefence;
  if (
    buff &&
    (buff.source === "print_front" || buff.source === "print_back") &&
    typeof buff.resistant === "boolean" &&
    typeof buff.immune === "boolean"
  ) {
    return { resistant: buff.resistant, immune: buff.immune };
  }
  const directHigher = (
    targetStat as {
      readonly higherConditionDefence?: {
        readonly resistances?: readonly string[];
        readonly immunities?: readonly string[];
      };
    }
  ).higherConditionDefence;
  const rulesHigher = (
    targetStat.rules as
      | {
          readonly higherConditionDefence?: {
            readonly resistances?: readonly string[];
            readonly immunities?: readonly string[];
          };
        }
      | undefined
  )?.higherConditionDefence;
  const def = directHigher ?? rulesHigher;
  if (def && Array.isArray(def.resistances) && Array.isArray(def.immunities)) {
    return {
      resistant: def.resistances.includes("buff"),
      immune: def.immunities.includes("buff"),
    };
  }
  return null;
}
