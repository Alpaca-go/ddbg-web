import type { ApplyResult, GameState } from "../core/command";
import type { SkillPrefix } from "./battle-own-effects";
import { resolveHeroSkillAction } from "./battle-hero-skill";
import { resolveHeroSkillTargets } from "./battle-hero-targets";
import { resolveMonsterSkillAction } from "./battle-monster";
import { resolveBattleShuffles, resolveBalancedShuffle } from "./battle-shuffle";
import { resolveDamageStone } from "./battle-damage-stone";
import { resolveHeroTrinket, type HeroTrinketAttack } from "./battle-trinket-ability";
import { compareAttackOffers, resolveAttackTrinkets } from "./battle-attack-trinkets";

type HeroAttack = Exclude<SkillPrefix["command"], { type: "playMonsterSkill" }>;

/** 续接只在当前命令中使用。存档和待选仅保留声明、原骰及已支付效果。 */
export type SkillFlow = {
  readonly resume: (state: GameState, prefix: SkillPrefix) => ApplyResult;
  readonly attack: (
    state: GameState,
    command: HeroAttack,
    attack: HeroTrinketAttack,
  ) => ApplyResult;
  readonly shuffle: (state: GameState, path?: readonly string[]) => ApplyResult;
};

function bindSkillStep<Args extends unknown[]>(
  run: (flow: SkillFlow, ...args: Args) => ApplyResult,
) {
  return (...args: Args): ApplyResult => run(flow, ...args);
}

export const playHeroSkill = bindSkillStep(resolveHeroSkillAction);
export const playHeroSkillTargets = bindSkillStep(resolveHeroSkillTargets);
export const playMonsterSkill = bindSkillStep(resolveMonsterSkillAction);
export const applyBattleShuffles = bindSkillStep(resolveBattleShuffles);
export const chooseBalancedShuffle = bindSkillStep(resolveBalancedShuffle);
export const chooseDamageStone = bindSkillStep(resolveDamageStone);
export const chooseHeroTrinket = bindSkillStep(resolveHeroTrinket);
export const attackOfferPreview = (state: GameState) => compareAttackOffers(flow, state);
export const chooseAttackTrinkets = bindSkillStep(resolveAttackTrinkets);

const flow: SkillFlow = {
  resume(state, prefix) {
    const { command } = prefix;
    switch (command.type) {
      case "playMonsterSkill":
        return playMonsterSkill(state, command, prefix);
      case "playHeroSkill":
        return playHeroSkill(state, command, prefix);
      case "playHeroSkillTargets":
        return playHeroSkillTargets(state, command, prefix);
    }
  },
  attack(state, command, attack) {
    return command.type === "playHeroSkill"
      ? playHeroSkill(state, command, undefined, attack)
      : playHeroSkillTargets(state, command, undefined, attack);
  },
  shuffle: applyBattleShuffles,
};
