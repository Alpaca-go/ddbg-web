import { fungalResearchQuest } from "./p001-fungal-research";
import { circleOfWitchesQuest } from "./p002-circle-of-witches";
import { disinfectionQuest } from "./p003-disinfection";
import { purgeTheWoodsQuest } from "./p004-purge-the-woods";
import { patrolTheWoodsQuest } from "./p005-patrol-the-woods";
import { spreadersOfMiasmaQuest } from "./p006-spreaders-of-miasma";
import { lostTreasuresQuest } from "./p007-lost-treasures";
import { searchingInTheDarkQuest } from "./p008-searching-in-the-dark";
import { houndsOfTheWoodsQuest } from "./p009-hounds-of-the-woods";
import { lostSuppliesQuest } from "./p010-lost-supplies";
import { noOtherWayQuest } from "./p011-no-other-way";
import { greatUncleanOnesQuest } from "./p012-great-unclean-ones";
import { finalSwipeQuest } from "./p013-final-swipe";
import { theInfectedQuest } from "./p014-the-infected";
import { whisperingWoodsQuest } from "./p015-whispering-woods";

// 保留任务目录的发布顺序。
export const wealdLevelOneQuestDefinitions = [
  fungalResearchQuest,
  circleOfWitchesQuest,
  disinfectionQuest,
  purgeTheWoodsQuest,
  patrolTheWoodsQuest,
] as const;

export const wealdHigherQuestDefinitions = [
  whisperingWoodsQuest,
  lostTreasuresQuest,
  finalSwipeQuest,
  theInfectedQuest,
  spreadersOfMiasmaQuest,
  houndsOfTheWoodsQuest,
  greatUncleanOnesQuest,
  searchingInTheDarkQuest,
  lostSuppliesQuest,
  noOtherWayQuest,
] as const;
