import { isQuestProvisionId } from "@ddbg/engine";
import { provisionLabels } from "./provision-labels";
import type { SupplyFace } from "../card-art/provision-icon";

export const supplyFaces = Object.keys(provisionLabels) as SupplyFace[];
export function isSupplyFace(id: string): id is SupplyFace {
  return Object.hasOwn(provisionLabels, id);
}
export const supplyUses: Record<SupplyFace, string> = {
  food: "治疗 1\n或抵消饥饿",
  bandage: "清除流血\n或治疗 1",
  potion: "清除腐蚀\n或减压 1",
  torch: "光照 +1\n抽奇物前防护",
  tool: "抵消陷阱\n或清除碎石",
};

type Item = { readonly id: string; readonly face: SupplyFace };
/** 同面普通物资只在展示时分组。保留原有顺序、实例及专用标记。 */
export function provisionGroups(items: readonly Item[]) {
  const regular = items.filter((item) => !isQuestProvisionId(item.id));
  return {
    reserved: items.length - regular.length,
    groups: supplyFaces.map((face) => ({
      face,
      label: provisionLabels[face],
      items: regular.filter((item) => item.face === face),
    })),
  };
}
