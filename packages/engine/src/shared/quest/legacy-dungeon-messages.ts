type Equal = (a: unknown, b: unknown) => boolean;
type HistoricalText = readonly [current: string, previous: string];

// “＊” 保存回放已计算的动态字段。每一项以完整文案定位旧值。
const choiceText: Readonly<Record<string, readonly HistoricalText[]>> = {
  "death-trinket:": [
    ["英雄死亡：由存活队友接收饰品或弃置", "英雄死亡：由存活队友接收饰品或弃置（R31）"],
  ],
  "pool-rebirth:": [
    [
      "重生池：本次清场仅一次机会，可全队各承受压力+4复活一名英雄进入驿站；放弃也结束机会",
      "重生池：本次清场仅一次机会，可全队各承受压力+4复活一名英雄进入驿站；放弃也结束机会（R-150/R-151）",
    ],
  ],
  "weald-summon:": [
    ["召唤区域已满：选择角色与最近可用区域", "召唤区域已满：选择角色与最近可用区域（R-034）"],
  ],
  "monster-displace:": [
    ["选择一名角色及其有空间的相邻区域", "选择一名角色及其有空间的相邻区域（R-060）"],
    [
      "选择一名非攻击目标角色及其有空间的相邻区域",
      "选择一名非攻击目标角色及其有空间的相邻区域（R-060）",
    ],
    ["选择一只 Small 及其有空间的相邻区域", "选择一只 Small 及其有空间的相邻区域（R24）"],
  ],
  "shuffle-reduction:": [
    [
      "＊ · Balanced：是否将本次区域与姿态位移各减少 1？",
      "＊ · Balanced：是否将本次区域与姿态位移各减少 1？（R27）",
    ],
  ],
  "small-displace:": [
    [
      "结束回合：选择一只 Small 移到有空间的相邻区域",
      "结束回合：选择一只 Small 移到有空间的相邻区域（R24）",
    ],
  ],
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
  [
    "疾病 / 怪癖需要完整官方目录，身份、页码或数值无效",
    "疾病 / 怪癖需要完整官方目录，身份、页码或数值无效（R26–28、R-048）",
  ],
  ["英雄怪癖未知或超过三张", "英雄怪癖未知或超过三张（R26）"],
  ["疾病堆耗尽，未擅自洗回弃牌", "疾病堆耗尽，未擅自洗回弃牌（R32）"],
  ["负面怪癖堆耗尽，未洗回弃牌", "负面怪癖堆耗尽，未洗回弃牌（R32）"],
  ["必须选择该英雄已有的正面怪癖", "必须选择该英雄已有的正面怪癖（R26）"],
  ["正面怪癖堆耗尽，未洗回弃牌", "正面怪癖堆耗尽，未洗回弃牌（R32）"],
  [
    "需要完整核心盒 38 张饰品，不能只留已核实子集",
    "需要完整核心盒 38 张饰品，不能只留已核实子集（R-048）",
  ],
  [
    "饰品需要完整等级牌堆及获批身份，不能修改概率",
    "饰品需要完整等级牌堆及获批身份，不能修改概率（R-048）",
  ],
  [
    "饰品持有者、英雄等级、装备复核或容量无效",
    "饰品持有者、英雄等级、装备复核或容量无效（R26、R-048）",
  ],
  ["饰品牌堆仅按相邻等级向上切换", "饰品牌堆仅按相邻等级向上切换（R35）"],
  [
    "须先清空游商陈列与待选饰品，才能切换地牢饰品等级",
    "须先清空游商陈列与待选饰品，才能切换地牢饰品等级（R35）",
  ],
  [
    "已装备的上一级饰品缺失或未核实，不能切换地牢饰品等级",
    "已装备的上一级饰品缺失或未核实，不能切换地牢饰品等级（R-048）",
  ],
  ["饰品牌堆耗尽，未擅自洗回弃牌", "饰品牌堆耗尽，未擅自洗回弃牌（R32）"],
  ["饰品牌堆耗尽，未擅自洗回弃牌", "饰品牌堆耗尽，未擅自洗回弃牌（R32）"],
  ["持有饰品缺少原等级牌堆，未弃置", "持有饰品缺少原等级牌堆，未弃置（R26/R31）"],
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
    "死者疾病/怪癖/美德/苦难立即洗回对应堆；保留存活者持牌，不转怪癖",
    "死者疾病/怪癖/美德/苦难立即洗回对应堆；保留存活者持牌，不转怪癖（R31、R-091）",
  ],
  ["战役死亡名单：＊；本战役不可再选", "战役死亡名单：＊；本战役不可再选（R31）"],
  ["＊弃置 ＊，正面装备 ＊；未消耗行动或RNG", "＊弃置 ＊，正面装备 ＊；未消耗行动或RNG（R26/R31）"],
  ["＊正面装备 ＊；未消耗行动或RNG", "＊正面装备 ＊；未消耗行动或RNG（R26/R31）"],
  ["弃置死者饰品 ＊；未消耗行动或RNG", "弃置死者饰品 ＊；未消耗行动或RNG（R26/R31）"],
  [
    "＊换装＊个技能槽；未装备的拥有技能保留永久等级，饰品槽容量仍为HL=＊",
    "＊换装＊个技能槽；未装备的拥有技能保留永久等级，饰品槽容量仍为HL=＊（R11/R32、R-051）",
  ],
  [
    "Eldritch Power：怪物在 ＊ 结束回合，＊ 受到 ＊ 点伤害",
    "Eldritch Power：怪物在 ＊ 结束回合，＊ 受到 ＊ 点伤害（R-158）",
  ],
  [
    "Eldritch Vault：花 2 行动，开始处理 ＊ 张 III 级饰品",
    "Eldritch Vault：花 2 行动，开始处理 ＊ 张 III 级饰品（R-156）",
  ],
  ["Evil Eye：获得＊怪癖 ＊", "Evil Eye：获得＊怪癖 ＊（R26、R-160）"],
  ["Evil Gaze：英雄免疫本次疾病", "Evil Gaze：英雄免疫本次疾病（R-081、R-229）"],
  ["Evil Gaze：已在怪癖结算后抽取疾病", "Evil Gaze：已在怪癖结算后抽取疾病（R-229）"],
  ["Evil Eye：花2行动摧毁眼睛", "Evil Eye：花2行动摧毁眼睛（R-160/170）"],
  [
    "升华大厅：支付2行动，先完整结算压力+＊",
    "升华大厅：支付2行动，先完整结算压力+＊（R-069、R-154）",
  ],
  [
    "升华大厅：＊；旧卡永久移出，已有伤口、疾病及状态保留",
    "升华大厅：＊；旧卡永久移出，已有伤口、疾病及状态保留（R29/R34、R-154/155）",
  ],
  [
    "Hide and Heal：花1行动，先结算压力 +＊及追加伤口／死门／意志",
    "Hide and Heal：花1行动，先结算压力 +＊及追加伤口／死门／意志（R-069）",
  ],
  [
    "Hide and Heal：存活，移除全部＊伤口；不应用Infirm／Fast Healer",
    "Hide and Heal：存活，移除全部＊伤口；不应用Infirm／Fast Healer（R-073）",
  ],
  [
    "Invoking Abyss：轮末红星有怪物，压力 +＊",
    "Invoking Abyss：轮末红星有怪物，压力 +＊（R-065/069）",
  ],
  [
    "Feeling the Presence：负面怪癖＊个，单次压力 +＊",
    "Feeling the Presence：负面怪癖＊个，单次压力 +＊（R-069）",
  ],
  ["Unholy Aura：Old Abbey自动治疗已阻止", "Unholy Aura：Old Abbey自动治疗已阻止（R-067）"],
  [
    "Feeling the Presence：存活英雄按HL ＊ × 正面怪癖＊个治疗，恢复修正一次",
    "Feeling the Presence：存活英雄按HL ＊ × 正面怪癖＊个治疗，恢复修正一次（R-069）",
  ],
  [
    "Unholy Aura：Pool of Rebirth自动治疗已阻止",
    "Unholy Aura：Pool of Rebirth自动治疗已阻止（R-067）",
  ],
  [
    "Spiked Pit：伤害3，存活后施加Bleed 1·3t",
    "Spiked Pit：伤害3，存活后施加Bleed 1·3t（R-071/072）",
  ],
  [
    "Circle of Power：怪物在本区结束回合治疗＊",
    "Circle of Power：怪物在本区结束回合治疗＊（R-065/067）",
  ],
  [
    "Teleporters：英雄穿过橙星区 ＊ 压力 +＊",
    "Teleporters：英雄穿过橙星区 ＊ 压力 +＊（R-159；Q-145）",
  ],
  [
    "Rite of the Chosen：全体存活怪物治疗5，不超过Life",
    "Rite of the Chosen：全体存活怪物治疗5，不超过Life（R-161/171）",
  ],
  ["Rite of the Chosen：先结算压力+＊", "Rite of the Chosen：先结算压力+＊（R-036）"],
  [
    "Rite of the Chosen：自身负面怪癖＊个，单次压力+＊",
    "Rite of the Chosen：自身负面怪癖＊个，单次压力+＊（R-171）",
  ],
  [
    "Rite of the Chosen：＊ 个负面怪癖，共承受 ＊ 个伤口",
    "Rite of the Chosen：＊ 个负面怪癖，共承受 ＊ 个伤口（R-036）",
  ],
  [
    "重生池：已放弃本次机会，离开重返不会重新开启",
    "重生池：已放弃本次机会，离开重返不会重新开启（R-150）",
  ],
  [
    "重生池：已完成压力支付与复活，英雄进入驿站，本次机会已消耗",
    "重生池：已完成压力支付与复活，英雄进入驿站，本次机会已消耗（R-147–151）",
  ],
  ["Weald 召唤：姿态轨已满，召唤无效", "Weald 召唤：姿态轨已满，召唤无效（R31）"],
  [
    "Weald 召唤：＊ → ＊ / ＊，先攻洗入当前牌堆",
    "Weald 召唤：＊ → ＊ / ＊，先攻洗入当前牌堆（R31、R-034）",
  ],
  [
    "Abyssal Puff：真菌被摧毁，房内所有怪物增益 ＊t",
    "Abyssal Puff：真菌被摧毁，房内所有怪物增益 ＊t（R-234、R-236、W-04）",
  ],
  [
    "Abyssal Puff：真菌被摧毁，房内所有怪物两项增益 ＊t",
    "Abyssal Puff：真菌被摧毁，房内所有怪物两项增益 ＊t（R-234、R-236、W-04）",
  ],
  [
    "Clearing：随机移除宝箱 ＊，归还本次地牢可用池",
    "Clearing：随机移除宝箱 ＊，归还本次地牢可用池（R-260）",
  ],
  [
    "Infected Oak：花费 1 行动与 1 枚 Potion 消毒橡树",
    "Infected Oak：花费 1 行动与 1 枚 Potion 消毒橡树（R-245）",
  ],
  [
    "Poisonous Roots：英雄结束回合受到腐蚀 ＊·＊t",
    "Poisonous Roots：英雄结束回合受到腐蚀 ＊·＊t（R-245、R-234）",
  ],
  ["Ours!：拾取宝箱，房内怪物增益 ＊t", "Ours!：拾取宝箱，房内怪物增益 ＊t（R-234、R-238）"],
  [
    "Ours!：拾取宝箱，房内怪物减益 1t、增益 2t",
    "Ours!：拾取宝箱，房内怪物减益 1t、增益 2t（R-234、R-238）",
  ],
  [
    "Precious：D 区怪物结束回合，其他怪物分别获得两项增益 ＊t",
    "Precious：D 区怪物结束回合，其他怪物分别获得两项增益 ＊t（R-234、R-237）",
  ],
  [
    "Toxic Mushrooms：未命中目标所在星区所有英雄腐蚀 1·＊t",
    "Toxic Mushrooms：未命中目标所在星区所有英雄腐蚀 1·＊t（R-234、R-239）",
  ],
  ["Unprepared!：战斗开始时所有英雄减益 ＊t", "Unprepared!：战斗开始时所有英雄减益 ＊t（R-234）"],
  ["Staring Eyes：英雄结束回合压力 +2", "Staring Eyes：英雄结束回合压力 +2（R-160）"],
  ["Staring Eyes：英雄结束回合压力 +3", "Staring Eyes：英雄结束回合压力 +3（R-229）"],
  [
    "Pool of Rebirth：负面怪癖＊个，单次压力 +＊",
    "Pool of Rebirth：负面怪癖＊个，单次压力 +＊（R-146）",
  ],
  [
    "Pool of Rebirth：存活英雄按负面怪癖＊个 × ＊治疗，恢复修正一次",
    "Pool of Rebirth：存活英雄按负面怪癖＊个 × ＊治疗，恢复修正一次（R-146）",
  ],
  [
    "Stygian Pool of Rebirth：负面怪癖＊个，单次压力 +＊",
    "Pool of Rebirth：负面怪癖＊个，单次压力 +＊（R-227）",
  ],
  [
    "Stygian Pool of Rebirth：存活英雄按负面怪癖＊个 × ＊治疗，恢复修正一次",
    "Pool of Rebirth：存活英雄按负面怪癖＊个 × ＊治疗，恢复修正一次（R-227）",
  ],
  ["Unholy Aura：英雄结束回合承受 ＊ 个伤口", "Unholy Aura：英雄结束回合承受 ＊ 个伤口（R-227）"],
  ["Collect All：姿态对应区域未核实", "Collect All：姿态对应区域未核实（R-048）"],
  [
    "Collect All：挤占没有最近可用区域；不能改放召唤物",
    "Collect All：挤占没有最近可用区域（R-034）；不能改放召唤物",
  ],
  [
    "Collector Room 三宝箱缺少已核实的区域绑定",
    "Collector Room 三宝箱缺少已核实的区域绑定（R39、R-168、R-175）",
  ],
  ["Collector 宝箱布置与当前房间身份不符", "Collector 宝箱布置与当前房间身份不符（R-048）"],
  [
    "Collector 宝箱已布置或与房间标记冲突，不能覆盖 / 重抽",
    "Collector 宝箱已布置或与房间标记冲突，不能覆盖 / 重抽（R-047、R-048）",
  ],
  [
    "Heart of Darkness已击败，最终战全部形态完成：战役胜利",
    "Heart of Darkness已击败，最终战全部形态完成：战役胜利（R9、R41）",
  ],
  [
    "当前形态已击败，战斗暂停等待下一形态部署；不休息、不恢复、不重排姿态",
    "当前形态已击败，战斗暂停等待下一形态部署；不休息、不恢复、不重排姿态（R36、R-035）",
  ],
  [
    "Prophet Room 缺少完整八组 d10 区域绑定",
    "Prophet Room 缺少完整八组 d10 区域绑定（R38、R-048；生产部署须R-173完整绑定）",
  ],
  [
    "Prophet Room d10 印刷标记缺失、重复或未知",
    "Prophet Room d10 印刷标记缺失、重复或未知（R-048）",
  ],
  ["Prophet Room d10 引用未绑定的战斗区域", "Prophet Room d10 引用未绑定的战斗区域（R-048）"],
  ["Prophet d10 绑定与当前房间身份不符", "Prophet d10 绑定与当前房间身份不符（R-048）"],
  ["Boss 威胁压力导致死亡，等待英雄替换", "Boss 威胁压力导致死亡，等待英雄替换（R9）"],
  [
    "最后村庄阶段：固定准备4天，不抽村庄事件；按日进行看守人与英雄行动",
    "最后村庄阶段：固定准备4天，不抽村庄事件；按日进行看守人与英雄行动（R36）",
  ],
  [
    "最终战出征：临时技能已装备，游商陈列已洗回；等待掷补给，不进入探索",
    "最终战出征：临时技能已装备，游商陈列已洗回；等待掷补给，不进入探索（R33/R34/R36）",
  ],
  ["补给超额：丢弃 ＊", "补给超额：丢弃 ＊（R-266）"],
  ["Unholy Aura：被动治疗已阻止", "Unholy Aura：被动治疗已阻止（R-067）"],
  ["官方疾病 / 怪癖被动伤口与死门已结算", "官方疾病 / 怪癖被动伤口与死门已结算（R26–29）"],
  ["同次状态施加的疾病追加伤口已合并结算", "同次状态施加的疾病追加伤口已合并结算（R-063、R29）"],
  ["Bulimic 弃掉另一 Food，弃置不算消耗 Food", "Bulimic 弃掉另一 Food（R27），弃置不算消耗 Food"],
  ["疾病 / 怪癖触发：＊", "疾病 / 怪癖触发：＊（R26–28）"],
  ["已有美德 / 苦难，压力到 10，心脏病死亡", "已有美德 / 苦难，压力到 10，心脏病死亡（R28）"],
  ["首次意志检定，抽取美德 / 苦难后压力归零", "首次意志检定，抽取美德 / 苦难后压力归零（R28）"],
  ["Unholy Aura：意志治疗已阻止", "Unholy Aura：意志治疗已阻止（R-067）"],
  [
    "Ancestor’s Glory：英雄结束回合，移除腐蚀、流血、减益、眩晕和标记",
    "Ancestor’s Glory：英雄结束回合，移除腐蚀、流血、减益、眩晕和标记（R-036）",
  ],
  [
    "Shrieker II忽略补给：跳过补给骰与Wild，移除宝箱并消耗一个行动",
    "Shrieker II忽略补给：跳过补给骰与Wild，移除宝箱并消耗一个行动（R-270）",
  ],
  ["Lost Supplies：第＊颗补给骰", "Lost Supplies：第＊颗补给骰（R-264）"],
  [
    "Shrieker II忽略Camper’s Helmet补给，跳过补给骰与Wild",
    "Shrieker II忽略Camper’s Helmet补给，跳过补给骰与Wild（R-270）",
  ],
  ["＊：使用＊并翻面", "＊：使用＊并翻面（R26）"],
  [
    "Damage Stone：受到伤害时承受2伤口并翻回正面",
    "Damage Stone：受到伤害时承受2伤口并翻回正面（R26）",
  ],
  ["英雄技能已对空区域使用，计为成功", "英雄技能已对空区域使用，计为成功（R-025）"],
  ["Fortunate Armlet：压力 +＊，翻回正面", "Fortunate Armlet：压力 +＊，翻回正面（R26）"],
  ["当前区域禁止治疗", "当前区域禁止治疗（R-067）"],
  ["饰品治疗", "饰品治疗（R26、R29）"],
  ["：结算并翻面", "：结算并翻面（R26）"],
  ["Unholy Aura：技能附带治疗已阻止", "Unholy Aura：技能附带治疗已阻止（R-067）"],
  ["Bad Gambler：掷出 10，技能效果前结算伤口", "Bad Gambler：掷出 10，技能效果前结算伤口（R26）"],
  [
    "光照被动结清后，同区存活英雄结算暴击减压",
    "光照被动结清后，同区存活英雄结算暴击减压（R20、R-031）",
  ],
  ["怪物纯自身状态技能已生效；不掷攻击骰", "怪物纯自身状态技能已生效；不掷攻击骰（R19–20/R24）"],
  [
    "Closest / Furthest 没有有限距离英雄，原地跳过剩余回合",
    "Closest / Furthest 没有有限距离英雄，原地跳过剩余回合（R-023 补充）",
  ],
  [
    "几何出手位置完全不可达，原地跳过剩余回合",
    "几何出手位置完全不可达，原地跳过剩余回合（R-023 补充）",
  ],
  [
    "原攻击目标死亡且无合法重选目标，跳过剩余怪物回合",
    "原攻击目标死亡且无合法重选目标，跳过剩余怪物回合（R26）",
  ],
  ["＊ → ＊：已结算友方治疗/增益，无攻击骰", "＊ → ＊：已结算友方治疗/增益，无攻击骰（R20/R24）"],
  ["Balanced：＊", "Balanced：＊（R27）"],
  [
    "＊：免疫目标 Shuffle；技能的自身位移仍会结算",
    "＊：免疫目标Shuffle（R21、R-065/067、R-081）；自身效果仍按R20",
  ],
  ["状态施加的疾病追加伤口已合并", "状态施加的疾病追加伤口已合并（R-063）"],
  ["结束回合挤出 Small：＊ → ＊", "结束回合挤出 Small：＊ → ＊（R24）"],
  ["Critical Stone：使用＊并翻面", "Critical Stone：使用＊并翻面（R26）"],
  ["Eldritch Vault：使用房间承受压力 +＊", "Eldritch Vault：使用房间承受压力 +＊（Q-141）"],
  ["＊：支付2行动和压力 +＊", "＊：支付2行动和压力 +＊（R-036）"],
  [
    "Loot the Chest：从完整饰品牌堆抽1张，本场已使用",
    "Loot the Chest：从完整饰品牌堆抽1张，本场已使用（R-036）",
  ],
  [
    "Loot the Chest：花2行动，从完整饰品牌堆抽1张；本场已使用",
    "Loot the Chest：花2行动，从完整饰品牌堆抽1张；本场已使用（R-065）",
  ],
  [
    "Eldritch Vault 饰品处置完成；装备正置，不自动使用能力或翻面",
    "Eldritch Vault 饰品处置完成；装备正置，不自动使用能力或翻面（R26）",
  ],
  [
    "饰品获得选择完成；新装备正置，不自动使用能力或翻面",
    "饰品获得选择完成；新装备正置，不自动使用能力或翻面（R26）",
  ],
  ["Eldritch Vault：＊ 装备饰品，压力 +2", "Eldritch Vault：＊ 装备饰品，压力 +2（R-156）"],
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

