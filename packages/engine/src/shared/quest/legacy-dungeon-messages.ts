type Equal = (a: unknown, b: unknown) => boolean;
type HistoricalText = readonly [current: string, previous: string];

// “＊” 保存回放已计算的动态字段。每一项以完整文案定位旧值。
const choiceText: Readonly<Record<string, readonly HistoricalText[]>> = {
  "hamlet-next-quest:": [
    [
      "第 4 幕：最暗地牢任务随机抽 1 张（不是 2 选 1）——＊；本任务取消最终战的 ＊ 形态",
      "第 4 幕：最暗地牢任务随机抽 1 张（不是 2 选 1）——＊；本任务取消最终战的 ＊ 形态（§14.7.3 / R-192）",
    ],
    ["仅剩一张已接通＊级任务：确认出征", "仅剩一张已接通＊级任务：确认出征（R33、R-037）"],
    [
      "选择下一任务：抽到的两张中保留一张，另一张永久移出",
      "选择下一任务：抽到的两张中保留一张，另一张永久移出（R33、R-037）",
    ],
    [
      "当前幕普通任务已完成：出征 Face the Threat!（不抽任务卡）",
      "当前幕普通任务已完成：出征 Face the Threat!（spec §14.1 / R30；不抽任务卡）",
    ],
  ],
  "dungeon-rest:": [
    [
      "挖掘点免费休息8点：共同分配或每人2点，不消耗柴火",
      "挖掘点免费休息8点：共同分配或每人2点，不消耗柴火（R36）",
    ],
    [
      "分配休息点：剩余 ＊ / ＊，分配完成后恢复并弃柴火",
      "分配休息点：剩余 ＊ / ＊，分配完成后恢复并弃柴火（R15）",
    ],
    ["全员是否同意休息？", "全员是否同意休息（R15）？"],
  ],
  "dungeon-backtrack:": [
    ["原路返回：不掷探索骰，每名英雄压力 +1", "原路返回：不掷探索骰，每名英雄压力 +1（R14）"],
  ],
  "dungeon-trinket:": [
    [
      "＊ 卡面未核实：可弃新卡或保留此停点等待复核",
      "＊ 卡面未核实（R-048）：可弃新卡或保留此停点等待复核",
    ],
  ],
  "dungeon-room-curio-draw:": [
    ["抽卡前决定是否使用 Torch 忽略负面效果", "抽卡前决定是否使用 Torch 忽略负面效果（R14–15）"],
  ],
  "dungeon-room-curio-hero:": [
    ["选择处理已揭示房间 Curio 的英雄", "选择处理已揭示房间 Curio 的英雄（R15）"],
  ],
  "dungeon-exit:": [
    [
      "离开地牢需要全员同意；按已完成目标结算",
      "离开地牢需要全员同意；按已完成目标结算，任务 XP 与回村接口尚未接线（R14）",
    ],
  ],
  "dungeon-die:": [["＊：选择自己的探索骰结算先后", "＊：选择自己的探索骰结算先后（R14）"]],
  "dungeon-fundraiser:": [
    [
      "Fundraiser：可捐献任意不超过余额的整数金币。每 20 金币得 1 XP，最多 3 XP。0 金币表示不捐献。",
      "Fundraiser：可捐献任意不超过余额的整数金币。每 20 金币得 1 XP，最多 3 XP。0 金币表示不捐献（R-216）。",
    ],
  ],
  "dungeon-trap-hero:": [
    [
      "Trap ＊：选择尚未分配的英雄，每人总计 ＊ 点",
      "Trap ＊：选择尚未分配的英雄，每人总计 ＊ 点（R15）",
    ],
  ],
  "dungeon-trap-split:": [
    [
      "＊：自行分配总计 ＊ 点，Tool 不能抵消",
      "＊：自行分配总计 ＊ 点，Tool 不能抵消（R15、R-045）",
    ],
  ],
  "dungeon-lost-shipment:": [
    [
      "Lost Shipment：掷骰前取消第＊颗常规补给（共＊颗）",
      "Lost Shipment：掷骰前取消第＊颗常规补给（共＊颗，R-087）",
    ],
  ],
  "hamlet-feast:": [
    [
      "The Feast：＊可完全恢复压力或移除全部伤口，或放弃",
      "The Feast：＊可完全恢复压力或移除全部伤口，或放弃（卡面p10、R-086）",
    ],
  ],
  "hamlet-guild:": [
    [
      "公会：还可升级＊项（英雄4 XP+2金 / 技能2 XP+1金，含未装备拥有技能）",
      "公会：还可升级＊项（英雄4 XP+2金 / 技能2 XP+1金，含未装备拥有技能；R34）",
    ],
  ],
  "hamlet-nomad:equip:": [
    [
      "游商购买已付款：选择装备、转交或弃置，不重复收费",
      "游商购买已付款：选择装备、转交或弃置，不重复收费（R26）",
    ],
  ],
  "hamlet-nomad:shop:": [
    [
      "游商马车＊：可先出售一件已装备饰品，再购买一件陈列品",
      "游商马车＊：可先出售一件已装备饰品，再购买一件陈列品（R33、R-078）",
    ],
  ],
  "hamlet-stances:": [
    [
      "拟定姿态（进攻→防御→远程→支援）：＊。请玩家协商当日剩余行动顺序",
      "拟定姿态（进攻→防御→远程→支援）：＊。请玩家协商当日剩余行动顺序（R-093）",
    ],
  ],
  "replacement:": [["驿站：选择替补英雄", "驿站：选择替补英雄（R31/R33）"]],
  "weald-oak-refill:": [["烧树轮末补怪：选择挤占落点", "烧树轮末补怪：选择挤占落点（R-034）"]],
};

