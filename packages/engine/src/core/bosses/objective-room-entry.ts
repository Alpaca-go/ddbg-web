import {
  prepareHagHigherObjectiveRoom,
  prepareHagIObjectiveRoom,
  preparePounderHigherObjectiveRoom,
  preparePounderIObjectiveRoom,
  prepareShriekerHigherObjectiveRoom,
  prepareShriekerIObjectiveRoom,
} from "../../weald/bosses/boss-deploy";
import { prepareCoveBossObjectiveRoom } from "../../cove/bosses/boss-deploy";
import {
  deployWarrensBossObjectiveRoom,
  prepareWarrensBossObjectiveRoom,
} from "../../warrens/bosses/boss-deploy";
import { roomCatalogSchema } from "../../../../data/src/core/rooms/room";
import type { ApplyResult, GameState } from "../../shared/core/command";
import { rejectBattleCommand } from "../../shared/battle/battle";
import { resolveBossScriptIdForQuest, FACE_THE_THREAT_QUEST_ID } from "./quest-bridge";
import { getBossScript } from "./registry";
import { RUINS_COMBAT_LEVELS } from "./ruins/ruins-combat-levels";

/** 已核对的房间身份（room.ts / rooms FRONT p10–13），不推断区域与图标。 */
const rooms = {
  necromancer: { id: "room:ruins:10", name: "Necromancer Room" },
  prophet: { id: "room:ruins:11", name: "Prophet Room" },
  collector: { id: "room:ruins:12", name: "Collector Room" },
  fanatic: { id: "room:ruins:13", name: "Fanatic Room" },
} as const;

const RUINS_I_DEPLOY_COMMAND = {
  necromancer: "deployNecromancerI",
  prophet: "deployProphetI",
  collector: "deployCollectorI",
  fanatic: "deployFanaticI",
} as const satisfies Partial<Record<keyof typeof rooms, string>>;

/** II 级已接 Necromancer / Prophet / Collector / Fanatic。 */
const RUINS_II_DEPLOY_COMMAND = {
  necromancer: "deployNecromancerII",
  prophet: "deployProphetII",
  collector: "deployCollectorII",
  fanatic: "deployFanaticII",
} as const satisfies Partial<Record<keyof typeof rooms, string>>;

/** III 级已接 Necromancer / Prophet / Collector / Fanatic。 */
const RUINS_III_DEPLOY_COMMAND = {
  necromancer: "deployNecromancerIII",
  prophet: "deployProphetIII",
  collector: "deployCollectorIII",
  fanatic: "deployFanaticIII",
} as const satisfies Partial<Record<keyof typeof rooms, string>>;

function ruinsBossObjectiveBlockedReason(
  cardName: string,
  scriptId: string,
  combatMonsterCardId: string,
  family: keyof typeof rooms,
): string {
  const binding = `${cardName} 已绑定 ${scriptId}（${combatMonsterCardId}）`;
  const tail = "保留房间牌，不能改抽普通房间。";
  const deploy = scriptId.endsWith(":1")
    ? RUINS_I_DEPLOY_COMMAND[family as keyof typeof RUINS_I_DEPLOY_COMMAND]
    : scriptId.endsWith(":2")
      ? RUINS_II_DEPLOY_COMMAND[family as keyof typeof RUINS_II_DEPLOY_COMMAND]
      : scriptId.endsWith(":3")
        ? RUINS_III_DEPLOY_COMMAND[family as keyof typeof RUINS_III_DEPLOY_COMMAND]
        : undefined;
  if (deploy) return `${binding}；下一步专用 ${deploy}，${tail}`;
  return `${binding}；专属房间、部署与战斗尚不可用，${tail}`;
}

