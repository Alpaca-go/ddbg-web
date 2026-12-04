import type { ApplyResult, GameState } from "../../../shared/core/command";
import { rejectBattleCommand } from "../../../shared/battle/battle";
import { RUINS_COMBAT_LEVELS } from "./ruins-combat-levels";
import { finishDeployedBossBattle } from "../deployed-boss-finish";

type Identity = keyof typeof RUINS_COMBAT_LEVELS;

const ROOMS = {
  necromancer: { room: "room:ruins:10", tile: "room_tile:ruins:10" },
  prophet: { room: "room:ruins:11", tile: "room_tile:ruins:11" },
  collector: { room: "room:ruins:12", tile: "room_tile:ruins:12" },
  fanatic: { room: "room:ruins:13", tile: "room_tile:ruins:13" },
} as const;

const NAMES = {
  necromancer: "Necromancer",
  prophet: "Prophet",
  collector: "Collector",
  fanatic: "Fanatic",
} as const;

const ROMAN = { 1: "I", 2: "II", 3: "III" } as const;

/** I 级沿用已批 R；II/III 沿用同族几何与 I 级部署模式。 */
const RULINGS: Record<Identity, readonly [string, string, string]> = {
  necromancer: ["R-172", "R-166 几何 / R-172 模式", "R-135 / R-166 几何 / R-172 模式"],
  prophet: ["R-173", "R-167 几何 / R-173 模式", "R-167 几何 / R-173 模式"],
  collector: ["R-175", "R-168 几何 / R-175 模式", "R-168 几何 / R-175 模式"],
  fanatic: ["R-178", "R-169 几何 / R-178 模式", "R-169 几何 / R-178 模式"],
};

function bossDefinition(identity: Identity, level: 1 | 2 | 3) {
  const row = RUINS_COMBAT_LEVELS[identity][(level - 1) as 0 | 1 | 2];
  const room = ROOMS[identity];
  return {
    script: row.script,
    card: row.card,
    description: row.description,
    room: room.room,
    tile: room.tile,
    entity: `boss:${identity}:${level}`,
    label: `${NAMES[identity]} ${ROMAN[level]}`,
    ruling: RULINGS[identity][(level - 1) as 0 | 1 | 2],
  };
}

/** 识别有专用部署的遗迹 Boss 房；默认 I 级，可显式指定 II/III 级。 */
export function ruinsIRealCombatActive(
  state: GameState,
  identity: Identity,
  level: 1 | 2 | 3 = 1,
): boolean {
  const boss = bossDefinition(identity, level);
  if (!boss) return false;
  return (
    state.battle !== undefined &&
    state.dungeon?.phase === "inBattle" &&
    state.dungeon.activeBossThreatScriptId === boss.script &&
    state.dungeon.roomCards?.active?.cardId === boss.room &&
    state.dungeon.roomCards.active.tileId === boss.tile
  );
}

export function finishRuinsIBattle(
  state: GameState,
  identity: Identity,
  level: 1 | 2 | 3 = 1,
): ApplyResult {
  const boss = bossDefinition(identity, level);
  return boss
    ? finishDeployedBossBattle(state, boss, level)
    : rejectBattleCommand(state, "该遗迹 Boss 等级尚无专用部署（R-048）");
}