const roomText: readonly HistoricalText[] = [
  [
    "＊ 板块已获批；下一步从完整 Common + Ruins 怪物牌堆抽牌，再校验并进入房间战斗。房间未清理，未发奖励。",
    "＊ 板块已获批；下一步从完整 Common + Ruins 怪物牌堆抽牌，再校验并进入房间战斗（R10、R15–17）。房间未清理，未发奖励。",
  ],
  [
    "＊ 为任务旁置房间；下一步从怪物牌堆抽牌并进入守卫战。房间未清理。",
    "＊ 为任务旁置房间；下一步从怪物牌堆抽牌并进入守卫战（R15）。房间未清理。",
  ],
  [
    "＊：最暗房间几何与战斗部署待审核；已记录原牌，不改抽遗迹房间",
    "＊：最暗房间几何与战斗部署待审核；已记录原牌，不改抽遗迹房间（R-048）",
  ],
];

const deploymentText: readonly HistoricalText[] = [
  [
    "＊已从 26 张最暗牌堆抽 ＊ 张（＊）；可 deployDarkestOrdinaryEncounter 后 startBattle；占位 areaId 非获批板块；battleReady: false，Room Tile 几何未获批，不可用 startDungeonBattle。部署顺序已记录；不重抽，房间未清理，未发奖励。",
    "＊已从 26 张最暗牌堆抽 ＊ 张（＊）；可 deployDarkestOrdinaryEncounter 后 startBattle；占位 areaId 非获批板块；battleReady: false，Room Tile 几何未获批，不可用 startDungeonBattle（R-048）。部署顺序已记录；不重抽，房间未清理，未发奖励。",
  ],
  [
    "Rising Threat：Curio 房守卫战包含 1 只 II 级怪（＊）；其余位按本层池补满四姿态，不重抽。",
    "Rising Threat：Curio 房守卫战包含 1 只 II 级怪（＊，R-197）；其余位按本层池补满四姿态，不重抽。",
  ],
  [
    "＊任务指定已部署＊ ＊；按已批字段检查后入场。不洗牌、不填满四姿态、不推断额外生成（QUEST p＊）。",
    "＊任务指定已部署＊ ＊；按已批字段检查后入场。不洗牌、不填满四姿态、不推断额外生成（QUEST p＊、R-142）。",
  ],
  [
    "已部署 II 级 Crone（任务例外，不进 I 级 14 实体池）并由 Weald+Common I 级牌堆补满；战斗字段已核准。",
    "已部署 II 级 Crone（任务例外，不进 I 级 14 实体池）并由 Weald+Common I 级牌堆补满；战斗字段已核准（R-244、R-247、R-253）。",
  ],
  [
    "任务指定真实组件已部署；按本任务池补满／三只独立遭遇，战后复用",
    "任务指定真实组件已部署；按本任务池补满／三只独立遭遇，战后复用（R-265）",
  ],
];

const curioText: readonly HistoricalText[] = [
  ["Curio完整资料或牌池守恒无效，保持已抽卡", "Curio完整资料或牌池守恒无效（R-048），保持已抽卡"],
  ["金币 / 压力 / 行序数据无效", "金币 / 压力 / 行序数据无效（R-048）"],
  [
    "Curio需要完整怪癖 / 疾病资料（35 / 11张），奖惩接口缺资料",
    "Curio需要完整怪癖 / 疾病资料（35 / 11张），奖惩接口缺资料（R-048）",
  ],
  [
    "Curio状态需要获批完整英雄抗性 / 免疫，尚未结算本卡",
    "Curio状态需要获批完整英雄抗性 / 免疫（R21、R-048），尚未结算本卡",
  ],
  [
    "饰品奖励缺完整当前等级牌堆，或地牢与饰品池等级不一致",
    "饰品奖励缺完整当前等级牌堆，或地牢与饰品池等级不一致（R35、R-048）",
  ],
  ["Curio补给池缺失或实例无效，未开始本卡", "Curio补给池缺失或实例无效（R12、R-048），未开始本卡"],
  [
    "Curio补给池已满、缺失或实例无效；保留已完成行，未掷奖励骰",
    "Curio补给池已满、缺失或实例无效（R12、R-048）；保留已完成行，未掷奖励骰",
  ],
];

