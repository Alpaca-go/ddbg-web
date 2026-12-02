import legacySources from "../../../data/src/weald/quests/legacy-distribution-sources.json";

// 对照 ca6cf22a 的存档形状。发布目录变更后，这些值仅用于严格回放比较。
export const legacyWealdDistributionSources: Readonly<Record<string, string>> = legacySources;

export const legacyWealdRoomEffects: Readonly<Record<string, unknown>> = {
  "room:weald:01": {
    ruling: "R-239",
    summary: "Toxic Mushrooms: 攻击未命中时该区域英雄 1 腐蚀 2t",
    runtimeReady: false,
    effectAreaBinding: "confirmed",
  },
  "room:weald:02": {
    ruling: "R-234",
    summary: "Unprepared!: 战斗开始英雄减益 2t",
    runtimeReady: false,
    effectAreaBinding: "confirmed",
  },
  "room:weald:04": {
    ruling: "R-237",
    summary: "Precious: 怪物在 D 结束回合使其他怪物增益 2t ×2",
    runtimeReady: false,
    effectAreaBinding: "confirmed",
  },
  "room:weald:05": {
    ruling: "R-238",
    summary: "Poisonous Roots: 英雄在 B/D/E/G 结束回合 2 腐蚀 2t",
    runtimeReady: false,
    effectAreaBinding: "confirmed",
  },
  "room:weald:08": {
    ruling: "R-234",
    summary: "Abyssal Puff: 本房间真菌被摧毁时所有怪物增益 2t",
    runtimeReady: false,
    effectAreaBinding: "confirmed",
  },
  "room:weald:09": {
    ruling: "R-238",
    summary: "Ours! + Clearing（B 绿星绑定）",
    runtimeReady: false,
    effectAreaBinding: "confirmed",
  },
};
