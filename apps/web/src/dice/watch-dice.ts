import { useDungeonStore } from "../dungeon-sandbox/store";
import type { Throw } from "./throws";

// 只监听新增的命令结果。还原、撤回或提交预演不重放旧骰。
export function watchDice(
  battle: boolean,
  play: (queue: Throw[], speed: number, hold: boolean) => void,
  stop: () => void,
) {
  return useDungeonStore.subscribe((s, prev) => {
    if (s.session !== prev.session || s.fileMenuOpen || s.diceSpeed === "off") stop();
    else if (s.plan !== prev.plan || s.dice !== prev.dice) {
      // 回合预演只在新增步骤时播放。撤回和整回合提交不重播。
      const dice =
        s.plan !== prev.plan
          ? (s.plan?.steps.length ?? 0) > (prev.plan?.steps.length ?? 0)
            ? s.plan?.steps.at(-1)?.dice
            : []
          : s.dice;
      const rolls = (dice ?? []).filter((d) => !!d.battle === battle);
      // 按实际骰列决定是否保留桌面，避免新增判定漏掉等待时序。
      const hold = rolls.length > 0;
      if (hold && !s.beforeRoll) {
        useDungeonStore.setState({ beforeRoll: prev });
      }
      play(
        rolls,
        s.diceSpeed === "fast" || s.quickBattle ? 0.52 : s.diceSpeed === "slow" ? 1.35 : 1,
        hold,
      );
    }
  });
}

export function revealRollResult() {
  if (useDungeonStore.getState().beforeRoll) useDungeonStore.setState({ beforeRoll: undefined });
}
