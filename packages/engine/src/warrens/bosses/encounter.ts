export {
  biggerTroublesActive,
  drawBiggerTroublesMonster,
  refillBiggerTroublesSlots,
} from "./flesh/bigger-troubles";
export {
  applyFleshIOneBodyBattleStart,
  moveOtherFleshPartsAtTurnEnd,
  settleFleshHeroTargetWounds,
  settleFleshIOneBodyCasualties,
  usesFleshIRoomSetup,
  withFleshOneBodyPoolState,
} from "./flesh/flesh-i-combat-runtime";
export {
  applySwinePrinceIWilburBattleStart,
  chainSwinePrinceAfterWilburRiposte,
  chainSwinePrinceIEnragedDestructionAfterHeroSkill,
  expandSwinePrinceInitiativeDeck,
  recordSwinePrinceTurn,
  swinePrinceActionQuotaReached,
  usesSwinePrinceRoomSetup,
} from "./swine-prince/swine-prince-i-combat-runtime";
export { continueVvulfGetThem } from "./vvulf/vvulf-i-summon";
export { applyVvulfBrigandThreat } from "./vvulf/vvulf-i-threat";
export {
  clearVvulfCompanions,
  expandVvulfInitiative,
  recordVvulfTurn,
  vvulfActionQuotaReached,
} from "./vvulf/vvulf-i-turn";
