import type { Command, ProvisionEffect, ProvisionFace, QuestStart } from "@ddbg/engine";

/** 序号均从 1 开始。技能按当前行动者装备顺序，目标按此时的战场实体顺序。 */
export const skill = (slot: number, target: number) => ({ kind: "skill", slot, target }) as const;
export const group = (slot: number, ...targets: [number, ...number[]]) =>
  ({ kind: "group", slot, targets }) as const;
export const move = (...path: string[]) => ({ kind: "move", path }) as const;
export const use = (face: ProvisionFace, effect: ProvisionEffect, target: number) =>
  ({ kind: "supply", face, effect, target }) as const;
export type HeroAction =
  "forward" | "backward" | ReturnType<typeof skill | typeof group | typeof move | typeof use>;

type Deployment =
  | "room"
  | "deployCollectorI"
  | "deployFanaticII"
  | "deployProphetIII"
  | "deployTemplarsI"
  | "deployPounderI"
  | "deploySiren"
  | "deployDrownedCrew"
  | "deployFinalBattleForm";
export const fight = (entry: Deployment, ...rounds: HeroAction[][]) =>
  ({ kind: "fight", entry, rounds }) as const;

/** 村庄与铁匠按实际可选列表编号。换装按英雄资料中的基础技能顺序，换位按当时的队伍顺序。 */
export const hamlet = (option: number) => ({ kind: "hamlet", option }) as const;
export const smith = (option: number) => ({ kind: "smith", option }) as const;
export const equip = (hero: number, ...slots: number[]) =>
  ({ kind: "equip", hero, slots }) as const;
export const stances = (...order: [number, number, number, number]) =>
  ({ kind: "stances", order }) as const;
export const upgrade = (
  building: Extract<Command, { type: "upgradeHamletBuilding" }>["building"],
) => ({ kind: "upgrade", building }) as const;

export const simpleOrders = {
  supplies: "rollDungeonProvisions",
  curio: "resolveDungeonCurio",
  room: "resolveDungeonRoom",
  camp: "restDungeon",
  backtrack: "beginDungeonBacktrack",
  scout: "scoutDungeon",
  arrive: "finishReturnToHamlet",
  event: "drawHamletEvent",
  caretaker: "rollHamletCaretaker",
  offer: "offerNextQuest",
  replace: "prepareReplacementHero",
  join: "joinPreparedReplacements",
  darkest: "enterDarkestDungeon",
  prepare: "beginFinalPreparation",
  finalSupplies: "beginFinalBattleProvisions",
  forms: "prepareFinalBattleForms",
} as const;

export type Order =
  | keyof typeof simpleOrders
  | "return"
  | "explore"
  | "advance"
  | "guild"
  | ReturnType<
      | typeof fight
      | typeof hamlet
      | typeof smith
      | typeof equip
      | typeof stances
      | typeof upgrade
      | typeof use
    >;
export type Mission = {
  readonly quest: QuestStart["questId"];
  readonly answers?: Readonly<Record<string, readonly number[]>>;
  readonly steps: readonly Order[];
};
