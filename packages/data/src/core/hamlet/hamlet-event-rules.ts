import type { HamletEventCard } from "./hamlet-event";

type ApprovedHamletEvent = Pick<
  HamletEventCard,
  "name" | "days" | "runtime" | "permanentlyRemoved"
> & {
  readonly effectText: string;
};

export const SUPPLY_RUN = { id: "hamlet_event:p001", bonusDice: 2 } as const;
export const LOST_SHIPMENT = { id: "hamlet_event:p003", cancelledDice: 2 } as const;
export const UNSETTLING_DARKNESS = { id: "hamlet_event:p004", startingLight: 4 } as const;
export const TOWN_FAIR = { id: "hamlet_event:p007", stressDelta: -3, healingPerLevel: 2 } as const;
export const GYPSY_TRAIL = { id: "hamlet_event:p009", saleBonus: 5 } as const;
export const MILITIA_TRAINING = {
  id: "hamlet_event:p016",
  eligibleLevel: 1,
  trainedDays: 0,
  declinedDays: 3,
} as const;

export const approvedHamletEvents: Readonly<Record<string, ApprovedHamletEvent>> = {
  [SUPPLY_RUN.id]: {
    name: "Supply Run",
    days: 2,
    runtime: "supplyRun",
    permanentlyRemoved: false,
    effectText: `Party gains +${SUPPLY_RUN.bonusDice} {provision_dice} before the next Quest.`,
  },
  "hamlet_event:p002": {
    name: "Busy Week",
    days: 2,
    runtime: "noCaretaker",
    permanentlyRemoved: false,
    effectText: "Do not place the Caretaker anywhere this week.",
  },
  [LOST_SHIPMENT.id]: {
    name: "Lost Shipment",
    days: 4,
    runtime: "lostShipment",
    permanentlyRemoved: false,
    effectText: `Party rolls -${LOST_SHIPMENT.cancelledDice} {provision_dice} before the next Quest.`,
  },
  [UNSETTLING_DARKNESS.id]: {
    name: "Unsettling Darkness",
    days: 3,
    runtime: "unsettlingDarkness",
    permanentlyRemoved: false,
    effectText: `Start at {light} ${UNSETTLING_DARKNESS.startingLight} next run.`,
  },
  "hamlet_event:p005": {
    name: "Uneventful Week",
    days: 3,
    runtime: "none",
    permanentlyRemoved: false,
    effectText: "",
  },
  "hamlet_event:p006": {
    name: "Labor Force",
    days: 3,
    runtime: "laborForce",
    permanentlyRemoved: true,
    effectText:
      "You may upgrade a building for free. If you do, you cannot visit it this week. Discard this event from the deck permanently.",
  },
  [TOWN_FAIR.id]: {
    name: "Town Fair",
    days: 1,
    runtime: "townFair",
    permanentlyRemoved: false,
    effectText: `{target_hero} {target_hero} {target_hero} {target_hero} : {stress} ${TOWN_FAIR.stressDelta} and {heal} {heal} ${TOWN_FAIR.healingPerLevel} /Hero Level.`,
  },
  "hamlet_event:p008": {
    name: "Traveling Merchants",
    days: 2,
    runtime: "travelingMerchants",
    permanentlyRemoved: false,
    effectText:
      "After rolling for Provisions, each Hero can choose one of their Provisions dice to be whichever side they want before the next Quest.",
  },
  [GYPSY_TRAIL.id]: {
    name: "Gypsy Trail",
    days: 2,
    runtime: "gypsyTrail",
    permanentlyRemoved: false,
    effectText: `Heroes gain +${GYPSY_TRAIL.saleBonus} {gold} when selling Trinkets.`,
  },
  "hamlet_event:p010": {
    name: "The Feast",
    days: 1,
    runtime: "feast",
    permanentlyRemoved: false,
    effectText: "Each Hero can choose to fully restore either {stress} or {wound} .",
  },
  "hamlet_event:p011": {
    name: "Medical Breakthrough",
    days: 3,
    runtime: "removeDisease",
    permanentlyRemoved: false,
    effectText: "Party removes a disease from a Hero.",
  },
  "hamlet_event:p012": {
    name: "Caregivers Convention",
    days: 2,
    runtime: "removeQuirks",
    permanentlyRemoved: false,
    effectText: "Each Hero can remove a Quirk for free.",
  },
  "hamlet_event:p013": {
    name: "General Repairs",
    days: 4,
    runtime: "extraBlock",
    permanentlyRemoved: false,
    effectText: "In addition to the Caretaker, roll for another location to be blocked each day.",
  },
  "hamlet_event:p014": {
    name: "In Good Spirits",
    days: 3,
    runtime: "inGoodSpirits",
    permanentlyRemoved: false,
    effectText:
      "Each Hero rolls a {d10} , the Hero or Heroes that roll the highest gain a Virtue and place(s) their (or their) stress marker on the red side.",
  },
  "hamlet_event:p015": {
    name: "Guild Training",
    days: 2,
    runtime: "guildTraining",
    permanentlyRemoved: true,
    effectText:
      "Each Hero can immediately upgrade a Skill for free. Discard this event from the deck permanently.",
  },
  [MILITIA_TRAINING.id]: {
    name: "Militia Training",
    days: null,
    runtime: "militiaTraining",
    permanentlyRemoved: false,
    effectText: `All Heroes can Level Up one Lvl ${MILITIA_TRAINING.eligibleLevel} Skill. If they do, ${MILITIA_TRAINING.trainedDays} days. Else ${MILITIA_TRAINING.declinedDays} days.`,
  },
};
