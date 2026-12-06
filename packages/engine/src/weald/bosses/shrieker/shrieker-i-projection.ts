import type { BattleEntity } from "../../../shared/battle/battle";
import { projectShriekerEffect } from "../../../../../data/src/weald/bosses/shrieker/shrieker";
import { wealdMonsterEffectLine } from "../../../../../data/src/weald/monsters/monster-effect-line";
import type { MonsterCardView, MonsterSkillView } from "../../../shared/core/monster-skill";
import type { SkillSegment } from "../../../core/heroes/hero-skill";
import type { MonsterEffectPlan } from "../../../../../data/src/shared/monsters/monster-effects";
import { WEALD_SHRIEKER_I_CONTENT as content } from "./shrieker-i-content";
import { wealdRoomTileBattleAreas } from "../../mechanics";

export function shriekerIApprovedBattleAreas() {
  return wealdRoomTileBattleAreas(content.tile, { wealdMechanics: true });
}

const icon = (key: string): SkillSegment => ({ type: "icon", icon: { key, naming: "confirmed" } });
const text = (text: string): SkillSegment => ({ type: "text", text });

type PrintedFace = Omit<(typeof content.faces)[number], "level" | "rawId"> & {
  readonly rawId: string;
};
export function projectShriekerCombatFaces(
  faces: readonly PrintedFace[],
  context: { readonly nestInPlay: boolean; readonly nestFlightApproved?: true },
  heal: number,
): MonsterCardView[] {
  return buildCatalog(faces, context, heal);
}
/** R-261：调用方必须明确 Nest 是否在场；不自行解释其替代飞行／治疗能力。 */
export function buildShriekerICombatCatalog(context: {
  readonly nestInPlay: boolean;
  readonly nestFlightApproved?: true;
}): MonsterCardView[] {
  return buildCatalog(content.faces, context, content.abilities.callTheMurder.printedHeal);
}
function buildCatalog(
  faces: readonly PrintedFace[],
  context: { readonly nestInPlay: boolean; readonly nestFlightApproved?: true },
  heal: number,
): MonsterCardView[] {
  return faces.map((face): MonsterCardView => ({
    id: face.rawId,
    life: face.life,
    speed: face.speed,
    dodge: face.dodge,
    type_position_tags: face.types.map(
      (t) => ({ eldritch: "Eldritch", beast: "Beast", large: "Large" })[t],
    ),
    verification: { unverified: false },
    resistances: face.resistances.map((key) => ({ key: `${key}_resist`, naming: "confirmed" })),
    immunities: face.immunities.map((key) => ({ key: `${key}_resist`, naming: "confirmed" })),
    stanceGroups: face.selection.length
      ? [
          {
            stances: ["aggressive", "defensive", "ranged", "support"],
            rollTable: face.selection.map(({ min, max, slot }) => ({ min, max, skill: slot })),
          },
        ]
      : [],
    skills: face.skills.map((skill): MonsterSkillView => {
      const effects: MonsterEffectPlan["effects"] = [];
      const lines: SkillSegment[][] = [];
      let previousScope = "";
      for (const effect of skill.effects) {
        const rule: MonsterEffectPlan["effects"][number] =
          effect.kind === "selfPush" && context.nestInPlay && context.nestFlightApproved
            ? { type: "heal", scope: "self", amount: heal }
            : projectShriekerEffect(effect);
        effects.push(rule);
        const scope = effect.kind === "selfPull" || effect.kind === "selfPush" ? "self" : "target";
        const tokens = wealdMonsterEffectLine({
          cardId: face.rawId,
          slot: skill.slot,
          effects: [rule],
        })
          .split(/(\{[a-z_]+\})/)
          .filter(Boolean)
          .map((part) => (part.startsWith("{") ? icon(part.slice(1, -1)) : text(part)));
        if (scope === previousScope)
          lines.at(-1)!.push(text(","), ...tokens.slice(scope === "self" ? 2 : 1));
        else lines.push(tokens);
        previousScope = scope;
      }
      const plan = {
        source: "print_front" as const,
        effects,
        signatures: lines.map((line) =>
          line
            .map((segment) => (segment.type === "text" ? segment.text : `{${segment.icon.key}}`))
            .join(""),
        ),
      };
      return {
        ...(skill.slot === 2 && context.nestInPlay && context.nestFlightApproved
          ? { shriekerFlight: true as const }
          : {}),
        slot: skill.slot,
        name: skill.name,
        target: skill.target === "closest" ? "Closest" : "Crowded",
        printed_labels: [
          { label: "Crit", value: skill.crit },
          { label: "Acc", value: skill.accuracy },
        ],
        unlabeled_numbers: [
          { numeric: skill.critDamage, anchor: { type: "printed_label", label: "Crit" } },
          { numeric: skill.damage, anchor: { type: "printed_label", label: "Acc" } },
          {
            numeric: skill.range,
            anchor: {
              type: "beside_icon",
              left_icon: { key: "range", naming: "confirmed" },
              inside_icon: null,
            },
          },
        ],
        lines: [
          [
            icon("damage"),
            icon("range"),
            text(String(skill.range)),
            ...Array.from({ length: skill.maxTargets }, () => icon("target_hero")),
          ],
          ...lines,
        ],
        effect_lines: lines,
        rules: { effects: plan },
        ...(skill.slot === 2 && context.nestInPlay && !context.nestFlightApproved
          ? { shriekerNestFlight: true as const }
          : {}),
      };
    }),
  }));
}

/** W3／R-261：独立部署计划；尚不授予正式战役或 startBattle 准入。 */
export function shriekerIInitialDeployment() {
  const { setup, tile } = content;
  const entities = content.faces.map((face): BattleEntity => {
    const stance = face.role === "shrieker" ? setup.shriekerStance : setup.nestStance;
    return {
      id: face.role === "shrieker" ? "boss:shrieker" : "boss:shrieker:nest",
      side: "monster",
      hero: null,
      monsterCardId: face.rawId,
      life: face.life,
      dodge: face.dodge,
      wounds: 0,
      areaId: tile.deployment.monsters[stance],
      stance,
      stanceSlots: face.stanceSlots,
      skillIds: [],
      guard: false,
      dead: false,
      bleed: [],
      blight: [],
      shuffleResist: face.immunities.includes("shuffle"),
    };
  });
  return {
    areas: shriekerIApprovedBattleAreas(),
    heroStanceAreas: { ...tile.deployment.heroes },
    monsterStanceAreas: { ...tile.deployment.monsters },
    entities,
    lootAreas: [...tile.deployment.lootAreas],
    initiativeCards: {
      hero: setup.heroInitiativeCards,
      monster: setup.monsterInitiativeCards,
    },
  };
}