/** 目标房使用实际 Boss 的专属房间，不抽普通房间牌、不消费 RNG。 */
export function prepareBossObjectiveRoom(
  state: GameState,
  options?: { readonly warrensBossTwoStep?: true },
): ApplyResult {
  const d = state.dungeon!;
  const plan = d.faceTheThreatEmbarkPlan;
  const room = d.rooms.find((r) => r.id === d.position);
  const refuse = (message: string) => rejectBattleCommand(state, message);
  if (
    state.battle ||
    d.phase !== "awaitingRoom" ||
    d.pending ||
    room?.kind !== "objective" ||
    room.cleared ||
    d.mustLeaveRoomId === d.position ||
    d.questDistribution?.questId !== FACE_THE_THREAT_QUEST_ID ||
    plan?.questId !== FACE_THE_THREAT_QUEST_ID ||
    plan.roomPlacement !== "edgeRooms"
  )
    return refuse("需要 Face the Threat 未清理目标房和正式出征计划");
  if (
    d.wealdHigherBosses &&
    ["boss:weald:shrieker:2", "boss:weald:shrieker:3"].includes(d.activeBossThreatScriptId ?? "")
  )
    return prepareShriekerHigherObjectiveRoom(state);
  if (d.activeBossThreatScriptId === "boss:weald:shrieker:1")
    return prepareShriekerIObjectiveRoom(state);
  if (
    d.wealdHigherBosses &&
    ["boss:weald:brigandPounder:2", "boss:weald:brigandPounder:3"].includes(
      d.activeBossThreatScriptId ?? "",
    )
  )
    return preparePounderHigherObjectiveRoom(state);
  if (d.activeBossThreatScriptId === "boss:weald:brigandPounder:1")
    return preparePounderIObjectiveRoom(state);
  if (d.activeBossThreatScriptId === "boss:weald:hag:1") return prepareHagIObjectiveRoom(state);
  if (
    d.wealdHigherBosses &&
    ["boss:weald:hag:2", "boss:weald:hag:3"].includes(d.activeBossThreatScriptId ?? "")
  )
    return prepareHagHigherObjectiveRoom(state);
  if (d.activeBossThreatScriptId?.startsWith("boss:cove:siren:"))
    return prepareCoveBossObjectiveRoom(state, "siren");
  if (d.activeBossThreatScriptId?.startsWith("boss:cove:shambler:"))
    return prepareCoveBossObjectiveRoom(state, "shambler");
  if (d.activeBossThreatScriptId?.startsWith("boss:cove:drowned-crew:"))
    return prepareCoveBossObjectiveRoom(state, "drowned-crew");
  if (d.bossExpeditionRegion === "warrens")
    return options?.warrensBossTwoStep
      ? prepareWarrensBossObjectiveRoom(state)
      : deployWarrensBossObjectiveRoom(state);
  const scriptId = resolveBossScriptIdForQuest(FACE_THE_THREAT_QUEST_ID, d);
  const registered = scriptId ? getBossScript(scriptId)?.combatEntry : undefined;
  const family = (Object.keys(rooms) as (keyof typeof rooms)[]).find((key) =>
    RUINS_COMBAT_LEVELS[key].some((entry) => entry.script === scriptId),
  );
  if (
    !family ||
    !registered ||
    scriptId !== plan.resolvedScriptId ||
    (d.imminentThreatDescriptionCardId !== undefined &&
      d.imminentThreatDescriptionCardId !== registered.descriptionAbilityCardId) ||
    (Object.keys(registered) as (keyof typeof registered)[]).some(
      (key) => registered[key] !== plan.combatEntry[key],
    )
  )
    return refuse("实际迫近威胁、Boss 等级与出征战斗卡不一致，未绑定房间");
  const catalog = d.roomCards;
  if (!catalog || !roomCatalogSchema.safeParse(catalog.cards).success)
    return refuse("Boss 房间入口缺完整核心盒房间目录");
  if (catalog.active) return refuse("该房间牌已记录；不能重复绑定或替换 Boss 房间");
  const expected = rooms[family];
  const card = catalog.cards.find((c) => c.id === expected.id);
  if (!card || !card.boss || card.location !== "ruins" || card.name !== expected.name)
    return refuse("对应 Boss 专属房间身份不一致，未替换普通房间");
  const blockedReason = ruinsBossObjectiveBlockedReason(
    card.name,
    scriptId,
    registered.combatMonsterCardId,
    family,
  );
  return {
    state: {
      ...state,
      dungeon: {
        ...d,
        roomCards: { ...catalog, active: { roomId: room.id, cardId: card.id, blockedReason } },
      },
    },
    events: [
      {
        type: "dungeonUpdated",
        report: {
          kind: "bossRoom",
          room: card.name,
          boss: getBossScript(scriptId)?.displayName ?? "首领",
        },
        message: blockedReason,
      },
    ],
  };
}
