# 核心盒房间与 Boss 房几何审阅汇总（2026-11）

由 Phase 5 的 16 份单房几何审阅记录归并而成。

---

<!-- 来源：docs/phases/phase5/phase5-ancestor-room-geometry-review-2026-11-03.md -->

## Ancestor Room 几何审核稿

状态：Kyries已回复“核对通过”；Q-148解决为R-165。已录入获批几何，最终战及Boss运行时准入另行核实，保持不可参战。依据 R-001、R-048，核心规则 R16–18、R25。基线 main `609c0b2b`（#559）。

来源：本机私有印刷缓存 `DD_COREBOX_TILES_BACK.pdf` p14，最暗地牢编号12；配套 `02_DD_CARDS_COREBOX/DD_EN_COREBOX_CARDS_63x88_rooms_FRONT.pdf` p25，`room:p025`。已目视完整板块与房间卡，不混用 FRONT p14 的 Mammoth Cyst Room。美术只留本机缓存。

### 获批区域、部署

按位置定位：A/B/C为上排；D为左侧内折区，E为中央大区，F为中右横区；G为中左横区，H为右下内折区；I/J/K为底部左、中、右区。折形区保持一个区域，不按插画拆分。

| 区域 | 位置                      | 容量 | 地形   | 部署 / 标记            |
| ---- | ------------------------- | ---: | ------ | ---------------------- |
| A    | 顶部左侧折区              |    3 | normal | 怪物Ranged             |
| B    | 顶部中央向右下延伸的折区  |    4 | normal | 怪物Defensive          |
| C    | 右上纵区                  |    2 | normal | 英雄Support            |
| D    | 左侧内折区，上方位于A下方 |    3 | normal | 无                     |
| E    | 中央方形大区              |    3 | normal | 怪物Aggressive         |
| F    | 中部右侧横区              |    3 | normal | 无                     |
| G    | 中部左侧横区，位于D下方   |    3 | normal | 无                     |
| H    | 右下内折区，位于F下方     |    3 | normal | 无                     |
| I    | 左下纵区                  |    2 | normal | 英雄Defensive          |
| J    | 底部中央折区              |    4 | normal | 怪物Support            |
| K    | 底部右侧折区              |    3 | normal | 英雄Ranged、Aggressive |

共11区；容量序列3、4、2、3、3、3、3、3、2、4、3。均未见高低地山形标记，无宝箱、星标或其它特殊交互标记。

### 获批连接

- 可通行无向边18条：A-B、A-D、B-C、B-E、B-F、C-F、D-E、D-G、E-F、E-G、E-H、F-H、G-I、G-J、H-J、H-K、I-J、J-K。
- 仅角点2组：B-D、E-J。
- 接壤但有墙 / 阻挡：无。
- 左侧黑色大块、上部中央黑色竖框、下部中央黑色横框、右侧黑色竖框均不是区域，不跨越补边。
- D-E有共享边：D右下折角在E左上方；不能因上方黑色竖框把D-E整体判成阻挡。
- H-J有一段短共享边：下部中央黑色横框右下角下方，J右侧与H左侧接壤；H-J不列为仅角点。
- E-J只在中央区左下角接触；下部中央黑色横框隔开其余边，不补通路。

### 配套房间卡

ROOMS FRONT p25为 Ancestor Room（BOSS），目视未见额外效果文字。本次只记录图面，不据此批准最终战形态切换、召唤、战斗开局或先攻处理。

### 确认与入库

Q-148已解决：Kyries确认本稿全部图面事实，含D-E及H-J共享边、E-J仅角点。已按R-165录入独立schema与规范化数据；Boss准入另行核实。

验证：已目视完整板块及配套room卡；本次仅录入几何数据，不改引擎或UI；规范化64文件221测、build、本次变动文件ESLint/Prettier及diff检查通过。全仓typecheck（含数据包引擎依赖检查）与lint仍被main既有Vault/饰品类型及两处prefer-const错误阻断；全量单元/场景及既有smoke交CI验证，不声明全量通过。当前21面几何获批、13面可参战。

---

<!-- 来源：docs/phases/phase5/phase5-collector-room-geometry-review-2026-11-03.md -->

## Collector Room 几何审核稿

状态：Kyries回复“核对通过”；Q-151解决为R-168。录入获批几何，保持usable=false，Boss准入另行核实。依据R-001、R-048、R-021，核心规则R16–18、R25。

来源：本机私有印刷缓存DD_COREBOX_TILES_BACK.pdf p7，遗迹编号12；配套DD_EN_COREBOX_CARDS_63x88_rooms_FRONT.pdf p12，room:p012。已目视完整板块与房间卡，美术不入库。

### 获批区域

板块正向看图：A为上方偏左孤柱，B为右上更高的孤柱；C中央大区，D在C右上侧，E在C左下侧；F在E下方；G在C下方偏右；H在G右侧。

| 区域 | 位置                          | 容量 | 地形 | 部署 / 标记              |
| ---- | ----------------------------- | ---: | ---- | ------------------------ |
| A    | 上方偏左突出区                |    2 | 普通 | 怪物Support              |
| B    | 右上突出长区                  |    3 | 普通 | 英雄Ranged、Defensive    |
| C    | 中央大区                      |    3 | 普通 | 怪物Aggressive           |
| D    | 中央右上侧小区                |    2 | 普通 | 无                       |
| E    | 中央左下侧区                  |    2 | 普通 | 怪物Ranged               |
| F    | 左下区，E下方                 |    2 | 普通 | 宝箱标记×3，各带白色叹号 |
| G    | 底部中央区，与F之间有黑色空隙 |    2 | 普通 | 怪物Defensive            |
| H    | 右下横向大区                  |    3 | 普通 | 英雄Support、Aggressive  |

共8区，容量2、3、3、2、2、2、2、3；均未见高低地山形标记或星标。

### 获批连接

- 共享边7条：A-C、B-D、C-D、C-E、C-G、E-F、G-H。
- 仅角点3组：B-C、C-F、C-H。
- 接壤但有额外墙 / 阻挡：未见。
- A与B之间、F与G之间、D与H之间均有黑色空区，不补边。
- C右侧上段与D共享边，下段邻接黑色缺口；C-H仅在右下角相触。
- C底边只有右侧一段与G相接；左侧下方是黑色空隙，F-G不相连。

### 配套房间卡与边界

ROOMS FRONT p12为12—Collector Room（BOSS），目视未见额外效果文字。F有三个独立宝箱标记，数量不合并；白色叹号仅描述外观，不据此推定特殊奖励规则。Boss准入、宝箱交互及奖励运行时另行核实。

验证：规范化67文件234测通过（单worker、20000ms上限），覆盖容量、共享边与角点、八姿态、三宝箱和叹号逐个缺失拒绝、来源漂移与确定性再生；build、变动代码ESLint/Prettier及diff检查通过。数据包typecheck仍被既有Vault/饰品引擎类型错误阻断；全仓既有lint错误及前轮全量场景超时未解决，不声明全仓质量闸门通过。当前24面几何获批、13面usable。非阶段收尾，不新增Playwright路径。

---

<!-- 来源：docs/phases/phase5/phase5-eldritch-power-chamber-geometry-review-2026-11-03.md -->

## Eldritch Power Chamber 几何审核稿

状态：Kyries 已明确回复“审核结果通过”，Q-140 解决为 R-158；几何与效果来源入库，特殊效果运行时未接通，保持 `usable=false`、`runtimeReady=false`。依据 R-001、R-048、R-021，核心规则 R16–18、R25。基线 main `16e3685d`（#551）。

来源：本机私有印刷缓存 `DD_COREBOX_TILES_FRONT.pdf` p11，最暗地牢编号5；配套 `02_DD_CARDS_COREBOX/DD_EN_COREBOX_CARDS_63x88_rooms_FRONT.pdf` p18，`room:p018`。已目视完整板块与房间卡，不混用 BACK p11。

