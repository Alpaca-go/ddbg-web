import { FANATIC_COMBAT } from "../../../../../data/src/core/bosses/fanatic/fanatic";
import { PYRE_CARD_IDS } from "../../../../../data/src/core/bosses/fanatic/pyre";
import { COLLECTOR_COMBAT } from "../../../../../data/src/core/bosses/collector/collector";

/** 当前版独立卡面引用；不按名称或等级回退到其它卡。 */
export const RUINS_COMBAT_LEVELS = {
  necromancer: [
    {
      script: "boss:ruins:necromancer:1",
      card: "monster_medium:p089",
      ability: "boss_ability:p004",
      description: "boss_ability:p001",
      summon: "monster_medium:p040",
    },
    {
      script: "boss:ruins:necromancer:2",
      card: "monster_medium:p090",
      ability: "boss_ability:p005",
      description: "boss_ability:p002",
      summon: "monster_medium:p001",
    },
    {
      script: "boss:ruins:necromancer:3",
      card: "monster_medium:p091",
      ability: "boss_ability:p006",
      description: "boss_ability:p003",
      summon: "monster_medium:p013",
    },
  ],
  prophet: [
    {
      script: "boss:ruins:prophet:1",
      card: "monster_large:p005",
      ability: "boss_ability:p010",
      description: "boss_ability:p007",
    },
    {
      script: "boss:ruins:prophet:2",
      card: "monster_large:p006",
      ability: "boss_ability:p011",
      description: "boss_ability:p008",
    },
    {
      script: "boss:ruins:prophet:3",
      card: "monster_large:p007",
      ability: "boss_ability:p012",
      description: "boss_ability:p009",
    },
  ],
  collector: [
    {
      script: "boss:ruins:collector:1",
      card: COLLECTOR_COMBAT[0].boss.id,
      ability: "boss_ability:p016",
      description: "boss_ability:p013",
      collected: {
        manAtArms: COLLECTOR_COMBAT[0].manAtArms.id,
        highwayman: COLLECTOR_COMBAT[0].highwayman.id,
        vestal: COLLECTOR_COMBAT[0].vestal.id,
      },
    },
    {
      script: "boss:ruins:collector:2",
      card: COLLECTOR_COMBAT[1].boss.id,
      ability: "boss_ability:p017",
      description: "boss_ability:p014",
      collected: {
        manAtArms: COLLECTOR_COMBAT[1].manAtArms.id,
        highwayman: COLLECTOR_COMBAT[1].highwayman.id,
        vestal: COLLECTOR_COMBAT[1].vestal.id,
      },
    },
    {
      script: "boss:ruins:collector:3",
      card: COLLECTOR_COMBAT[2].boss.id,
      ability: "boss_ability:p018",
      description: "boss_ability:p015",
      collected: {
        manAtArms: COLLECTOR_COMBAT[2].manAtArms.id,
        highwayman: COLLECTOR_COMBAT[2].highwayman.id,
        vestal: COLLECTOR_COMBAT[2].vestal.id,
      },
    },
  ],
  fanatic: [
    {
      script: "boss:ruins:fanatic:1",
      card: FANATIC_COMBAT[0].id,
      ability: "boss_ability:p022",
      description: "boss_ability:p019",
      pyre: PYRE_CARD_IDS[0],
    },
    {
      script: "boss:ruins:fanatic:2",
      card: FANATIC_COMBAT[1].id,
      ability: "boss_ability:p023",
      description: "boss_ability:p020",
      pyre: PYRE_CARD_IDS[1],
    },
    {
      script: "boss:ruins:fanatic:3",
      card: FANATIC_COMBAT[2].id,
      ability: "boss_ability:p024",
      description: "boss_ability:p021",
      pyre: PYRE_CARD_IDS[2],
    },
  ],
} as const;
export type RuinsCombatIdentity = keyof typeof RUINS_COMBAT_LEVELS;
export function ruinsCombatForScript<I extends RuinsCombatIdentity>(
  identity: I,
  id: string | undefined,
) {
  return RUINS_COMBAT_LEVELS[identity].find((entry) => entry.script === id) as
    (typeof RUINS_COMBAT_LEVELS)[I][number] | undefined;
}
export function isRuinsCombatCard(identity: RuinsCombatIdentity, id: string | undefined): boolean {
  return RUINS_COMBAT_LEVELS[identity].some((entry) => entry.card === id);
}

export const RUINS_BOSS_CATALOG_CARD_IDS = new Set<string>([
  ...Object.values(RUINS_COMBAT_LEVELS)
    .flat()
    .filter(
      (r) =>
        !r.script.endsWith(":1") ||
        [
          "monster_medium:p089",
          "monster_large:p005",
          "monster_medium:p092",
          "monster_large:p008",
        ].includes(r.card),
    )
    .map((r) => r.card),
  ...RUINS_COMBAT_LEVELS.collector.flatMap((r) => Object.values(r.collected)),
  ...RUINS_COMBAT_LEVELS.fanatic.map((r) => r.pyre),
]);
