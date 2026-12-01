import type { StatusKindValue } from "../../shared/schema";

type DefenceKind = StatusKindValue | "shuffle";
export const MAGGOT_MONSTER_ID = "monster_medium:p031";
export const BONE_DEFENDER_MONSTER_ID = "monster_medium:p010";

type CoreOrdinaryMonsterHeader = {
  readonly id: string;
  readonly life: number;
  readonly dodge: number;
  readonly resistances: readonly DefenceKind[];
  readonly immunities: readonly DefenceKind[];
};

/** 抗性与免疫按各自印刷栏的阅读顺序登记。 */
export const CORE_ORDINARY_MONSTER_HEADERS: readonly CoreOrdinaryMonsterHeader[] = [
  { id: "monster_medium:p001", life: 7, dodge: 0, resistances: [], immunities: ["bleed"] },
  { id: "monster_medium:p004", life: 7, dodge: 1, resistances: [], immunities: ["bleed"] },
  { id: "monster_medium:p007", life: 11, dodge: 1, resistances: [], immunities: ["bleed"] },
  {
    id: BONE_DEFENDER_MONSTER_ID,
    life: 10,
    dodge: 0,
    resistances: ["shuffle"],
    immunities: ["bleed"],
  },
  { id: "monster_medium:p013", life: 15, dodge: 1, resistances: [], immunities: ["bleed"] },
  { id: "monster_medium:p016", life: 30, dodge: 3, resistances: ["stun"], immunities: ["bleed"] },
  { id: "monster_medium:p018", life: 11, dodge: 0, resistances: ["stun"], immunities: [] },
  { id: "monster_medium:p021", life: 9, dodge: 1, resistances: ["debuff"], immunities: [] },
  { id: "monster_medium:p024", life: 8, dodge: 2, resistances: ["blight"], immunities: [] },
  { id: "monster_medium:p027", life: 8, dodge: 1, resistances: ["bleed"], immunities: [] },
  { id: MAGGOT_MONSTER_ID, life: 6, dodge: 0, resistances: ["debuff"], immunities: ["stun"] },
  { id: "monster_medium:p034", life: 5, dodge: 1, resistances: ["blight"], immunities: [] },
  { id: "monster_medium:p037", life: 5, dodge: 1, resistances: ["blight"], immunities: [] },
  { id: "monster_medium:p040", life: 6, dodge: 0, resistances: [], immunities: ["bleed"] },
  { id: "monster_medium:p043", life: 10, dodge: 2, resistances: ["debuff"], immunities: [] },
  { id: "monster_medium:p046", life: 9, dodge: 1, resistances: ["blight"], immunities: [] },
  { id: "monster_medium:p050", life: 7, dodge: 2, resistances: [], immunities: ["bleed"] },
  {
    id: "monster_medium:p053",
    life: 22,
    dodge: 2,
    resistances: ["blight", "shuffle"],
    immunities: [],
  },
  { id: "monster_medium:p056", life: 17, dodge: 3, resistances: ["blight"], immunities: [] },
  { id: "monster_medium:p059", life: 17, dodge: 3, resistances: ["bleed"], immunities: [] },
  { id: "monster_medium:p063", life: 22, dodge: 3, resistances: ["shuffle"], immunities: [] },
  { id: "monster_medium:p066", life: 18, dodge: 4, resistances: ["debuff"], immunities: [] },
  { id: "monster_medium:p069", life: 14, dodge: 0, resistances: [], immunities: [] },
  { id: "monster_medium:p072", life: 26, dodge: 3, resistances: ["bleed"], immunities: [] },
  { id: "monster_medium:p075", life: 28, dodge: 2, resistances: ["bleed"], immunities: [] },
  { id: "monster_medium:p078", life: 23, dodge: 3, resistances: ["shuffle"], immunities: [] },
  { id: "monster_medium:p080", life: 17, dodge: 3, resistances: ["blight"], immunities: [] },
  { id: "monster_medium:p083", life: 28, dodge: 3, resistances: ["stun", "bleed"], immunities: [] },
  {
    id: "monster_medium:p086",
    life: 17,
    dodge: 2,
    resistances: ["bleed", "shuffle"],
    immunities: [],
  },
  {
    id: "monster_large:p001",
    life: 33,
    dodge: 1,
    resistances: ["shuffle"],
    immunities: ["stun", "bleed"],
  },
  { id: "monster_large:p002", life: 24, dodge: 0, resistances: ["shuffle"], immunities: ["stun"] },
  {
    id: "monster_large:p003",
    life: 26,
    dodge: 1,
    resistances: ["shuffle", "debuff"],
    immunities: ["stun"],
  },
  {
    id: "monster_large:p004",
    life: 55,
    dodge: 2,
    resistances: ["stun"],
    immunities: ["shuffle", "debuff"],
  },
];

const byId = new Map(CORE_ORDINARY_MONSTER_HEADERS.map((entry) => [entry.id, entry]));
export const coreOrdinaryMonsterHeader = (id: string) => byId.get(id);

export function coreOrdinaryMonsterDefence(entry: CoreOrdinaryMonsterHeader) {
  return {
    resistances: entry.resistances.filter((kind) => kind !== "shuffle"),
    immunities: entry.immunities.filter((kind) => kind !== "shuffle"),
    shuffleResist: entry.resistances.includes("shuffle"),
    shuffleImmune: entry.immunities.includes("shuffle"),
  };
}