标字图：`D:\ddbg-web\.cache\eldritch-power-chamber-labelled-review.png`。图片只留本机私有缓存，不提交。

### 区域、部署和宝箱候选

| 区域 | 位置         | 容量 | 地形   | 部署 / 标记                 | 宝箱数量 |
| ---- | ------------ | ---: | ------ | --------------------------- | -------: |
| A    | 左上         |    2 | normal | 怪物 Ranged                 |        2 |
| B    | 上方中央横区 |    3 | normal | 无                          |        0 |
| C    | 右上圆盘大区 |    4 | normal | 英雄 Support / Ranged；橙星 |        0 |
| D    | 左侧长竖区   |    3 | normal | 无                          |        0 |
| E    | 中央折角横区 |    3 | normal | 怪物 Aggressive / Defensive |        0 |
| F    | 右侧长竖区   |    4 | normal | 怪物 Support                |        0 |
| G    | 左下折角区   |    4 | normal | 英雄 Defensive / Aggressive |        0 |
| H    | 右下横区     |    3 | normal | 无                          |        0 |

共8区；容量序列2、3、4、3、3、4、4、3。未见高地白框或低地图示，圆盘插画不另拆区域；红色背景不据此命名为低地。两个独立宝箱均在A。

### 连接候选

- 可通行无向边11条：A-B、A-D、B-C、B-E、C-E、C-F、D-E、D-G、E-F、F-H、G-H。
- 仅角点接触2组（不通行）：A-E、B-D。
- 接壤但有墙 / 阻挡：候选为无。
- 中央黑色方形空区不是区域；E不直接接G/H，D不直接接F/H。C与E共享竖边，C与F共享横边，E与F共享竖边，均不是仅角点接触。

### 特殊区域与卡文来源

ROOMS FRONT p18卡文分为两句：怪物需要移动至射程距离时，总是朝橙星区域移动；若一名怪物在橙星区域结束其回合，每名英雄受到5点伤害。卡面伤害图标 `8d4bbe5e11` 已在词典确认，不能误读成压力。

候选橙星区域为C。原文中的移动限制为“need to move into range distance”，不外推为所有移动或强制位移均朝C；结束回合条件以单个怪物为主体，不擅自改成整轮触发一次。伤害范围、减免和路径选择等运行时边界另按获批规则处理，本稿仅确认图面和卡文对应。

### 确认与入库

- Q-140 已解决：Kyries 已确认A–H容量、普通地形、双方四姿态部署、11条通路、两组仅角点、A的两个宝箱及C橙星与room卡文对应。
- 已录入独立schema、规范化JSON与来源/几何漂移校验；完整特殊效果运行时未接通前不开放参战。

验证：已目视完整tile、配套room卡及标字图；本次录入生产几何与卡文来源，不改引擎或UI。规范化57文件192测通过，覆盖确定性再生及来源、部署、连接、宝箱与星标漂移拒绝；全仓typecheck、lint、build通过。本地全量3024测中3022项通过、两条既有引擎场景超过5000ms；两文件以单worker、20000ms上限单独复查，9项全部通过。当前25张具名房间中14张几何获批、11张可参战。非阶段收尾，不新增Playwright路径。

