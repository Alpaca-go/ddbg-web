import { scoutAheadQuest } from "./p001-scout-ahead";
import { wipeEmOutQuest } from "./p002-wipe-em-out";
import { fundraiserQuest } from "./p003-fundraiser";
import { demBonesQuest } from "./p004-dem-bones";
import { risingThreatQuest } from "./p005-rising-threat";
import { disruptionQuest } from "./p006-disruption";
import { clearThePathQuest } from "./p007-clear-the-path";
import { reduceToRubbleQuest } from "./p008-reduce-to-rubble";
import { breakThemQuest } from "./p009-break-them";
import { purifyTheFountainsQuest } from "./p010-purify-the-fountains";
import { warmUpTheHallsQuest } from "./p011-warm-up-the-halls";
import { forwardCampsQuest } from "./p012-forward-camps";
import { theyAreBackQuest } from "./p013-they-are-back";
import { creepingDarknessQuest } from "./p014-creeping-darkness";
import { theThreatIsRealQuest } from "./p015-the-threat-is-real";
import { weAreTheFlameQuest } from "./p016-we-are-the-flame";
import { lightTheWayQuest } from "./p017-light-the-way";
import { bellyOfTheBeastQuest } from "./p018-belly-of-the-beast";
import { faceTheThreatQuest } from "./p019-face-the-threat";

export const coreFirstQuestDefinitions = [
  scoutAheadQuest,
  wipeEmOutQuest,
  fundraiserQuest,
  demBonesQuest,
  risingThreatQuest,
] as const;

export const coreLaterQuestDefinitions = [
  disruptionQuest,
  clearThePathQuest,
  reduceToRubbleQuest,
  breakThemQuest,
  purifyTheFountainsQuest,
  warmUpTheHallsQuest,
  forwardCampsQuest,
  theyAreBackQuest,
  creepingDarknessQuest,
  theThreatIsRealQuest,
  weAreTheFlameQuest,
  lightTheWayQuest,
  bellyOfTheBeastQuest,
  faceTheThreatQuest,
] as const;
