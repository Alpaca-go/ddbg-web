export {
  applyFleshIOneBodyBattleStart,
  moveOtherFleshPartsAtTurnEnd,
  settleFleshIOneBodyCasualties,
  usesFleshIRoomSetup,
} from "./flesh/flesh-i-combat-runtime";
export {
  applySwinePrinceIWilburBattleStart,
  chainSwinePrinceAfterWilburRiposte,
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
