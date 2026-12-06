import type { BattleArea } from "./battle";
import { withTeleporterAdjacency } from "../../core/rooms/darkest-06-teleporters-battle";

type BattleAreaWithoutEdges = Omit<BattleArea, "adjacent">;

/** 只投影获批几何；不读取 usable=false 板块的出生 / 交互标记（R-048、R-054）。 */
export function roomTileBattleAreas(tile: {
  readonly geometryVerified: boolean;
  readonly id?: string;
  readonly usable?: boolean;
  readonly specialRegions?: readonly {
    readonly areaId: string;
    readonly effect: string;
    readonly status: string;
    readonly runtimeReady: boolean;
  }[];
  readonly deployment?:
    | {
        readonly printReview: string;
        readonly markers: readonly {
          readonly areaId: string;
          readonly semantic: string;
          readonly status: string;
        }[];
      }
    | undefined;
  readonly areas: readonly BattleAreaWithoutEdges[];
  readonly edges: readonly {
    readonly from: string;
    readonly to: string;
    readonly blocked: boolean;
    readonly cornerOnly: boolean;
  }[];
}): readonly BattleArea[] {
  if (tile.geometryVerified !== true) throw new Error("房间几何尚未核实");
  const areas = tile.areas.map((area) => ({
    ...area,
    ...(tile.usable === true &&
    tile.specialRegions?.some(
      (r) =>
        r.areaId === area.id &&
        r.effect === "riteOfTheChosen" &&
        r.status === "confirmed" &&
        r.runtimeReady,
    )
      ? { riteOfTheChosen: true as const }
      : {}),
    ...(tile.usable === true &&
    tile.specialRegions?.some(
      (r) =>
        r.areaId === area.id &&
        r.effect === "evilGaze" &&
        r.status === "confirmed" &&
        r.runtimeReady,
    )
      ? { evilGaze: true as const }
      : {}),
    ...(tile.usable === true &&
    tile.specialRegions?.some(
      (r) =>
        r.areaId === area.id &&
        r.effect === "staringEyes" &&
        r.status === "confirmed" &&
        r.runtimeReady,
    )
      ? { staringEyes: true as const }
      : {}),
    ...(tile.usable === true &&
    tile.specialRegions?.some(
      (r) =>
        r.areaId === area.id &&
        r.effect === "hallOfAscensionUpgrade" &&
        r.status === "confirmed" &&
        r.runtimeReady,
    )
      ? { hallOfAscension: true as const }
      : {}),
    ...(tile.usable === true &&
    tile.specialRegions?.some(
      (region) =>
        region.areaId === area.id &&
        region.effect === "poolOfRebirth" &&
        region.status === "confirmed" &&
        region.runtimeReady,
    )
      ? { poolOfRebirth: true as const }
      : {}),
    ...(tile.usable === true &&
    tile.specialRegions?.some(
      (r) =>
        r.areaId === area.id &&
        r.effect === "hideAndHeal" &&
        r.status === "confirmed" &&
        r.runtimeReady,
    )
      ? { hideAndHeal: true as const }
      : {}),
    ...(tile.usable === true &&
    tile.specialRegions?.some(
      (region) =>
        region.areaId === area.id &&
        region.effect === "lootTheChest" &&
        region.status === "confirmed" &&
        region.runtimeReady,
    )
      ? { lootTheChest: true as const }
      : {}),
    ...(tile.usable === true &&
    tile.specialRegions?.some(
      (region) =>
        region.areaId === area.id &&
        region.effect === "theInvokers" &&
        region.status === "confirmed" &&
        region.runtimeReady,
    )
      ? { invokerGoal: true as const }
      : {}),
    ...(tile.usable === true &&
    tile.specialRegions?.some(
      (region) =>
        region.areaId === area.id &&
        region.effect === "invokingAbyss" &&
        region.status === "confirmed" &&
        region.runtimeReady,
    )
      ? { invokingAbyss: true as const }
      : {}),
    ...(tile.usable === true &&
    tile.specialRegions?.some(
      (region) =>
        region.areaId === area.id &&
        region.effect === "spikedPit" &&
        region.status === "confirmed" &&
        region.runtimeReady,
    )
      ? { spikedPit: true as const }
      : {}),
    ...((tile.usable === true || tile.id === "room_tile:darkest:09") &&
    tile.specialRegions?.some(
      (region) =>
        region.areaId === area.id &&
        region.effect === "spikes" &&
        region.status === "confirmed" &&
        region.runtimeReady,
    )
      ? { templarsSpikes: true as const }
      : {}),
    ...(tile.usable === true &&
    tile.specialRegions?.some(
      (region) =>
        region.areaId === area.id &&
        region.effect === "circleOfPower" &&
        region.status === "confirmed" &&
        region.runtimeReady,
    )
      ? { circleOfPower: true as const }
      : {}),
    ...(tile.usable === true &&
    tile.specialRegions?.some(
      (r) =>
        r.areaId === area.id &&
        r.effect === "feelingThePresence" &&
        r.status === "confirmed" &&
        r.runtimeReady,
    )
      ? { feelingThePresence: true as const }
      : {}),
    ...(tile.usable === true &&
    tile.specialRegions?.some(
      (r) =>
        r.areaId === area.id &&
        r.effect === "ancestorGlory" &&
        r.status === "confirmed" &&
        r.runtimeReady,
    )
      ? { ancestorGlory: true as const }
      : {}),
    ...(tile.usable === true &&
    tile.specialRegions?.some(
      (r) =>
        r.areaId === area.id &&
        r.effect === "unholyAura" &&
        r.status === "confirmed" &&
        r.runtimeReady,
    )
      ? { healingForbidden: true as const }
      : {}),
    ...(tile.usable === true &&
    tile.specialRegions?.some(
      (r) =>
        r.areaId === area.id &&
        r.effect === "stressfulDarkness" &&
        r.status === "confirmed" &&
        r.runtimeReady,
    )
      ? { endTurnStress: 1 as const, endTurnStressName: "Stressful Darkness" as const }
      : {}),
    ...(tile.usable === true &&
    tile.specialRegions?.some(
      (r) =>
        r.areaId === area.id &&
        r.effect === "beaconOfLight" &&
        r.status === "confirmed" &&
        r.runtimeReady,
    )
      ? { endTurnStress: -1 as const, endTurnStressName: "Beacon of Light" as const }
      : {}),
    ...(tile.usable === true &&
    tile.specialRegions?.some(
      (r) =>
        r.areaId === area.id &&
        r.effect === "toxicVapors" &&
        r.status === "confirmed" &&
        r.runtimeReady,
    )
      ? { toxicVapors: true as const }
      : {}),
    ...(tile.usable === true &&
    tile.specialRegions?.some(
      (r) =>
        r.areaId === area.id &&
        r.effect === "eldritchVaultTrinkets" &&
        r.status === "confirmed" &&
        r.runtimeReady,
    )
      ? { eldritchVaultTrinkets: true as const }
      : {}),
    ...(tile.usable === true &&
    tile.specialRegions?.some(
      (region) =>
        region.areaId === area.id &&
        region.effect === "eldritchPower" &&
        region.status === "confirmed" &&
        region.runtimeReady,
    )
      ? { eldritchPower: true as const }
      : {}),
    ...(tile.usable === true &&
    tile.specialRegions?.some(
      (region) =>
        region.areaId === area.id &&
        region.effect === "teleporters" &&
        region.status === "confirmed" &&
        region.runtimeReady,
    )
      ? { teleporter: true as const }
      : {}),
    ...(tile.usable === true &&
    tile.specialRegions?.some(
      (r) =>
        r.areaId === area.id &&
        r.effect === "healingWaters" &&
        r.status === "confirmed" &&
        r.runtimeReady,
    )
      ? { endTurnHeal: 3 as const }
      : {}),
    ...(tile.usable === true &&
    tile.deployment?.printReview === "verified" &&
    tile.deployment.markers.some(
      (marker) =>
        marker.areaId === area.id &&
        marker.semantic === "cornered" &&
        marker.status === "confirmed",
    )
      ? { endTurnStress: 1 as const }
      : {}),
    adjacent: tile.edges
      .filter(
        (edge) =>
          !edge.blocked && !edge.cornerOnly && (edge.from === area.id || edge.to === area.id),
      )
      .map((edge) => (edge.from === area.id ? edge.to : edge.from))
      .sort(),
  }));
  return withTeleporterAdjacency(areas);
}