最终验证：[PR #552](https://github.com/Alpaca-go/ddbg-web/pull/552) 固定代码 `48fbe446aee8d0e59beabd57cf40a7feb2327173` 的 [CI](https://github.com/Alpaca-go/ddbg-web/actions/runs/41574035806) 全部通过：typecheck、lint、全量单元/场景测试、build、印刷管线Python测试与Playwright smoke均成功。后续提交仅补文档验证记录。

---

<!-- 来源：docs/phases/phase5/phase5-eldritch-vault-geometry-review-2026-11-03.md -->

## Eldritch Vault 几何审核稿

状态：Kyries已回复“通过”，Q-138解决为R-156。以下图面候选已获批，独立schema与规范化JSON已入库，`geometryVerified=true`；饰品交互未接通，保持`usable=false`、`runtimeReady=false`。依据 R-001、R-048 与核心规则 R16–18、R25；不外推其它面。

来源：本机私有印刷缓存 `DD_COREBOX_TILES_FRONT.pdf` p10（最暗地牢3）；配套 `02_DD_CARDS_COREBOX/DD_EN_COREBOX_CARDS_63x88_rooms_FRONT.pdf` p16，`room:p016`。已目视对照完整板块与房间卡，两者布局匹配。旧流程中查看的 FRONT p9 是最暗地牢1，不是本面；不采用其布局。

标字图：`D:\ddbg-web\.cache\eldritch-vault-labelled-review.png`。字母仅作区域定位，不遮原容量、地形与姿态图标。图像只留本地，不提交。

### 区域、容量、地形与部署候选

| 区域 | 位置 / 轮廓      | 容量 | 地形   | 部署 / 标记     |
| ---- | ---------------- | ---: | ------ | --------------- |
| A    | 左上外侧L形区    |    4 | normal | 英雄 Support    |
| B    | 左上内侧白框长区 |    2 | high   | 怪物 Defensive  |
| C    | 右上外侧L形区    |    4 | normal | 英雄 Aggressive |
| D    | 右上内侧白框长区 |    2 | high   | 怪物 Ranged     |
| E    | 中央白框方区     |    2 | high   | 绿色星标        |
| F    | 左下外侧L形区    |    4 | normal | 英雄 Defensive  |
| G    | 左下内侧白框长区 |    2 | high   | 怪物 Support    |
| H    | 右下内侧白框长区 |    2 | high   | 怪物 Aggressive |
| I    | 右下外侧L形区    |    4 | normal | 英雄 Ranged     |

宝箱：候选为无。中央箱体是背景画，未见独立宝箱部署图标；需确认不把画面箱体当宝箱。

### 连接候选

- 可通行无向边8条：A-B、B-E、C-D、D-E、E-G、E-H、F-G、H-I。
- 仅角点接触：候选为无。
- 接壤但被墙阻断：候选为无；白色边框按高地区边界解读，不额外推定墙。
- 顶部、底部中央竖向黑区及左右中段横向黑区均不是区域；不补 A-C、F-I、A-F、C-I 等捷径。中央E只接四个内侧高地区。

### 绿色星标对应卡文

ROOMS FRONT p16：

> A Hero can spend 2 actions here and draw one Level 3 Trinket per Hero in play. Equipping one of those Trinkets causes {icon:df38279161} +2.

词典 `df38279161` 已确认为 Stress（压力）。候选对应：E区英雄可花费2行动，按在场英雄人数各抽一张III级饰品；装备其中一张导致压力+2。本次仅绑定来源和图面，不自行补充共享、分配、重复使用、装备时机或清场后的使用流程。

### 待确认

- Q-138已解决：A–I 的容量、地形、英雄/怪物姿态部署、8条通路、无角点/阻挡/宝箱，以及E区绿色星标与上述卡文对应均获批准。
- 已入库独立schema、规范化JSON和针对性校验；特殊效果运行时未完整实现前保持 `usable=false`、`runtimeReady=false`。

验证：原图、配套卡、字母标注已目视检查；规范化55文件184测通过，覆盖确定性再生、不修改来源、容量/部署/边/效果来源漂移拒绝，以及不可提前开放参战。当前25张具名房间中12张几何获批、11张可用，尚缺13张几何。未修改引擎或UI入口，非阶段收尾，不新增Playwright路径。全仓检查结果另补。

本机检查：Node24.21.0/pnpm12.9.1下新增4测、全仓typecheck、lint、build通过。最初全量误用系统Node24.20.0，391文件3016测中3014通过，Warm Up自然I级前缀存档与task-sources旧目录快照各一条超过默认5秒；不记为全量通过。并发任务结束后，用Node24.21.0单worker复跑这两个文件7/7通过，未改默认超时或测试断言。[PR #550](https://github.com/Alpaca-go/ddbg-web/pull/550)；固定代码`95f84e25ee21f7b6092716eef1fc43bb555bdee7`的[CI](https://github.com/Alpaca-go/ddbg-web/actions/runs/41562863651)已全部通过：全仓typecheck、lint、全量测试、build和Playwright smoke均成功。后续提交仅补本文档验证记录。

---

<!-- 来源：docs/phases/phase5/phase5-evil-eye-geometry-review-2026-11-03.md -->

## Evil Eye 几何审核稿

状态：Kyries 已明确回复“核对通过”，Q-143 解决为 R-160；已录入几何与卡文来源，特殊效果运行时未接通，保持 `usable=false`、`runtimeReady=false`。依据 R-001、R-048、R-021，核心规则 R16–18、R25。基线 main `1c42a061`（#554）。

来源：本机私有印刷缓存 `DD_COREBOX_TILES_FRONT.pdf` p12，最暗地牢编号7；配套 `02_DD_CARDS_COREBOX/DD_EN_COREBOX_CARDS_63x88_rooms_FRONT.pdf` p20，`room:p020`。已目视完整板块与房间卡，不混用 BACK p12。

标字图：`D:\ddbg-web\.cache\evil-eye-labelled-review.png`。蓝底白字 A–I 是本稿区域定位；橙星中原有黑字 A/B 是印刷效果类型，两者不同。图片只留本机私有缓存，不提交。

### 区域、部署和宝箱候选

| 区域 | 位置         | 容量 | 地形   | 部署 / 标记    | 宝箱数量 |
| ---- | ------------ | ---: | ------ | -------------- | -------: |
| A    | 左上         |    2 | normal | 印刷 B 橙星    |        1 |
| B    | 上方中央     |    3 | normal | 无             |        0 |
| C    | 右上凸出大区 |    4 | normal | 怪物全部四姿态 |        0 |
| D    | 左侧中部     |    2 | normal | 印刷 B 橙星    |        0 |
| E    | 中央眼睛大区 |    3 | normal | 印刷 A 橙星    |        0 |
| F    | 右侧中部     |    3 | normal | 无             |        0 |
| G    | 左下凸出大区 |    4 | normal | 英雄全部四姿态 |        0 |
| H    | 下方中央     |    4 | normal | 印刷 B 橙星    |        0 |
| I    | 右下         |    2 | normal | 印刷 B 橙星    |        1 |

共9区；容量序列2、3、4、2、3、3、4、4、2。均候选普通地形；未见高地白框或低地图示，不据红色背景或眼睛插画认定地形。中央瞳孔不另拆区域或增加墙。宝箱A/I各一个。

### 连接候选

- 可通行无向边12条：A-B、A-D、B-C、B-E、C-F、D-E、D-G、E-F、E-H、F-I、G-H、H-I。
- 仅角点接触8组（不通行）：A-E、B-D、B-F、C-E、D-H、E-G、E-I、F-H。
- 接壤但有墙 / 阻挡：候选为无。
- 右上C与左下G各自凸出板块外形，但不影响相邻边。黑色外部空白不编区域；不补跨空白通路。

### 两类橙星与room卡文对应

#### 印刷 A · Evil Gaze → 区域 E

英雄在此结束其回合，获得一个负面怪癖。一名英雄可在此花费2行动摧毁眼睛，获得一个正面怪癖，且所有英雄压力−5。

保留卡文的角色范围：正面怪癖给执行交互的英雄，压力−5给所有英雄。摧毁后效果是否移除、重复交互和怪癖抽取/替换等运行时边界，本次不另行裁定。

#### 印刷 B · Staring Eyes → 区域 A、D、H、I

英雄在这些区域结束其回合，承受压力+2。不能因区域定位字母B而错误绑定上方中央B区。

两段卡文保存在 `room:p020.printedLines` 最后六行；压力图标 `9d58d3d431` 已在词典确认。逐面确认图面与卡文对应后方可入库；完整特殊效果运行时未接通前不开放参战。

### 确认与入库

- Q-143 已解决：Kyries 已确认9区容量、普通地形、英雄四姿态G/怪物四姿态C、12条通路、8组仅角点、无额外阻挡、A/I宝箱，以及E的印刷A星标和A/D/H/I的印刷B星标。
- 已录入独立schema、规范化JSON与来源/几何漂移校验。

验证：已目视完整tile、配套room卡及标字图；本次录入几何与卡文来源，不改引擎或UI。规范化59文件201测通过，build及本次变动文件ESLint/Prettier通过。全仓typecheck（含数据包对引擎依赖检查）及lint仍被main的#553既有Vault/饰品类型与prefer-const错误阻断，本次未修改这些引擎文件。质量闸门未全通过，PR保持草稿；全量单元/场景和既有smoke交CI验证。当前16面几何获批、13面可参战；非阶段收尾，不新增Playwright路径。

---

<!-- 来源：docs/phases/phase5/phase5-fanatic-room-geometry-review-2026-11-03.md -->

## Fanatic Room 几何审核稿

状态：Kyries回复“核对通过”；Q-152解决为R-169。录入获批几何，保持usable=false，Boss准入另行核实。依据R-001、R-048、R-021，核心规则R16–18、R25。

来源：本机私有印刷缓存DD_COREBOX_TILES_FRONT.pdf p7，遗迹编号13；配套DD_EN_COREBOX_CARDS_63x88_rooms_FRONT.pdf p13，room:p013。已目视完整板块与房间卡，美术不入库。不混用FRONT p8的编号星标板块。

### 获批区域

板块正向看图：上排A/B/C，中排D/E/F，下排G/H/I；B比A/C向下突出；D/F各绕过一个上方内侧黑色缺口，保持各自一个折区。

| 区域 | 位置                           | 容量 | 地形               | 部署 / 标记               |
| ---- | ------------------------------ | ---: | ------------------ | ------------------------- |
| A    | 左上横区                       |    3 | 普通               | 英雄Defensive             |
| B    | 顶部中央向下突出区，篝火插画   |    3 | 高地（有山形标记） | 怪物Aggressive、Defensive |
| C    | 右上横区                       |    3 | 普通               | 英雄Support               |
| D    | 中部左侧折区，绕过内侧黑色缺口 |    4 | 普通               | 无                        |
| E    | 中央区，囚笼插画               |    3 | 普通               | 怪物Ranged、Support       |
| F    | 中部右侧折区，绕过内侧黑色缺口 |    4 | 普通               | 无                        |
| G    | 左下                           |    3 | 普通               | 无                        |
| H    | 底部中央                       |    3 | 普通               | 英雄Ranged、Aggressive    |
| I    | 右下                           |    3 | 普通               | 无                        |

共9区，容量3、3、3、4、3、4、3、3、3。未见宝箱、星标或编号标记。B的篝火与E的囚笼插画不另拆区域，也不据此命名运行时效果。

### 获批连接

- 共享边12条：A-B、A-D、B-C、B-E、C-F、D-E、D-G、E-F、E-H、F-I、G-H、H-I。
- 仅角点6组：B-D、B-F、D-H、E-G、E-I、F-H。
- 接壤但有额外墙 / 阻挡：未见。
- A右下方、C左下方两个黑色缺口不是区域，不跨越补边；A-E、C-E不相连，也不列为仅角点。
- B-D及B-F只在B底部左右角相触；D/F的折形边界保持完整，不拆分上下区。
- D/E/G/H、E/F/H/I两处为四区交点，对角只记角点。

### 配套房间卡与边界

ROOMS FRONT p13为13—Fanatic Room（BOSS），目视未见额外效果文字。仅核对图面；Fanatic/Pyre、囚笼、Boss部署与参战准入另行核实，不从插画推定触发、伤害或目标区域。

验收：R-169获批数据已入库；新增测试验证九区容量、B高地、八姿态、12条共享边、6组角点、A-E/C-E不得补边、来源与图标漂移拒绝，并核验25张Room唯一覆盖、八张Boss仍不可用。专项两文件8测（含Vault临时字段回收回归）、规范化再生8测通过；全仓typecheck、build及既有首页/升华大厅两条Playwright冒烟通过。先前Vault/饰品类型及prefer-const阻塞已在独立提交修复。完整测试运行结果在合入PR与Grok交接文档记录；不把专项通过写成完整战役验收。当前25面几何获批、13面usable。

---

<!-- 来源：docs/phases/phase5/phase5-hall-of-ascension-geometry-review-2026-11-02.md -->

## Hall of Ascension 几何核对与入库

2026-11-03进展：R-154/155已补充费用、重复使用与新增空槽裁定，完整升级交互已接通；本面usable=true、runtimeReady=true。下文为几何入库时的历史验收，当前运行时与最终检查见[升级交互交付](./phase5-hall-of-ascension-runtime-2026-11-03.md)。

状态：Kyries 已逐项确认，L 容量修正为3；Q-134 已解决，记为 R-153。几何与卡文来源入库，usable=false。基线 main `24bb6467`（#547）。

来源：当前版 `DD_COREBOX_TILES_BACK.pdf` p9，印刷最暗编号2；配套 `DD_EN_COREBOX_CARDS_63x88_rooms_FRONT.pdf` p15，`room:p015`。已目视查看完整板块与房间卡的本机印刷缓存。依据核心规则 R16–18、R25，R-021、R-048；印刷图只提供布局和卡文，不补规则。

标字预览：`D:\ddbg-web\.cache\hall-of-ascension-labelled-review.png`。字母仅定位，不遮容量或姿态图标；图片不提交。

### 获批区域与部署

| 区域 | 位置           | 容量 | 地形   | 部署 / 标记              |
| ---- | -------------- | ---: | ------ | ------------------------ |
| A    | 左上           |    2 | normal | 宝箱1                    |
| B    | 上中           |    2 | normal | 绿色星标，配套卡升级效果 |
| C    | 右上           |    2 | normal | 宝箱2                    |
| D    | 左侧中段长区   |    4 | normal | 无                       |
| E    | 中央上方白框区 |    2 | high   | 怪物 Ranged              |
| F    | 右侧第二格     |    2 | normal | 无                       |
| G    | 中央横带左半   |    2 | normal | 怪物 Defensive           |
| H    | 中央横带右半   |    2 | normal | 怪物 Aggressive          |
| I    | 右侧第三格     |    2 | normal | 无                       |
| J    | 左下           |    3 | normal | 英雄 Defensive / Support |
| K    | 下中白框区     |    2 | high   | 怪物 Support             |
| L    | 右下           |    3 | normal | 英雄 Aggressive / Ranged |

获批通行边（无向13条）：A-D、B-E、C-F、D-G、D-J、E-G、E-H、F-I、G-H、G-K、H-I、H-K、I-L。

获批仅角点（3组，不通行）：F-H、G-J、H-L。其余未列对不推定相邻。

黑色空区不作区域：A-B、B-C、D-E、E-F、J-K、K-L均不补通路。D-G、H-I是横带连接；E和K各自跨G/H两区，分别记录两条边。宝箱共3个（A一个、C两个）。

### 特殊效果来源与边界

ROOMS FRONT p15 的绿色星标卡文：英雄可在此花费2行动并承受压力+3，立即升级自身或一项技能。已按截图绑定到B区；不因红色地面推断低地或伤害。

本轮已确认并入库几何、部署、宝箱及B区与该段卡文的对应。升级适用等级、费用/限制、压力触发意志或死亡后的顺序、使用次数等运行时问题，后续按官方规则与既有裁定核对；本次不自行给答案。usable=false，区域runtimeReady=false；怪物准入与房间运行时不变。

Q-134 → R-153：Kyries确认除L容量改为3外其余正确，并提供绿色星标截图作为效果对应。仅批准本面，不外推其它房间。

验证：完整原图、配套卡与标字图均已目视检查。新增独立schema锁定本面，规范化核验BACK p9及ROOMS FRONT p15来源与效果行；测试覆盖L容量修正、宝箱数量、来源漂移拒绝与未开放参战。规范化相关54文件180测通过。当前目录11张获批几何、10张usable，25张具名房间尚缺几何14张。

最终检查：typecheck、全仓lint、build通过。首次默认并发全量出现存档场景失败后中止；限制maxWorkers=2完整复跑389文件/3003测全部通过（827秒），不把首次运行记为通过。无UI或可战入口变更，不新增Playwright路径。

---

<!-- 来源：docs/phases/phase5/phase5-mammoth-cyst-room-geometry-review-2026-11-03.md -->

## Mammoth Cyst Room 几何审核稿

状态：Kyries修正J/L容量为2并确认其余通过；Q-147解决为R-164。已录入几何，Boss运行时准入尚未核实，保持不可参战。依据 R-001、R-048，核心规则 R16–18、R25。基线 main `e3ca50a6`（#558）。

来源：本机私有印刷缓存 `DD_COREBOX_TILES_FRONT.pdf` p14，最暗地牢编号11；配套 `02_DD_CARDS_COREBOX/DD_EN_COREBOX_CARDS_63x88_rooms_FRONT.pdf` p24，`room:p024`。已目视完整板块与房间卡，不混用 BACK p14。美术只留本机缓存。

### 获批区域、部署

字母按位置定位：上排A/B/C，中排D/E/F；下半部G/H/I分别为左侧紫星区、中央大区、右侧紫星区；J/K/L分别为左下区、最底部横条、右下区。

| 区域 | 位置           | 容量 | 地形   | 部署 / 标记               |
| ---- | -------------- | ---: | ------ | ------------------------- |
| A    | 左上区         |    2 | normal | 紫星1–2                   |
| B    | 顶部中央大区   |    3 | normal | 紫星5–6                   |
| C    | 右上区         |    2 | normal | 紫星3–4                   |
| D    | 中部左侧纵区   |    3 | normal | 无                        |
| E    | 中央横区       |    4 | normal | 怪物Ranged、Support       |
| F    | 中部右侧纵区   |    3 | normal | 无                        |
| G    | 左侧下半部上区 |    2 | normal | 紫星7–8                   |
| H    | 下半部中央大区 |    5 | normal | 怪物Aggressive、Defensive |
| I    | 右侧下半部上区 |    2 | normal | 紫星9–10                  |
| J    | 左下纵区       |    2 | normal | 无                        |
| K    | 最底部横条     |    4 | normal | 英雄全部四姿态            |
| L    | 右下纵区       |    2 | normal | 无                        |

共12区；容量序列2、3、2、3、4、3、2、5、2、2、4、2。H的容量点为五个（两点、两点、单点），不默认按四人上限截断。均未见高低地山形标记，无宝箱。

### 获批连接

- 可通行无向边13条：A-D、B-E、C-F、D-E、D-G、E-F、E-H、F-I、G-J、H-K、I-L、J-K、K-L。
- 仅角点：无。
- 接壤但有墙 / 阻挡：无。
- A/B和B/C之间的上部黑色纵带不是区域，不补通路。H左右各有黑色纵带，G-H、H-I、H-J、H-L均不相连。
- D-H与F-H之间分别有黑带错位间隔，不列为仅角点；E-G、E-I也不补边。下部J/K、K/L在最底部有共享边。

### 紫星与配套房间卡

五个紫星位于A/B/C/G/I，按原图保留编号：A=1–2、C=3–4、B=5–6、G=7–8、I=9–10。定位字母与印刷数字分别记录。

ROOMS FRONT p24为 Mammoth Cyst Room（BOSS），目视未见额外效果文字。本次不自行给紫星命名运行时效果，也不推定编号的掷骰用途；Boss技能、召唤、传送落点与准入另行核实。

### 确认与入库

Q-147已解决：Kyries修正J/L容量为2，并确认其余全部通过；按R-164录入独立schema及规范化数据。紫星保存图面颜色和印刷编号，不命名未确认的效果。

验证：已目视完整板块及配套room卡；本次仅录入几何数据，不改引擎或UI；规范化63文件217测、build、本次变动文件ESLint/Prettier及diff检查通过。全仓typecheck（含数据包引擎依赖检查）与lint仍被main既有Vault/饰品类型及两处prefer-const错误阻断；全量单元/场景与既有smoke交CI验证，不声明全量通过。当前20面几何获批、13面可参战。

---

<!-- 来源：docs/phases/phase5/phase5-necromancer-room-geometry-review-2026-11-03.md -->

## Necromancer Room 几何审核稿

状态：Kyries修正E容量为3，其余审核通过；Q-149解决为R-166。录入获批几何，Boss运行时准入仍单独核实，保持usable=false。依据 R-001、R-048、R-021，核心规则 R16–18、R25。

来源：本机私有印刷缓存 DD_COREBOX_TILES_BACK.pdf p6，遗迹编号10；配套 DD_EN_COREBOX_CARDS_63x88_rooms_FRONT.pdf p10，room:p010。已目视完整板块与房间卡。美术只留私有缓存。

### 获批区域与部署

按板块正向看图，字母位置如下：顶部单独突出区A；中段从左到右B/C/D；C下方为E；下段从左到右F/G/H，G向底部突出。

| 区域 | 位置                     | 容量 | 地形               | 部署 / 标记                                |
| ---- | ------------------------ | ---: | ------------------ | ------------------------------------------ |
| A    | 顶部中央突出区，红毯上端 |    3 | 高地（有山形标记） | 怪物Aggressive                             |
| B    | 左侧上部长纵区           |    4 | 普通               | 无                                         |
| C    | 中央上区，红毯中段       |    3 | 普通               | 无                                         |
| D    | 右侧上部长纵区           |    4 | 普通               | 无                                         |
| E    | 中央下区，红毯末端       |    3 | 普通               | 无                                         |
| F    | 左下区                   |    2 | 普通               | 无                                         |
| G    | 底部中央突出大区         |    4 | 普通               | 英雄Aggressive、Defensive、Ranged、Support |
| H    | 右下区                   |    2 | 普通               | 无                                         |

共8区，容量序列3、4、3、4、3、2、4、2。未见宝箱、星标、怪物其余三姿态标记或额外部署文字；不据此为缺失姿态补默认区域。

### 待核对连接

- 共享边11条：A-C、B-C、B-E、B-F、C-D、C-E、D-E、D-H、E-G、F-G、G-H。
- 仅角点6组：A-B、A-D、B-G、D-G、E-F、E-H。
- 接壤但有额外墙 / 阻挡：未见。
- 顶部A两侧、底部G两侧的外部黑色空区不是区域，不跨越补边。
- B/C/E与C/D/E交界为T形分界；B-E及D-E有共享边。
- B/E/F/G与D/E/G/H交界为四区交点；E-F、B-G、E-H、D-G仅角点。

### 配套房间卡

ROOMS FRONT p10为10—Necromancer Room（BOSS），目视未见额外效果文字。顶部怪物图标按图面仅记Aggressive，不据此批准Boss开局部署或运行时准入。

### 审核边界

Kyries确认E容量修正为3，其余审核通过。当前22面几何获批、13面usable；不补造怪物其余姿态，不在本次批准Boss开局或参战。

验证：规范化65文件225测通过（单worker、20000ms上限），覆盖E容量3、高地、五个已印刷姿态标记、来源与连接漂移拒绝及确定性再生；build、变动代码ESLint/Prettier及diff检查通过。全仓typecheck与lint仍有既有Vault/饰品类型及两处prefer-const错误；全量测试并行出现回放/全灭场景超时后中止，不声明全量通过。非阶段收尾，本次不新增Playwright路径。

---

<!-- 来源：docs/phases/phase5/phase5-pool-of-rebirth-geometry-review-2026-11-02.md -->

## Pool of Rebirth 正式几何与房间效果来源

基线：main `c5cdc1de`（#540）。Kyries 已明确回复“确认本面几何和部署”，记为 R-144；本面已入库，usable=false。

来源：当前版 `DD_COREBOX_TILES_FRONT.pdf` p9，印刷最暗编号1；raw `dungeon_tile:p009` front；配套卡 `room:p014` Pool of Rebirth。不是遗迹编号9，也不是QuestMap。已查看当前本地完整印刷PNG。依据R16/R17部署、R18容量、R25高地、R-021共享边界/角点/墙、R-048不自创几何。

本地标字预览：`D:\ddbg-web\.cache\pool-of-rebirth-labelled-review.png`。字母只定位区域，不改原图；图像不入库。

| 区域 | 图上位置     | 获批容量 | 获批地形 | 印刷部署/标记                                                                |
| ---- | ------------ | -------- | -------- | ---------------------------------------------------------------------------- |
| A    | 左上         | 2        | normal   | 英雄support                                                                  |
| B    | 上中         | 3        | normal   | 无                                                                           |
| C    | 右上         | 2        | normal   | 英雄ranged                                                                   |
| D    | 左侧第二格   | 2        | normal   | 无                                                                           |
| E    | 中左小方格   | 2        | normal   | 怪物aggressive                                                               |
| F    | 红色中央大区 | 6        | normal   | 星形图标4591aebebd，按R-145绑定ROOMS FRONT p14区域效果；不因红色地面推断低地 |
| G    | 右侧高台长格 | 2        | high     | 怪物ranged                                                                   |
| H    | 左侧第三格   | 3        | normal   | 无                                                                           |
| I    | 中下不规则格 | 3        | normal   | 怪物support                                                                  |
| J    | 左下         | 2        | normal   | 英雄defensive                                                                |
| K    | 下中         | 3        | normal   | 怪物defensive                                                                |
| L    | 右下         | 3        | normal   | 英雄aggressive                                                               |

获批可通行邻接（无向，14条）：A-D、B-C、B-F、C-G、D-E、D-H、E-F、F-G、F-H、F-I、H-J、I-K、I-L、K-L。

获批仅角点（9条，不可跨越）：A-E、B-E、B-G、C-F、D-F、E-H、F-J、F-K、G-I。

A-B、J-K、G-L由黑色空区隔开，不补通路。其它未列区域对不视为邻接。图上未见宝箱；不将中央红色地面解释为伤害区。部署：英雄A→L、D→J、R→C、S→A；怪物A→E、D→K、R→G、S→I。

本次仅将本面几何入库，保留usable=false；完整部署/移动/特殊区域运行时验收后再开放本面。其它最暗房间、Boss房、Pit Toss/Teleport及最终战几何不随本面批准。

后续R-145：Kyries提供截图确认TILES FRONT p9→ROOMS FRONT p14。星标按对应房间卡读取效果，不按颜色/形状套Damage或其它房间效果。F区按原文记录回合结束时的Stress与Heal效果；清场复活是独立整房特殊效果。全局词典不改，两段runtimeReady均保留false。

### 接线与验证

新增独立Pool of Rebirth schema，并按strictObject投影锁定整面，拒绝容量、邻接、部署、来源和usable漂移。room_tile_geometry生成目录由9面增至10面，可战面仍为9；不修改默认遗迹房间池。raw/parsed、词典、卡图和印刷资料未改动。规范化再生8测与几何相关4文件17测通过；质量检查结果见PR。

新增效果来源绑定校验：生成管线核对room:p014身份、当前FRONT文件、页码14和完整六行效果文字/图标签名。区域效果与整房清场复活分开保存，不在本次补充未经确认的结算顺序或复活状态。

最终验证：Node24.21.0/pnpm12.9.1，typecheck、lint、build通过。几何入库版本全量381文件/2951测通过；随后R-145效果来源绑定变更经全部data测试与三组相关引擎场景共64文件/267测通过，追加图标缺失拒绝5测通过。不将前一次全量结果表述为效果绑定后的单次全量运行结果。本轮无UI及可战准入变更，不增加Playwright路径。

---

<!-- 来源：docs/phases/phase5/phase5-prophet-room-geometry-review-2026-11-03.md -->

## Prophet Room 几何审核稿

状态：Kyries回复“审核通过”；Q-150解决为R-167。获批几何录入，保持usable=false，Boss准入另行核实。依据R-001、R-048、R-021，核心规则R16–18、R25。

来源：本机私有印刷缓存DD_COREBOX_TILES_FRONT.pdf p6，遗迹编号11；配套DD_EN_COREBOX_CARDS_63x88_rooms_FRONT.pdf p11，room:p011。已目视完整板块与房间卡，美术不入库。

### 获批区域

按正向看图：上排A/B/C；中段D/E/F；底部G/H，右下为外部黑色空区。A带左侧向下延伸的折角，F跨中段至右下；D底边低于E底边，H顶边高于G顶边。

| 区域 | 位置                       | 容量 | 地形 | 部署 / 标记                       |
| ---- | -------------------------- | ---: | ---- | --------------------------------- |
| A    | 左上折区，绕过内侧黑色缺口 |    4 | 普通 | 橙色标记1–2                       |
| B    | 顶部中央                   |    3 | 普通 | 橙色标记3                         |
| C    | 右上                       |    3 | 普通 | 英雄Aggressive；橙色标记4         |
| D    | 中部左区                   |    3 | 普通 | 英雄Support；橙色标记5            |
| E    | 中部中央                   |    3 | 普通 | 怪物Aggressive；橙色标记6         |
| F    | 中部右侧长区               |    4 | 普通 | 橙色标记7–8                       |
| G    | 左下                       |    3 | 普通 | 橙色标记9                         |
| H    | 底部中央，向上突出         |    3 | 普通 | 英雄Ranged、Defensive；橙色标记10 |

共8区，容量4、3、3、3、3、4、3、3；未见高低地标记、宝箱或其余怪物姿态标记，不补默认部署。

### 获批连接

- 共享边12条：A-B、A-D、B-C、B-E、C-F、D-E、D-G、D-H、E-F、E-H、F-H、G-H。
- 仅角点3组：A-E、B-F、C-E。
- A内侧黑色缺口不作为区域；A-E只在缺口右上端角点接触，B-D不补边。
- D右侧与H左侧有短共享边；F左侧与H右侧也有短共享边。
- 接壤但有额外墙 / 阻挡：未见。底部右侧为外部黑色空区。

### 配套房间卡

ROOMS FRONT p11为11—Prophet Room（BOSS），目视未见额外效果文字。橙色标记及1–10数字只记图面；不据此批准先知掷骰表、落石或Boss准入运行时。

验证：规范化66文件229测通过（单worker、20000ms上限），覆盖容量、D-H/F-H短共享边、角点、橙色编号及来源漂移拒绝、确定性再生与Boss入口拒绝；build、变动代码ESLint/Prettier及diff检查通过。数据包typecheck仍被既有Vault/饰品引擎类型错误阻断；全仓lint既有两处prefer-const错误、前轮全量场景超时未解决，本次不声明全仓质量闸门通过。当前23面几何获批、13面usable。非阶段收尾，不新增Playwright路径。

---

<!-- 来源：docs/phases/phase5/phase5-shuffling-horror-room-geometry-review-2026-11-03.md -->

## Shuffling Horror Room 几何审核稿

状态：Kyries 已回复“核对通过”，Q-146 解决为 R-163；已录入获批几何，Boss运行时准入尚未核实，保持不可参战。依据 R-001、R-048，核心规则 R16–18、R25。基线 main `2c2defa6`（#557）。

来源：本机私有印刷缓存 `DD_COREBOX_TILES_BACK.pdf` p13，最暗地牢编号10；配套 `02_DD_CARDS_COREBOX/DD_EN_COREBOX_CARDS_63x88_rooms_FRONT.pdf` p23，`room:p023`。已目视完整板块与房间卡，不混用 FRONT p13 的 Templars Room。美术只留本机缓存。

### 获批区域、部署

按从左到右、从上到下分为三排，A/B/C为上排，D/E/F为中排，G/H/I为下排。中央E下方黑色横带不编区域。

| 区域 | 位置         | 容量 | 地形   | 部署 / 标记               |
| ---- | ------------ | ---: | ------ | ------------------------- |
| A    | 左上白框纵区 |    2 | high   | 无                        |
| B    | 上方中央纵区 |    3 | normal | 英雄Support               |
| C    | 右上白框纵区 |    2 | high   | 怪物Support               |
| D    | 中部左侧区   |    3 | normal | 怪物Ranged                |
| E    | 中部中央横区 |    3 | normal | 无                        |
| F    | 中部右侧区   |    3 | normal | 无                        |
| G    | 左下区       |    3 | normal | 英雄Aggressive            |
| H    | 下方中央区   |    3 | normal | 怪物Aggressive、Defensive |
| I    | 右下区       |    3 | normal | 英雄Ranged、Defensive     |

共9区，容量序列2、3、2、3、3、3、3、3、3；仅A/C高地，均有白框及山形标记。无宝箱、无橙星或其它特殊交互标记，不按插画拆区。

### 获批连接

- 可通行无向边9条：A-D、B-E、C-F、D-E、D-G、E-F、F-I、G-H、H-I。未列出的区域对不补边。
- 仅角点4组：B-D、B-F、D-H、F-H。
- 接壤但有墙 / 阻挡：无；A/C白框只表示高地，不另判为墙。
- A与B、B与C之间各有黑色纵带，均不相连，也不记仅角点。中央E与下方H之间隔着黑色横带，不补E-H通路或仅角点。
- D-E及E-F的共享边只覆盖E所在高度；E下方黑色横带不属于E。D-H、F-H仅在下排顶角接触。

### 配套房间卡

ROOMS FRONT p23为 Shuffling Horror Room（BOSS）。目视房间卡未见额外效果文字；本次只记录图面，不据此宣告Boss技能、召唤或完整运行时已经接通。

### 确认与入库

Q-146 已解决：Kyries 已确认本稿全部图面事实；按R-163录入独立schema及规范化数据。Boss运行时准入单独核实。

验证：已目视完整板块及配套room卡。本次仅录入几何数据，不改引擎或UI；验证结果见PR。当前19面几何获批、13面可参战。

---

<!-- 来源：docs/phases/phase5/phase5-teleporters-geometry-review-2026-11-03.md -->

## Teleporters 几何审核稿

状态：Kyries 已明确回复“核对通过”，Q-142 解决为 R-159；已录入几何与房间卡文来源，传送运行时未接通，保持 `usable=false`、`runtimeReady=false`。依据 R-001、R-048、R-021，核心规则 R16–18、R25。基线 main `3cb4e40a`（#552）。

来源：本机私有印刷缓存 `DD_COREBOX_TILES_BACK.pdf` p11，最暗地牢编号6；配套 `02_DD_CARDS_COREBOX/DD_EN_COREBOX_CARDS_63x88_rooms_FRONT.pdf` p19，`room:p019`。已目视完整板块与房间卡，不混用 FRONT p11。

标字图：`D:\ddbg-web\.cache\teleporters-labelled-review.png`。字母不遮容量、姿态、宝箱或星标；图片只留本机私有缓存，不提交。

### 区域、部署和宝箱候选

| 区域 | 位置           | 容量 | 地形   | 部署 / 标记           | 宝箱数量 |
| ---- | -------------- | ---: | ------ | --------------------- | -------: |
| A    | 左上漩涡区     |    3 | normal | 怪物 Aggressive；橙星 |        0 |
| B    | 上方中央窄竖区 |    2 | normal | 英雄 Ranged           |        0 |
| C    | 右上漩涡区     |    3 | normal | 怪物 Support；橙星    |        1 |
| D    | 左侧中部区     |    2 | normal | 英雄 Defensive        |        0 |
| E    | 右侧中部区     |    2 | normal | 英雄 Support          |        0 |
| F    | 左下漩涡区     |    3 | normal | 怪物 Defensive；橙星  |        1 |
| G    | 下方中央窄竖区 |    2 | normal | 英雄 Aggressive       |        0 |
| H    | 右下漩涡区     |    3 | normal | 怪物 Ranged；橙星     |        0 |

共8区；容量序列3、2、3、2、2、3、2、3。均候选普通地形，未见高地白框或低地图示；红色背景不据此视为低地。两个宝箱分别在C、F。

### 实体连接候选

- 可通行无向边4条：A-D、B-C、E-H、F-G。
- 仅角点接触：无。
- 接壤但有墙 / 阻挡：候选为无。
- 黑色空白不是区域，也不补实体连接。实体布局分为A/D、B/C、E/H、F/G四组；A-B、D-F、G-H及C-E之间均隔黑色空带。

### 橙星区域与room卡文对应

四个橙星候选为A、C、F、H。ROOMS FRONT p19卡文分为两句：角色可在橙星区域之间移动和攻击；英雄穿过橙星区域承受压力+1。压力图标 `df38279161`，原始文本保留在 `room:p019.printedLines` 最后三行。

卡文对应的橙星区域对为A-C、A-F、A-H、C-F、C-H、F-H。这里仅列特殊效果的区域集合与对应关系，不将它们混成板块印刷的实体通路，也不据此补普通视线、距离或射程数值。

“moving through”保留为“穿过”；进入、离开、连续传送的压力触发次数及移动消耗等运行时细节，不由这次几何核图另行裁定。攻击传送与移动传送均保留卡文来源，完整运行时未接通前不开放参战。

### 确认与入库

- Q-142 已解决：Kyries 已确认A–H容量、普通地形、双方四姿态部署、4条实体通路、无仅角点/额外阻挡、C/F宝箱及A/C/F/H橙星与room卡文对应。
- 已录入独立schema、规范化JSON与来源/几何漂移校验。

验证：已目视完整tile、配套room卡及标字图；本次录入几何与卡文来源，不改引擎或UI。规范化58文件196测通过，build通过，本次变动文件ESLint通过。全仓typecheck（含数据包对引擎的依赖检查）、lint被基线main `90f9dcc5`（#553）既有错误阻断：`battle-eldritch-vault.ts`、`battle-eldritch-vault.test.ts`、`battle-trinket.ts`类型错误；后者和`trinket-acquisition.ts`有prefer-const错误，另有3个引擎文件格式问题。这些文件本次未改动。全量与smoke交CI验证；质量闸门未全通过，PR保持草稿。当前15面几何获批、13面可参战，非阶段收尾，不新增Playwright路径。

编号说明：main 的 Q-141 已用于 Eldritch Vault 饰品运行时问题，本面的临时 Q-141 顺延为 Q-142，不改原问题。

---

<!-- 来源：docs/phases/phase5/phase5-templars-room-geometry-review-2026-11-03.md -->

## Templars Room 几何审核稿

状态：Kyries 修正四处部署并确认“其他正确”；Q-145 解决为 R-162。已录入获批几何及卡文来源，Boss与尖刺运行时未接通，保持不可参战。依据 R-001、R-048，核心规则 R16–18、R25。基线 main `9963c5ed`（#556）。

来源：本机私有印刷缓存 `DD_COREBOX_TILES_FRONT.pdf` p13，最暗地牢编号9；配套 `02_DD_CARDS_COREBOX/DD_EN_COREBOX_CARDS_63x88_rooms_FRONT.pdf` p22，`room:p022`。已目视完整板块与房间卡。美术只留本机缓存。

### 获批区域

以下字母按原图位置定位，尖刺小框单列；未将小框并入外围区域。

| 区域 | 位置                     | 容量 | 部署 / 特殊标记           |
| ---- | ------------------------ | ---: | ------------------------- |
| A    | 左上折角区，围绕1–2小框  |    2 | 无                        |
| B    | 左上1–2尖刺小框          |    1 | 橙星1–2                   |
| C    | 顶部中央纵区             |    2 | 怪物Ranged、Support       |
| D    | 右上大区，围绕3–4小框    |    4 | 无                        |
| E    | 右上3–4尖刺小框          |    1 | 橙星3–4                   |
| F    | 中部左侧大区             |    4 | 英雄Support、Defensive    |
| G    | 中部中央横区             |    2 | 英雄Ranged                |
| H    | 中央偏下5–6尖刺小框      |    1 | 橙星5–6                   |
| I    | 中部右侧纵区             |    3 | 英雄Aggressive            |
| J    | 左下纵区，围绕7–8小框    |    4 | 无                        |
| K    | 左下7–8尖刺小框          |    1 | 橙星7–8                   |
| L    | 右下上层横区             |    4 | 无                        |
| M    | 右下下层区，围绕9–10小框 |    2 | 怪物Aggressive、Defensive |
| N    | 右下9–10尖刺小框         |    1 | 橙星9–10                  |

共14区；均普通地形，未见高低地山形标记；未见宝箱。尖刺框的粗黑边不自行推定为不可穿越墙。

### 获批连接

- 共享边：A-B、A-C、A-F、B-C、B-F、C-D、C-F、D-E、D-G、D-I、E-I、F-G、F-H、F-J、G-H、G-I、H-L、I-L、J-K、L-M、L-N、M-N。
- 仅角点：C-G、D-F、E-G、F-L。
- 中央H右侧黑色矩形、J右侧黑色纵带不是区域；H-I、J-L、J-M不补通路，也不记仅角点。
- 上述22条共享边、4组仅角点均随审核稿获批；无额外阻挡。

### 尖刺卡文

配套房间卡底部为 Spikes：Heroes〔Shuffle位移图标，8c4c3c2ec2〕or ending their move here take 5〔红色伤害图标〕and Bleed 3〔血滴图标〕3t。

对应B/E/H/K/N五个橙星尖刺区。数字1–2、3–4、5–6、7–8、9–10按印刷原样记录；本次不猜测其掷骰用途，不扩展 Templar Pit Toss 运行时。蓝色图标已由R-067确认是Shuffle（位移/Push·Pull），不翻译成普通移动；运行时触发边界另行核实。

### 确认与入库

Q-145 已解决：C为怪物Ranged/Support；G为英雄Ranged；I为英雄Aggressive；M为怪物Aggressive/Defensive。Kyries确认其余正确。已按R-162录入独立schema、规范化数据与来源/几何漂移测试，Boss运行时准入单独核实。

验证：已目视板块及配套卡；本次录入数据，不改引擎或UI；测试结果见PR。当前18面几何获批、13面可参战。

---

<!-- 来源：docs/phases/phase5/phase5-temple-of-the-chosen-geometry-review-2026-11-03.md -->

## Temple of the Chosen 几何审核稿

状态：Kyries 已明确回复“核对通过”，Q-144 解决为 R-161；已录入几何与卡文来源，特殊效果运行时未接通，保持 `usable=false`、`runtimeReady=false`。依据 R-001、R-048、R-021，核心规则 R16–18、R25。基线 main `a19b5c56`（#555）。

来源：本机私有印刷缓存 `DD_COREBOX_TILES_BACK.pdf` p12，最暗地牢编号8；配套 `02_DD_CARDS_COREBOX/DD_EN_COREBOX_CARDS_63x88_rooms_FRONT.pdf` p21，`room:p021`。已目视完整板块与房间卡，不混用 FRONT p12。

标字图：`D:\ddbg-web\.cache\temple-of-the-chosen-labelled-review.png`。蓝底白字A–H只作区域定位，不遮容量、姿态、宝箱、地形或橙星。图片只留本机私有缓存，不提交。

### 区域、部署和宝箱候选

| 区域 | 位置         | 容量 | 地形   | 部署 / 标记        | 宝箱数量 |
| ---- | ------------ | ---: | ------ | ------------------ | -------: |
| A    | 顶部白框大区 |    4 | high   | 怪物 Support；橙星 |        0 |
| B    | 左侧折角长区 |    4 | normal | 无                 |        0 |
| C    | 中央上部横区 |    3 | normal | 怪物 Ranged        |        0 |
| D    | 右侧折角长区 |    4 | normal | 无                 |        0 |
| E    | 中央下部区   |    3 | normal | 怪物 Aggressive    |        2 |
| F    | 左下横区     |    4 | normal | 英雄全部四姿态     |        0 |
| G    | 下方中央横区 |    4 | normal | 怪物 Defensive     |        0 |
| H    | 右下横区     |    3 | normal | 无                 |        0 |

共8区；容量序列4、4、3、4、3、4、4、3。仅A高地，白框与山形图标相互对应；A内插画不另拆区域。两个独立宝箱均在E。其余不据红色背景或石砖底图推定高低地。

### 连接候选

- 可通行无向边11条：A-B、A-C、A-D、B-C、B-F、C-D、C-E、D-H、E-G、F-G、G-H。
- 仅角点接触4组（不通行）：B-E、D-E、E-F、E-H。
- 接壤但有墙 / 阻挡：候选为无。A白框按高地边界，不额外记墙。
- E左右两条黑色空带不是区域，B-E与D-E均不补通路。B下部内侧在黑带左方，D下部内侧在黑带右方，因此B-G、D-G既不共享边，也不补仅角点。
- A横跨B/C/D上方，分别与三者共享边；A-B、A-D不是仅角点。E经C或G进出。

### 橙星区域与room卡文对应

候选橙星区域为A。ROOMS FRONT p21的Rite of the Chosen卡文：一名怪物在此结束其回合时，所有怪物治疗5；英雄承受压力+1，另按负面怪癖追加压力+1 / Negative Quirk。

卡文来源保存在 `room:p021.printedLines` 最后四行；治疗图标 `731f6665d0`、压力图标 `df38279161` / `9b00e692ba` 已在词典确认。负面怪癖在此是追加压力的计数条件，不是要求英雄获得新负面怪癖。

本稿确认A区与整段卡文对应；按每名英雄自身负面怪癖计数还是其它范围、治疗上限、回合结束触发顺序等运行时细节不在这次几何核图中另行裁定。完整特殊效果运行时未接通前不开放参战。

### 确认与入库

- Q-144 已解决：Kyries 已确认8区容量、仅A高地、英雄四姿态F、怪物Support A/Ranged C/Aggressive E/Defensive G、11条通路、4组仅角点、无额外阻挡、E两个宝箱及A橙星卡文对应。
- 已录入独立schema、规范化JSON与来源/几何漂移校验。

验证：已目视完整tile、配套room卡及标字图；本次录入几何与卡文来源，不改引擎或UI。规范化60文件205测通过，build及本次变动文件ESLint/Prettier和diff检查通过。全仓typecheck（含数据包对引擎依赖检查）及lint仍被main的#553既有Vault/饰品类型与prefer-const错误阻断，本次未修改这些引擎文件。质量闸门未全通过，PR保持草稿；全量单元/场景及既有smoke交CI验证。当前17面几何获批、13面可参战；非阶段收尾，不新增Playwright路径。

---

<!-- 来源：docs/phases/phase5/phase5-toxic-chamber-geometry-review-2026-11-03.md -->

## Toxic Chamber 几何审核稿

状态：Kyries已修正D/F怪物部署并确认其余正确，Q-139解决为R-157。几何与效果来源已入库；Toxic Vapors完整运行时未接通，保持`usable=false`、`runtimeReady=false`。依据R-001、R-048及核心规则R16–18、R25。基线main `abea6745`（#550）。

来源：本机私有印刷缓存 `DD_COREBOX_TILES_BACK.pdf` p10，最暗地牢编号4；配套 `02_DD_CARDS_COREBOX/DD_EN_COREBOX_CARDS_63x88_rooms_FRONT.pdf` p17，`room:p017`。已目视对照完整板块与房间卡布局。FRONT p10是Eldritch Vault，本面独立记录BACK，不混用。

标字图：`D:\ddbg-web\.cache\toxic-chamber-labelled-review.png`。字母只定位，不遮容量、地形、星标、宝箱或姿态图标。图像仅留本机私有缓存，不提交。

### 区域、部署和宝箱候选

| 区域 | 位置           | 容量 | 地形   | 部署 / 标记             | 宝箱数量 |
| ---- | -------------- | ---: | ------ | ----------------------- | -------: |
| A    | 左上           |    2 | normal | 橙色星标                |        0 |
| B    | 上方长横区     |    4 | normal | 橙色星标                |        2 |
| C    | 右上           |    2 | normal | 橙色星标                |        0 |
| D    | 左侧长竖区     |    4 | normal | 怪物Aggressive          |        0 |
| E    | 中央上半区     |    2 | normal | 橙色星标                |        2 |
| F    | 中央下半白框区 |    2 | high   | 怪物Ranged / Support    |        0 |
| G    | 右侧长竖区     |    4 | normal | 怪物Defensive           |        0 |
| H    | 左下           |    2 | normal | 英雄Support / Defensive |        0 |
| I    | 下方长横区     |    3 | normal | 无                      |        0 |
| J    | 右下           |    2 | normal | 英雄Ranged / Aggressive |        0 |

共10区；容量序列2、4、2、4、2、2、4、2、3、2。仅F高地；红色背景不据此视为低地。宝箱共4个，B与E各两个，保留独立数量。

### 连接候选

- 可通行无向边10条：A-B、A-D、B-C、C-G、D-H、E-F、F-I、G-J、H-I、I-J。
- 仅角点接触4组（不通行）：B-D、B-G、D-I、G-I。
- 接壤但被墙阻断：候选为无。F白框按高地边界记录，不附加墙。
- 中央黑色环形空带不是区域。B-E、D-E、D-F、E-G、F-G均不补通路。中央E仅接F；F向下接I，形成中央进出路线。

### 特殊区域与卡文来源

ROOMS FRONT p17的橙色星标卡文：

> Toxic Vapors: Heroes standing here suffer -3 Acc.

候选绑定A/B/C/E四区：站在这些区域的英雄Acc −3。卡文是“standing here”，不改写为回合结束扣属性、压力或伤害，不外推到没有星标的F。效果是否进入攻击数值、移动后即时恢复及其它边界，运行时另按获批规则实现；本次只确认图面和卡文对应。

### 确认与入库

- Q-139已解决：Kyries确认D为怪物Aggressive、F为怪物Ranged/Support，其余正确。上表已采用修正版。
- 已录入独立schema与规范化JSON，并补来源/容量/部署/连接/宝箱/星标漂移拒绝测试。

验证：已目视完整原图、配套room卡和标字图。Node24.21.0/pnpm12.9.1下规范化56文件188测通过，覆盖确定性再生、来源不变、修正后的D/F部署、独立四宝箱、四个橙星和不可提前开放参战；全仓typecheck、lint、build通过。生产数据只增加本面，不改引擎或UI；当前25张具名房间中13张几何获批、11张可参战，尚缺12张几何。非阶段收尾，不新增Playwright路径。全量单元/场景与smoke等待CI结果。

最终验证：[PR #551](https://github.com/Alpaca-go/ddbg-web/pull/551)的固定代码`a2c389adca40d35283877b0a48d459b8a498ef21`已在[CI](https://github.com/Alpaca-go/ddbg-web/actions/runs/41569490406)全部通过：全仓typecheck、lint、全量单元/场景测试、build及Playwright smoke均成功。后续提交仅补此验证记录。
