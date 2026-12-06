import { legacyWealdDistributionSourceTable } from "../../../../data/src/weald/quests/legacy-distribution-sources";

// 对照 ca6cf22a 的存档形状。发布目录变更后，这些值仅用于严格回放比较。
export const legacyWealdDistributionSources: Readonly<Record<string, string>> =
  legacyWealdDistributionSourceTable;

type BossRoomReason = readonly [current: string, previous: string];

// 对照 824a2538 的活动 Boss 房间快照，只用于完整旧形状比较。
export const legacyWealdBossRoomReasons: ReadonlyMap<string, readonly BossRoomReason[]> = new Map(
  Object.entries<readonly BossRoomReason[]>({
    "room:weald:10": [
      [
        "Hag 专属房已绑定；等待部署 Hag I，普通房间牌堆保持原样",
        "Hag 专属房已绑定；下一步 deployHagI，保留普通房间牌堆（W4／R-254）",
      ],
      [
        "Hag II 专属房已绑定；等待部署，普通房间牌堆保持原样",
        "Hag II专属房已绑定；下一步 deployHagHigher，保留普通房间牌堆（W4／R-267／R-268）",
      ],
      [
        "Hag III 专属房已绑定；等待部署，普通房间牌堆保持原样",
        "Hag III专属房已绑定；下一步 deployHagHigher，保留普通房间牌堆（W4／R-267／R-268）",
      ],
      [
        "Hag I 与 Empty 已部署；等待开始战斗并洗先攻",
        "Hag I 与 Empty 已按 W4／R-254 部署；等待 startBattle 洗先攻",
      ],
      [
        "Hag II 与 Empty 已部署；等待开始战斗并洗先攻",
        "Hag II与 Empty 已按 R-267／R-268 部署；等待 startBattle 洗先攻",
      ],
      [
        "Hag III 与 Empty 已部署；等待开始战斗并洗先攻",
        "Hag III与 Empty 已按 R-267／R-268 部署；等待 startBattle 洗先攻",
      ],
    ],
    "room:weald:11": [
      [
        "Shrieker 专属房已绑定；等待部署 Shrieker I，普通房间牌堆保持原样",
        "Shrieker 专属房已绑定；下一步 deployShriekerI，保留普通房间牌堆（W3／R-261）",
      ],
      [
        "Shrieker 高等级专属房已绑定，等待部署",
        "Shrieker 高等级专属房已绑定，等待部署（W3／R-268）",
      ],
      ["Shrieker II 已部署，等待开始战斗", "Shrieker II 已部署，等待开始战斗（W3／R-268）"],
      ["Shrieker III 已部署，等待开始战斗", "Shrieker III 已部署，等待开始战斗（W3／R-268）"],
      ["Shrieker I 已部署，等待开始战斗", "Shrieker I 已部署，等待开始战斗（W3／R-261／R-262）"],
      [
        "Shrieker I 已部署；技能与威胁未完成，停在开战前",
        "Shrieker I 已按 W3／R-261 部署；技能与威胁未完成，停在开战前",
      ],
    ],
    "room:weald:12": [
      [
        "Pounder 专属房已绑定；等待部署 Pounder I，普通房间牌堆保持原样",
        "Pounder 专属房已绑定；下一步 deployPounderI，保留普通房间牌堆（W4／R-258）",
      ],
      [
        "Pounder 高等级专属房已绑定，等待部署",
        "Pounder高等级房已绑定；下一步deployPounderHigher（R-268）",
      ],
      [
        "Pounder I 已部署；等待开始战斗并洗先攻",
        "Pounder I 已按 W4／R-258 部署；等待 startBattle 洗先攻",
      ],
      ["Pounder II 已部署，等待开始战斗", "Pounder II已部署；等待startBattle（R-268）"],
      ["Pounder III 已部署，等待开始战斗", "Pounder III已部署；等待startBattle（R-268）"],
    ],
  }),
);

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