const battleEventText: readonly HistoricalText[] = [
  [
    "Healing Waters：英雄在本面获批泉水区结束回合治疗＊",
    "Healing Waters：英雄在本面获批泉水区结束回合治疗＊（R-065）",
  ],
  [
    "免疫本次疾病；保留已有疾病，不抽牌或推进RNG",
    "免疫本次疾病；保留已有疾病，不抽牌或推进RNG（R21、R-081）",
  ],
  [
    "疾病已抽取；重复感染替换旧病并获得负面怪癖",
    "疾病已抽取；重复感染替换旧病并获得负面怪癖（R26–27）",
  ],
  [
    "Collector Room：指定区域布置 ＊ 个宝箱（有限堆抽空即止）",
    "Collector Room：指定区域布置 ＊ 个宝箱（R39；有限堆按 R-047 抽空即止）",
  ],
];

const wealdTileHolds = [
  "Weald 房间身份无效",
  "对应 Weald 板块几何尚未获批",
  "Weald 房间身份与已记录板块不一致",
  "几何或部署尚未获批，不可参战",
  "仍有未解析部署标记",
] as const;

const tileHoldTails = ["；保留此牌，不能替换房间。", "；旁置房间不能替换"] as const;
const deploymentTail =
  "；已 deployDarkestOrdinaryEncounter，等待 startBattle（battleReady: false）";

function record(value: unknown): Record<string, unknown> | undefined {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : undefined;
}

function compile([current, previous]: HistoricalText) {
  const escape = (part: string) => part.replace(/[.*+?^$(){}|[\]\\]/g, "\\$&");
  const pattern = new RegExp("^" + current.split("＊").map(escape).join("(.*?)") + "$", "u");
  return { pattern, parts: previous.split("＊") };
}

function previousText(value: string, versions: readonly ReturnType<typeof compile>[]) {
  for (const { pattern, parts } of versions) {
    const match = pattern.exec(value);
    if (match && match[0] === value)
      return parts.map((part, i) => (i ? match[i] : "") + part).join("");
  }
  return undefined;
}

const choices = Object.entries(choiceText).map(([prefix, versions]) => ({
  prefix,
  versions: versions.map(compile),
}));
const rooms = roomText.map(compile);
const deployments = deploymentText.map(compile);
const curios = curioText.map(compile);
const battleEvents = battleEventText.map(compile);

function upgradeText(
  old: unknown,
  replayed: unknown,
  key: string,
  readPrevious: (value: string) => string | undefined,
  equal: Equal,
): unknown {
  const current = record(replayed);
  const text = current?.[key];
  if (typeof text !== "string") return old;
  const previous = readPrevious(text);
  return previous !== undefined && equal(old, { ...current, [key]: previous }) ? replayed : old;
}

export function upgradeLegacyDungeonChoice(old: unknown, replayed: unknown, equal: Equal): unknown {
  const id = record(replayed)?.id;
  if (typeof id !== "string") return old;
  const versions = choices.find(({ prefix }) => id.startsWith(prefix))?.versions;
  return versions
    ? upgradeText(old, replayed, "prompt", (value) => previousText(value, versions), equal)
    : old;
}

function previousDeployment(value: string): string | undefined {
  if (!value.endsWith(deploymentTail)) return previousText(value, deployments);
  const previous = previousText(value.slice(0, -deploymentTail.length), deployments);
  return previous === undefined ? undefined : previous + deploymentTail;
}

function previousRoom(value: string): string | undefined {
  const tail = tileHoldTails.find((suffix) => value.endsWith(suffix));
  if (!tail) return previousText(value, rooms) ?? previousDeployment(value);
  const reason = value.slice(0, -tail.length);
  const inner = wealdTileHolds.some((hold) => reason.endsWith(hold)) ? "（R-048）" : "";
  const outer = tail === tileHoldTails[1] ? "（R-048）" : "";
  return inner || outer ? reason + inner + tail + outer : undefined;
}

export function upgradeLegacyRoomStop(old: unknown, replayed: unknown, equal: Equal): unknown {
  return upgradeText(old, replayed, "blockedReason", previousRoom, equal);
}

export function upgradeLegacyDeploymentStop(
  old: unknown,
  replayed: unknown,
  equal: Equal,
): unknown {
  return upgradeText(old, replayed, "blockedReason", previousDeployment, equal);
}

export function upgradeLegacyCurioBlock(old: unknown, replayed: unknown, equal: Equal): unknown {
  return upgradeText(old, replayed, "blockedReason", (value) => previousText(value, curios), equal);
}

export function upgradeLegacySuspendedBattleEvents(
  old: unknown,
  replayed: unknown,
  equal: Equal,
): unknown {
  if (!Array.isArray(old) || !Array.isArray(replayed) || old.length !== replayed.length) return old;
  return old.map((event, i) =>
    upgradeText(event, replayed[i], "message", (value) => previousText(value, battleEvents), equal),
  );
}
