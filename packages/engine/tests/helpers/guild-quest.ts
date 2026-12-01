import { applyCommand } from "../../src/shared/core/command";
import type { Command } from "../../src/shared/core/command";
import { naturalParty, naturalQuest } from "./natural-quest";
import { coreQuestSources } from "./core-quest";
import { createQuestSave } from "../../src/shared/quest/quest-save";

/** 固定路线回村并揭示首日看守人；不要求此刻能访问 Guild，不改种子或策略。 */
export function naturalHamletStart(sources = coreQuestSources, seed = 12) {
  const run = naturalQuest(seed, "quest:p001", false, sources, 4, { handleDeaths: true }),
    commands = [...run.commands];
  let game = run.state;
  const step = (command: Command) => {
    const result = applyCommand(game, command);
    const refused = result.events.find((e) => e.type === "commandRefused");
    if (refused) throw new Error(refused.message);
    commands.push(command);
    game = result.state;
  };
  const settle = () => {
    for (;;) {
      const choice = game.dungeon!.pending;
      if (!choice) return;
      step({ type: "resolveChoice", choiceId: choice.id, optionId: choice.options[0]!.id });
    }
  };
  const start = {
    seed,
    questId: "quest:p001" as const,
    mode: "radiant" as const,
    party: naturalParty.map((hero) => ({ ...hero, skillIds: [...hero.skillIds] })),
  };
  step({ type: "beginReturnToHamlet" });
  settle();
  step({ type: "finishReturnToHamlet" });
  // R-093：战斗可能改变姿态或产生替补，公开恢复行动顺序并记录进正式存档。
  step({
    type: "setHamletStances",
    heroIds: game.dungeon!.heroes.filter((hero) => !hero.dead).map((hero) => hero.id),
  });
  step({ type: "drawHamletEvent" });
  settle();
  if (game.dungeon!.hamlet!.phase === "awaitingCaretaker") step({ type: "rollHamletCaretaker" });
  return { game, commands, start, save: createQuestSave(start, commands, game, sources) };
}

/** 公会服务测试另要求四人存活、2XP 和首行动 Guild 未封锁；requireGuild=false 只校验前缀本身。 */
export function guildQuest(sources = coreQuestSources, seed = 12, requireGuild = true) {
  const prefix = naturalHamletStart(sources, seed);
  const d = prefix.game.dungeon!;
  if (
    d.phase !== "inHamlet" ||
    d.hamletReturn?.phase !== "complete" ||
    d.questSummary?.xpPerHero !== 2 ||
    d.heroes.some((hero) => hero.dead || hero.xp !== 2) ||
    d.gold < 1 ||
    d.pending ||
    d.hamlet!.phase !== "heroActions" ||
    (requireGuild &&
      (d.hamlet!.heroOrder[0] !== "hero-0" || d.hamlet!.blockedBuildings.includes("guild")))
  )
    throw new Error(`Guild seed${seed} 不满足四英雄存活、自然2XP和首行动公会访问前置`);
  return prefix;
}