const trinketChoiceText: readonly HistoricalText[] = [
  ["选择本次施加状态适用的饰品", "选择本次施加状态适用的饰品（R26、R21）"],
  ["先替换正面怪癖，再选择是否弃掉新疾病", "先按R27替换正面怪癖，再选择是否弃掉新疾病"],
  [
    "已获得疾病 ＊：Book of Constitution 可立即弃掉新疾病",
    "已获得疾病 ＊：Book of Constitution 可立即弃掉新疾病（R-130）",
  ],
];
const trinketChoices = trinketChoiceText.map(compile);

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
  const current = record(replayed);
  if (!current || typeof current.id !== "string") return old;
  const { id } = current;
  if (id.startsWith("trinket|") && typeof current.prompt === "string") {
    const prompt = previousText(current.prompt, trinketChoices);
    if (prompt === undefined) return old;
    const options =
      id.endsWith(":disease") && Array.isArray(current.options)
        ? current.options.map((item) => {
            const option = record(item);
            return option?.id === "trinket:p016" &&
              option.label === "弃掉新疾病并翻面；保留此前替换与获得的负面怪癖"
              ? { ...option, label: "弃掉新疾病并翻面；不撤销R27的替换和负面怪癖" }
              : item;
          })
        : current.options;
    return equal(old, { ...current, prompt, options }) ? replayed : old;
  }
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
