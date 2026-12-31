import type { Command, GameEvent, GameState } from "@ddbg/engine";

export type Follow =
  | "returnIfReady"
  | "onlyRoute"
  | "blanks"
  | "enterBattle"
  | "fastMonster"
  | "fastDraw"
  | "autoDraw"
  | "passDay"
  | { recruit: readonly string[]; heroId: string }
  | { camp: readonly string[] }
  | { nextChoice: string; optionId: string };
export type DungeonDispatch = (command: Command, follow?: Follow) => void;

export type DungeonViewProps = {
  game: GameState;
  dispatch: DungeonDispatch;
  events: readonly GameEvent[];
  commands: readonly Command[];
  formal: boolean;
};
