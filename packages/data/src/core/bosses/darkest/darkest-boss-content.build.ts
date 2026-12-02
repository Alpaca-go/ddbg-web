import { HEART_OF_DARKNESS } from "../final/heart-of-darkness";
import { GESTATING_HEART } from "../final/gestating-heart";
import {
  SHUFFLING_HORROR,
  SHUFFLING_HORROR_SUMMON_IDS,
} from "../shuffling-horror/shuffling-horror";
import {
  ANCESTOR_FIRST_FORM,
  ANCESTOR_SECOND_FORM,
  ANCESTOR_STARTING_REFLECTIONS,
} from "../ancestor/ancestor";
import { MAMMOTH_CYST, WHITE_CELL_STALK } from "../mammoth-cyst/mammoth-cyst";
import { TEMPLARS, TEMPLAR_ACTIONS_PER_ROUND } from "../templars/templars";
import type { RawFile } from "../../../shared/extract/raw";
import { darkestBossContentSchema } from "./darkest-boss-content";
import type { AbsoluteNothingnessSupport } from "../ancestor/absolute-nothingness-support";
import type {
  NormalizedMonsterMediumFile,
  NormalizedMonsterLargeFile,
} from "../../../shared/schema";

/** 仅录入R39–41明确的先攻/行动数量与卡牌身份，不补未审Speed/选招/几何。 */
export function buildDarkestBossContent(
  quests: RawFile,
  abilities: RawFile,
  medium: NormalizedMonsterMediumFile,
  large: NormalizedMonsterLargeFile,
  absoluteNothingness: AbsoluteNothingnessSupport,
) {
  const actor = (
    cardId: string,
    abilityPage: number,
    name: string,
    stance: "aggressive" | "ranged",
    initiativeCards: number,
    actionsPerRound: number | "special",
  ) => {
    const card = [...medium.cards, ...large.cards].find((c) => c.id === cardId);
    const ability = abilities.cards.find(
      (c) => c.id === `boss_ability:p${String(abilityPage).padStart(3, "0")}`,
    );
    const text = ability?.faces.front.lines.map((l) => l.text ?? "").join("\n") ?? "";
    const actionLabel = `ACTIONS / Round: ${actionsPerRound === "special" ? "Special" : actionsPerRound}`;
    if (
      !card ||
      card.level !== 3 ||
      !ability ||
      ability.source_set !== "base" ||
      ability.faces.front.page !== abilityPage ||
      ability.faces.front.file !==
        "02_DD_CARDS_COREBOX/DD_EN_COREBOX_CARDS_70_120_Boss_Abilities_FRONT.pdf" ||
      !text.includes(name) ||
      !text.includes(actionLabel)
    )
      throw new Error(`最暗Boss身份/能力卡/行动数与印刷转录不符：${cardId}`);
    const normalizedNames: Record<string, string> = {
      "Ancestor 1st Form": "Ancestor 1",
      "Ancestor 2nd Form": "Ancestor 2",
    };
    if (card.name !== (normalizedNames[name] ?? name)) throw new Error("最暗Boss战斗卡名称漂移");
    return { cardId, abilityCardId: ability.id, stance, initiativeCards, actionsPerRound };
  };
  const mammothActor = ({
    id,
    abilityPage,
    name,
    actionsPerRound,
  }: typeof MAMMOTH_CYST | typeof WHITE_CELL_STALK) =>
    actor(id, abilityPage, name, "aggressive", actionsPerRound, actionsPerRound);
  const encounters = [
    {
      questId: "quest:p016",
      roomCardId: "room:darkest:10",
      actors: [
        actor(
          SHUFFLING_HORROR.id,
          SHUFFLING_HORROR.abilityPage,
          SHUFFLING_HORROR.name,
          "aggressive",
          SHUFFLING_HORROR.actionsPerRound,
          SHUFFLING_HORROR.actionsPerRound,
        ),
      ],
      supportCardIds: [...SHUFFLING_HORROR_SUMMON_IDS],
      supportAbilityCardIds: [],
      skipFinalForm: "ancestor2",
      combatReady: true,
    },
    {
      questId: "quest:p017",
      roomCardId: "room:darkest:09",
      actors: [TEMPLARS.impaler, TEMPLARS.warlord].map(({ id, abilityPage, name, stance }) =>
        actor(id, abilityPage, name, stance, TEMPLAR_ACTIONS_PER_ROUND, TEMPLAR_ACTIONS_PER_ROUND),
      ),
      supportCardIds: [],
      supportAbilityCardIds: [],
      skipFinalForm: "ancestor1",
      combatReady: true,
    },
    {
      questId: "quest:p018",
      roomCardId: "room:darkest:11",
      actors: [mammothActor(MAMMOTH_CYST)],
      supportCardIds: [WHITE_CELL_STALK.id],
      supportAbilityCardIds: [mammothActor(WHITE_CELL_STALK).abilityCardId],
      skipFinalForm: "gestatingHeart",
      combatReady: true,
    },
  ];
  for (const e of encounters) {
    const q = quests.cards.find((c) => c.id === e.questId);
    const text = q?.faces.front.lines.map((l) => l.text ?? "").join("\n") ?? "";
    const expected =
      e.questId === "quest:p016"
        ? "2nd Form"
        : e.questId === "quest:p017"
          ? "1st Form"
          : "Gestating Heart";
    if (
      !q ||
      q.source_set !== "base" ||
      q.faces.front.file !== "02_DD_CARDS_COREBOX/DD_EN_COREBOX_CARDS_70_120_quests_FRONT.pdf" ||
      !text.includes(expected) ||
      e.actors.some(
        (a) =>
          !text.includes([...medium.cards, ...large.cards].find((c) => c.id === a.cardId)!.name),
      )
    )
      throw new Error("最暗任务SPECIAL与Boss/取消形态不符");
  }
  return darkestBossContentSchema.parse({
    schema: "ddbg-darkest-boss-content-v1",
    source: {
      abilities: "02_DD_CARDS_COREBOX/DD_EN_COREBOX_CARDS_70_120_Boss_Abilities_FRONT.pdf",
      quests: "02_DD_CARDS_COREBOX/DD_EN_COREBOX_CARDS_70_120_quests_FRONT.pdf",
    },
    encounters,
    finalBattle: {
      roomCardId: "room:darkest:12",
      preparationDays: 4,
      drawHamletEvent: false,
      exploration: false,
      rollProvisions: true,
      forms: [
        {
          id: "ancestor1",
          actor: actor(
            ANCESTOR_FIRST_FORM.cardId,
            ANCESTOR_FIRST_FORM.abilityPage,
            ANCESTOR_FIRST_FORM.abilityName,
            "aggressive",
            ANCESTOR_FIRST_FORM.initiativeCards,
            ANCESTOR_FIRST_FORM.actionsPerRound,
          ),
          supportCardIds: [...ANCESTOR_STARTING_REFLECTIONS],
          combatReady: true,
        },
        {
          id: "ancestor2",
          actor: actor(
            ANCESTOR_SECOND_FORM.cardId,
            ANCESTOR_SECOND_FORM.abilityPage,
            ANCESTOR_SECOND_FORM.abilityName,
            "aggressive",
            ANCESTOR_SECOND_FORM.initiativeCards,
            ANCESTOR_SECOND_FORM.actionsPerRound,
          ),
          supportCardIds: absoluteNothingness.supportCardIds,
          combatReady: true,
        },
        {
          id: "gestatingHeart",
          actor: actor(
            GESTATING_HEART.cardId,
            GESTATING_HEART.abilityPage,
            GESTATING_HEART.name,
            "aggressive",
            GESTATING_HEART.initiativeCards,
            GESTATING_HEART.actionsPerRound,
          ),
          supportCardIds: [],
          combatReady: true,
        },
        {
          id: "heartOfDarkness",
          actor: actor(
            HEART_OF_DARKNESS.cardId,
            HEART_OF_DARKNESS.abilityPage,
            HEART_OF_DARKNESS.name,
            "aggressive",
            HEART_OF_DARKNESS.initiativeCards,
            HEART_OF_DARKNESS.actionsPerRound,
          ),
          supportCardIds: [],
          combatReady: true,
        },
      ],
    },
  });
}
