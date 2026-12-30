import type { GameState, Command } from "../../src/shared/core/command";

/** 固定玩家偏好，只在已公开的选项中选择。休息按当前伤口和压力分配。 */
export function settleCampaignChoices(state: () => GameState, step: (c: Command) => void) {
  const dungeon = () => state().dungeon!;
  for (let i = 0; i < 100; i++) {
    const d = dungeon();
    const p =
      state().inventoryOverflowHold?.choice ??
      state().trinketChoice?.choice ??
      state().battle?.pending?.choice ??
      d.deathTrinketChoice ??
      d.replacementPreparation?.choice ??
      d.pending;
    if (p) {
      const ids = p.options.map((option) => option.id);
      let chosen =
        [
          "continue",
          "food",
          "collective",
          "discard-new",
          "gold",
          "pressure",
          "suffer",
          "attack",
          "agree",
          "skip",
          "discard",
          "pass",
        ].find((id) => ids.includes(id)) ??
        ids.find((id) => id.startsWith("use:")) ??
        ids[0]!;
      if (p.id.startsWith("hamlet-guild:") && ids.includes("upgrade-hero")) chosen = "upgrade-hero";
      if (p.id.startsWith("dungeon-trinket:") || p.id.startsWith("battle-trinket:"))
        chosen = ids.find((id) => id.startsWith("equip:")) ?? chosen;
      if (p.id.startsWith("dungeon-rest:") && d.rest?.plan) {
        const priority = (id: string) => {
          const [kind, index] = id.split(":"),
            hero = d.heroes[Number(index)]!,
            spent = d.rest!.plan!.spend[Number(index)]!;
          return kind === "heal" ? (hero.wounds! - spent.heal) * 0.85 : hero.stress - spent.stress;
        };
        chosen = ids.sort((a, b) => priority(b) - priority(a))[0]!;
      }
      step({ type: "resolveChoice", choiceId: p.id, optionId: chosen });
    } else if (d.campaignFailure || d.hamletReturn?.phase === "awaitingReplacement") return;
    else if (d.phase === "awaitingReplacement")
      step(
        d.preparedReplacements?.length
          ? { type: "joinPreparedReplacements" }
          : { type: "prepareReplacementHero" },
      );
    else if (d.phase === "awaitingCurio") step({ type: "resolveDungeonCurio" });
    else if (d.phase === "blockedPressure") step({ type: "resolveDungeonPressure" });
    else return;
  }
  throw new Error("待选未收束");
}
