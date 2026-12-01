import { SHUFFLING_HORROR } from "./shuffling-horror";
import { ANCESTOR_FIRST_FORM, ANCESTOR_REFLECTIONS, ANCESTOR_SECOND_FORM } from "./ancestor";
import { MAMMOTH_CYST, WHITE_CELL_STALK } from "./mammoth-cyst";
import { TEMPLARS, TEMPLAR_ACTIONS_PER_ROUND } from "./templars";
import { readBossAbilityFront } from "./boss-ability-source.build";
import type { RawFile } from "../../shared/extract/raw";
import { darkestBossAbilitiesSchema } from "./darkest-boss-abilities";

const darkestBossAbilityManifest = [
  [TEMPLARS.warlord.abilityPage, TEMPLARS.warlord.name, TEMPLAR_ACTIONS_PER_ROUND],
  [TEMPLARS.impaler.abilityPage, TEMPLARS.impaler.name, TEMPLAR_ACTIONS_PER_ROUND],
  [MAMMOTH_CYST.abilityPage, MAMMOTH_CYST.name, MAMMOTH_CYST.actionsPerRound],
  [WHITE_CELL_STALK.abilityPage, WHITE_CELL_STALK.name, WHITE_CELL_STALK.actionsPerRound],
  [SHUFFLING_HORROR.abilityPage, SHUFFLING_HORROR.name, SHUFFLING_HORROR.actionsPerRound],
  [
    ANCESTOR_FIRST_FORM.abilityPage,
    ANCESTOR_FIRST_FORM.abilityName,
    ANCESTOR_FIRST_FORM.actionsPerRound,
  ],
  [
    ANCESTOR_SECOND_FORM.abilityPage,
    ANCESTOR_SECOND_FORM.abilityName,
    ANCESTOR_SECOND_FORM.actionsPerRound,
  ],
  [36, "Gestating Heart", 1],
  [37, "Heart of Darkness", 2],
] as const;

/** 印刷稿仅提供文字；原始图标保持占位符，不推断效果。 */
export function buildDarkestBossAbilities(raw: RawFile) {
  if (raw.category !== "boss_ability") throw new Error("能力卡来源类别不符");
  return darkestBossAbilitiesSchema.parse({
    schema: "ddbg-darkest-boss-abilities-v1",
    cards: darkestBossAbilityManifest.map(([page, name, actionsPerRound]) => {
      const { id, front, textLines } = readBossAbilityFront(
        raw,
        page,
        name,
        actionsPerRound,
        "最暗能力卡身份或行动数漂移",
      );
      if (
        page === ANCESTOR_FIRST_FORM.abilityPage &&
        !textLines
          .join(" ")
          .includes(
            `Reflection dies, the Ancestor suffers ${ANCESTOR_REFLECTIONS.imperfectDeathWounds} {`,
          )
      )
        throw new Error("Imperfect Reflection 的死亡伤口与印刷转录不符");
      return {
        id,
        name,
        sourceFile: front.file,
        sourcePage: page,
        actionsPerRound,
        textLines,
        combatReady: true,
      };
    }),
  });
}
