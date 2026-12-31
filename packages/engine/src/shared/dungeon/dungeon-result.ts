import type { ApplyResult, GameEvent, GameState } from "../core/command";
import type { DungeonState } from "./dungeon";
import type { ExplorationFace } from "../../../../data/src/shared/exploration";
import { PROVISION_LABELS, type ProvisionFace } from "../trinkets/loot";
import type { UpgradableBuilding } from "../hamlet/hamlet-buildings";

/** 只记录已发生的结果。展示不必从调试文案或消耗后的牌池反推。 */
export type DungeonReport =
  | { kind: "guard"; room: string; roll: number | null; guarded: boolean }
  | { kind: "hazard"; actorId: string; face: ExplorationFace; paid: ProvisionFace }
  | { kind: "discard"; source: string; face: ProvisionFace }
  | {
      kind: "curioDraw";
      actorId: string;
      card: string;
      protected: boolean;
      startingStress?: number | undefined;
    }
  | { kind: "curioGold"; actorId: string; from: number; to: number }
  | {
      kind: "curioEnd";
      acquisition?: string;
      actorId: string;
      card: string;
      prevented: number;
      interrupted: boolean;
      inRoom: boolean;
    }
  | { kind: "threat"; name: string }
  | { kind: "bossSkill"; boss: string; skill: string; targetId: string | null }
  | { kind: "bossRoom"; room: string; boss: string }
  | { kind: "formDeployed"; cardId: string; ordinal: number; total: number; monsterCount: number }
  | { kind: "upgrade"; building: UpgradableBuilding; level: number; cost: number; balance: number };

/** 弃置不触发食物消耗。骰子离池前记录骰面，实例号只放在详情。 */
export function discardedProvisionEvent(
  source: string,
  item: { readonly face: ProvisionFace; readonly id: string },
): GameEvent {
  return {
    type: "dungeonUpdated",
    message: `${source}：丢弃 ${PROVISION_LABELS[item.face]}`,
    report: { kind: "discard", source, face: item.face },
    detail: item.id,
  };
}

export const rejectDungeonCommand = (state: GameState, message: string): ApplyResult => ({
  state,
  events: [{ type: "commandRefused", message }],
});
export const dungeonUpdated = (
  state: GameState,
  dungeon: DungeonState,
  message: string,
  detail?: string,
  report?: DungeonReport,
): ApplyResult => ({
  state: { ...state, dungeon },
  events: [
    { type: "dungeonUpdated", message, ...(detail ? { detail } : {}), ...(report && { report }) },
  ],
  ...(dungeon.pending ? { pendingChoice: dungeon.pending } : {}),
});
