# Hero STAT 全量复核表

复核范围为 h01–h18 的 54 个属性卡面，每名英雄 I–III 各一面。表中数值和左右栏含义取自当前发布目录，作为本轮对照底稿。每行的**查看卡面**链接打开本机缓存中的整张印刷图。[当前 Hero STAT 发布目录](../../packages/data/normalized/corebox/hero_stat.json)

## 填写方式

**复核结论（2026-11-29）**　Kyries 已完整核对 18 名英雄的 54 个属性卡面，全部通过，无更正。

1. 打开对应卡面，独立核对 Life、Dodge、Speed、左栏 Resistances、右栏 Immunities。Speed 对照移动栏的蓝底鞋印数量，发现卡面版本差异时写入复核栏。也可在同一栏记录英雄名、等级、Hamlet Skill 或印刷来源的差异。
2. 核完将末列改为 `通过`，或填实际应该入库的值，例如 `速度=2，左栏=眩晕、位移，右栏=空`。有疑义时写 `待确认` 并指明位置。左右栏的「空」表示当前对应结构化列表为空。图样未命名的提示来自整面提取状态。
3. 页码是实际 PDF 页码。同一个目录 ID 的页码可能与印刷页不同。Abomination 三个等级都是 FRONT，其余英雄的 II 级在 BACK。

[R-048 未确认图标](../rulings.md#r-048) · [R-215 移动与防御复核](../rulings.md#r-215) · [目录 ID 与印刷来源](../id-naming-rules.md#43-页索引与-source)

## 54 个属性卡面

### h01 CRUSADER

| 等级 | PDF / 卡图                                                                                                                                                                                            | Life | Dodge | Speed | 左栏抗性   | 右栏免疫 | Hamlet Skill   | 复核结果或更正           |
| ---- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---: | ----: | ----: | ---------- | -------- | -------------- | ------------------------ |
| I    | Corebox FRONT p1 · [查看卡面](../../.cache/print-card-art/png/DARKEST_DUNGEON_PRINT_EN_WAVE_1_MG_DD_01_EN_COREBOX_Print_02_DD_CARDS_COREBOX_DD_EN_COREBOX_CARDS_100x180_Hero_STAT_FRONT.pdf_p001.png) |   17 |     0 |     1 | 眩晕       | 空       | Zealous Speech | 通过                     |
| II   | Corebox BACK p1 · [查看卡面](../../.cache/print-card-art/png/DARKEST_DUNGEON_PRINT_EN_WAVE_1_MG_DD_01_EN_COREBOX_Print_02_DD_CARDS_COREBOX_DD_EN_COREBOX_CARDS_100x180_Hero_STAT_BACK.pdf_p001.png)   |   24 |     1 |     1 | 眩晕、位移 | 空       | Zealous Speech | 通过（提取含未命名图样） |
| III  | Corebox FRONT p2 · [查看卡面](../../.cache/print-card-art/png/DARKEST_DUNGEON_PRINT_EN_WAVE_1_MG_DD_01_EN_COREBOX_Print_02_DD_CARDS_COREBOX_DD_EN_COREBOX_CARDS_100x180_Hero_STAT_FRONT.pdf_p002.png) |   32 |     2 |     1 | 眩晕、减益 | 位移     | Zealous Speech | 通过                     |

### h02 HELLION

| 等级 | PDF / 卡图                                                                                                                                                                                            | Life | Dodge | Speed | 左栏抗性         | 右栏免疫 | Hamlet Skill  | 复核结果或更正           |
| ---- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---: | ----: | ----: | ---------------- | -------- | ------------- | ------------------------ |
| I    | Corebox FRONT p3 · [查看卡面](../../.cache/print-card-art/png/DARKEST_DUNGEON_PRINT_EN_WAVE_1_MG_DD_01_EN_COREBOX_Print_02_DD_CARDS_COREBOX_DD_EN_COREBOX_CARDS_100x180_Hero_STAT_FRONT.pdf_p003.png) |   14 |     1 |     2 | 流血             | 空       | Sharpen Spear | 通过（提取含未命名图样） |
| II   | Corebox BACK p3 · [查看卡面](../../.cache/print-card-art/png/DARKEST_DUNGEON_PRINT_EN_WAVE_1_MG_DD_01_EN_COREBOX_Print_02_DD_CARDS_COREBOX_DD_EN_COREBOX_CARDS_100x180_Hero_STAT_BACK.pdf_p003.png)   |   18 |     2 |     2 | 流血、腐蚀       | 空       | Sharpen Spear | 通过（提取含未命名图样） |
| III  | Corebox FRONT p4 · [查看卡面](../../.cache/print-card-art/png/DARKEST_DUNGEON_PRINT_EN_WAVE_1_MG_DD_01_EN_COREBOX_Print_02_DD_CARDS_COREBOX_DD_EN_COREBOX_CARDS_100x180_Hero_STAT_FRONT.pdf_p004.png) |   24 |     3 |     2 | 眩晕、流血、腐蚀 | 空       | Sharpen Spear | 通过（提取含未命名图样） |

### h03 BOUNTY HUNTER

| 等级 | PDF / 卡图                                                                                                                                                                                            | Life | Dodge | Speed | 左栏抗性         | 右栏免疫 | Hamlet Skill | 复核结果或更正           |
| ---- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---: | ----: | ----: | ---------------- | -------- | ------------ | ------------------------ |
| I    | Corebox FRONT p5 · [查看卡面](../../.cache/print-card-art/png/DARKEST_DUNGEON_PRINT_EN_WAVE_1_MG_DD_01_EN_COREBOX_Print_02_DD_CARDS_COREBOX_DD_EN_COREBOX_CARDS_100x180_Hero_STAT_FRONT.pdf_p005.png) |   14 |     1 |     2 | 眩晕             | 空       | Scout Ahead  | 通过                     |
| II   | Corebox BACK p5 · [查看卡面](../../.cache/print-card-art/png/DARKEST_DUNGEON_PRINT_EN_WAVE_1_MG_DD_01_EN_COREBOX_Print_02_DD_CARDS_COREBOX_DD_EN_COREBOX_CARDS_100x180_Hero_STAT_BACK.pdf_p005.png)   |   18 |     2 |     2 | 眩晕、减益       | 空       | Scout Ahead  | 通过                     |
| III  | Corebox FRONT p6 · [查看卡面](../../.cache/print-card-art/png/DARKEST_DUNGEON_PRINT_EN_WAVE_1_MG_DD_01_EN_COREBOX_Print_02_DD_CARDS_COREBOX_DD_EN_COREBOX_CARDS_100x180_Hero_STAT_FRONT.pdf_p006.png) |   23 |     3 |     2 | 眩晕、减益、流血 | 空       | Scout Ahead  | 通过（提取含未命名图样） |

### h04 HIGHWAYMAN

| 等级 | PDF / 卡图                                                                                                                                                                                            | Life | Dodge | Speed | 左栏抗性         | 右栏免疫 | Hamlet Skill | 复核结果或更正           |
| ---- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---: | ----: | ----: | ---------------- | -------- | ------------ | ------------------------ |
| I    | Corebox FRONT p7 · [查看卡面](../../.cache/print-card-art/png/DARKEST_DUNGEON_PRINT_EN_WAVE_1_MG_DD_01_EN_COREBOX_Print_02_DD_CARDS_COREBOX_DD_EN_COREBOX_CARDS_100x180_Hero_STAT_FRONT.pdf_p007.png) |   12 |     1 |     2 | 眩晕             | 空       | Clean Guns   | 通过（提取含未命名图样） |
| II   | Corebox BACK p7 · [查看卡面](../../.cache/print-card-art/png/DARKEST_DUNGEON_PRINT_EN_WAVE_1_MG_DD_01_EN_COREBOX_Print_02_DD_CARDS_COREBOX_DD_EN_COREBOX_CARDS_100x180_Hero_STAT_BACK.pdf_p007.png)   |   17 |     2 |     2 | 眩晕、流血       | 空       | Clean Guns   | 通过（提取含未命名图样） |
| III  | Corebox FRONT p8 · [查看卡面](../../.cache/print-card-art/png/DARKEST_DUNGEON_PRINT_EN_WAVE_1_MG_DD_01_EN_COREBOX_Print_02_DD_CARDS_COREBOX_DD_EN_COREBOX_CARDS_100x180_Hero_STAT_FRONT.pdf_p008.png) |   22 |     3 |     3 | 眩晕、流血、腐蚀 | 空       | Clean Guns   | 通过（提取含未命名图样） |

### h05 VESTAL

| 等级 | PDF / 卡图                                                                                                                                                                                             | Life | Dodge | Speed | 左栏抗性   | 右栏免疫 | Hamlet Skill | 复核结果或更正           |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---: | ----: | ----: | ---------- | -------- | ------------ | ------------------------ |
| I    | Corebox FRONT p9 · [查看卡面](../../.cache/print-card-art/png/DARKEST_DUNGEON_PRINT_EN_WAVE_1_MG_DD_01_EN_COREBOX_Print_02_DD_CARDS_COREBOX_DD_EN_COREBOX_CARDS_100x180_Hero_STAT_FRONT.pdf_p009.png)  |   12 |     0 |     1 | 流血       | 空       | Pray         | 通过（提取含未命名图样） |
| II   | Corebox BACK p9 · [查看卡面](../../.cache/print-card-art/png/DARKEST_DUNGEON_PRINT_EN_WAVE_1_MG_DD_01_EN_COREBOX_Print_02_DD_CARDS_COREBOX_DD_EN_COREBOX_CARDS_100x180_Hero_STAT_BACK.pdf_p009.png)    |   17 |     1 |     1 | 眩晕、流血 | 空       | Pray         | 通过                     |
| III  | Corebox FRONT p10 · [查看卡面](../../.cache/print-card-art/png/DARKEST_DUNGEON_PRINT_EN_WAVE_1_MG_DD_01_EN_COREBOX_Print_02_DD_CARDS_COREBOX_DD_EN_COREBOX_CARDS_100x180_Hero_STAT_FRONT.pdf_p010.png) |   22 |     2 |     2 | 眩晕、流血 | 疾病     | Pray         | 通过（提取含未命名图样） |

### h06 JESTER

| 等级 | PDF / 卡图                                                                                                                                                                                             | Life | Dodge | Speed | 左栏抗性         | 右栏免疫 | Hamlet Skill             | 复核结果或更正           |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---: | ----: | ----: | ---------------- | -------- | ------------------------ | ------------------------ |
| I    | Corebox FRONT p11 · [查看卡面](../../.cache/print-card-art/png/DARKEST_DUNGEON_PRINT_EN_WAVE_1_MG_DD_01_EN_COREBOX_Print_02_DD_CARDS_COREBOX_DD_EN_COREBOX_CARDS_100x180_Hero_STAT_FRONT.pdf_p011.png) |   10 |     2 |     3 | 减益             | 空       | Every Rose Has Its Thorn | 通过（提取含未命名图样） |
| II   | Corebox BACK p11 · [查看卡面](../../.cache/print-card-art/png/DARKEST_DUNGEON_PRINT_EN_WAVE_1_MG_DD_01_EN_COREBOX_Print_02_DD_CARDS_COREBOX_DD_EN_COREBOX_CARDS_100x180_Hero_STAT_BACK.pdf_p011.png)   |   14 |     3 |     3 | 减益、流血       | 空       | Every Rose Has Its Thorn | 通过（提取含未命名图样） |
| III  | Corebox FRONT p12 · [查看卡面](../../.cache/print-card-art/png/DARKEST_DUNGEON_PRINT_EN_WAVE_1_MG_DD_01_EN_COREBOX_Print_02_DD_CARDS_COREBOX_DD_EN_COREBOX_CARDS_100x180_Hero_STAT_FRONT.pdf_p012.png) |   18 |     4 |     3 | 减益、流血、腐蚀 | 空       | Every Rose Has Its Thorn | 通过（提取含未命名图样） |

### h07 PLAGUE DOCTOR

| 等级 | PDF / 卡图                                                                                                                                                                                             | Life | Dodge | Speed | 左栏抗性 | 右栏免疫   | Hamlet Skill         | 复核结果或更正           |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---: | ----: | ----: | -------- | ---------- | -------------------- | ------------------------ |
| I    | Corebox FRONT p13 · [查看卡面](../../.cache/print-card-art/png/DARKEST_DUNGEON_PRINT_EN_WAVE_1_MG_DD_01_EN_COREBOX_Print_02_DD_CARDS_COREBOX_DD_EN_COREBOX_CARDS_100x180_Hero_STAT_FRONT.pdf_p013.png) |   11 |     0 |     3 | 腐蚀     | 空         | Experimental Vapours | 通过                     |
| II   | Corebox BACK p13 · [查看卡面](../../.cache/print-card-art/png/DARKEST_DUNGEON_PRINT_EN_WAVE_1_MG_DD_01_EN_COREBOX_Print_02_DD_CARDS_COREBOX_DD_EN_COREBOX_CARDS_100x180_Hero_STAT_BACK.pdf_p013.png)   |   15 |     1 |     3 | 腐蚀     | 疾病       | Experimental Vapours | 通过                     |
| III  | Corebox FRONT p14 · [查看卡面](../../.cache/print-card-art/png/DARKEST_DUNGEON_PRINT_EN_WAVE_1_MG_DD_01_EN_COREBOX_Print_02_DD_CARDS_COREBOX_DD_EN_COREBOX_CARDS_100x180_Hero_STAT_FRONT.pdf_p014.png) |   19 |     2 |     3 | 空       | 腐蚀、疾病 | Experimental Vapours | 通过（提取含未命名图样） |

### h08 ARBALEST

| 等级 | PDF / 卡图                                                                                                                                                                                             | Life | Dodge | Speed | 左栏抗性   | 右栏免疫 | Hamlet Skill   | 复核结果或更正 |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---: | ----: | ----: | ---------- | -------- | -------------- | -------------- |
| I    | Corebox FRONT p15 · [查看卡面](../../.cache/print-card-art/png/DARKEST_DUNGEON_PRINT_EN_WAVE_1_MG_DD_01_EN_COREBOX_Print_02_DD_CARDS_COREBOX_DD_EN_COREBOX_CARDS_100x180_Hero_STAT_FRONT.pdf_p015.png) |   14 |     0 |     1 | 位移       | 空       | Field Dressing | 通过           |
| II   | Corebox BACK p15 · [查看卡面](../../.cache/print-card-art/png/DARKEST_DUNGEON_PRINT_EN_WAVE_1_MG_DD_01_EN_COREBOX_Print_02_DD_CARDS_COREBOX_DD_EN_COREBOX_CARDS_100x180_Hero_STAT_BACK.pdf_p015.png)   |   19 |     1 |     1 | 眩晕、位移 | 空       | Field Dressing | 通过           |
| III  | Corebox FRONT p16 · [查看卡面](../../.cache/print-card-art/png/DARKEST_DUNGEON_PRINT_EN_WAVE_1_MG_DD_01_EN_COREBOX_Print_02_DD_CARDS_COREBOX_DD_EN_COREBOX_CARDS_100x180_Hero_STAT_FRONT.pdf_p016.png) |   24 |     2 |     2 | 眩晕       | 位移     | Field Dressing | 通过           |

### h09 GRAVE ROBBER

| 等级 | PDF / 卡图                                                                                                                                                                                             | Life | Dodge | Speed | 左栏抗性         | 右栏免疫 | Hamlet Skill | 复核结果或更正           |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---: | ----: | ----: | ---------------- | -------- | ------------ | ------------------------ |
| I    | Corebox FRONT p17 · [查看卡面](../../.cache/print-card-art/png/DARKEST_DUNGEON_PRINT_EN_WAVE_1_MG_DD_01_EN_COREBOX_Print_02_DD_CARDS_COREBOX_DD_EN_COREBOX_CARDS_100x180_Hero_STAT_FRONT.pdf_p017.png) |   11 |     1 |     3 | 腐蚀             | 空       | Pilfer       | 通过（提取含未命名图样） |
| II   | Corebox BACK p17 · [查看卡面](../../.cache/print-card-art/png/DARKEST_DUNGEON_PRINT_EN_WAVE_1_MG_DD_01_EN_COREBOX_Print_02_DD_CARDS_COREBOX_DD_EN_COREBOX_CARDS_100x180_Hero_STAT_BACK.pdf_p017.png)   |   15 |     2 |     3 | 腐蚀、减益       | 空       | Pilfer       | 通过（提取含未命名图样） |
| III  | Corebox FRONT p18 · [查看卡面](../../.cache/print-card-art/png/DARKEST_DUNGEON_PRINT_EN_WAVE_1_MG_DD_01_EN_COREBOX_Print_02_DD_CARDS_COREBOX_DD_EN_COREBOX_CARDS_100x180_Hero_STAT_FRONT.pdf_p018.png) |   19 |     3 |     3 | 流血、腐蚀、减益 | 空       | Pilfer       | 通过（提取含未命名图样） |

### h10 OCCULTIST

| 等级 | PDF / 卡图                                                                                                                                                                                             | Life | Dodge | Speed | 左栏抗性         | 右栏免疫 | Hamlet Skill | 复核结果或更正           |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---: | ----: | ----: | ---------------- | -------- | ------------ | ------------------------ |
| I    | Corebox FRONT p19 · [查看卡面](../../.cache/print-card-art/png/DARKEST_DUNGEON_PRINT_EN_WAVE_1_MG_DD_01_EN_COREBOX_Print_02_DD_CARDS_COREBOX_DD_EN_COREBOX_CARDS_100x180_Hero_STAT_FRONT.pdf_p019.png) |   10 |     1 |     2 | 减益             | 空       | Dark Ritual  | 通过（提取含未命名图样） |
| II   | Corebox BACK p19 · [查看卡面](../../.cache/print-card-art/png/DARKEST_DUNGEON_PRINT_EN_WAVE_1_MG_DD_01_EN_COREBOX_Print_02_DD_CARDS_COREBOX_DD_EN_COREBOX_CARDS_100x180_Hero_STAT_BACK.pdf_p019.png)   |   14 |     2 |     2 | 流血、减益       | 空       | Dark Ritual  | 通过（提取含未命名图样） |
| III  | Corebox FRONT p20 · [查看卡面](../../.cache/print-card-art/png/DARKEST_DUNGEON_PRINT_EN_WAVE_1_MG_DD_01_EN_COREBOX_Print_02_DD_CARDS_COREBOX_DD_EN_COREBOX_CARDS_100x180_Hero_STAT_FRONT.pdf_p020.png) |   18 |     3 |     3 | 流血、腐蚀、减益 | 空       | Dark Ritual  | 通过（提取含未命名图样） |

### h11 ABOMINATION

| 等级 | PDF / 卡图                                                                                                                                                                                             | Life | Dodge | Speed | 左栏抗性   | 右栏免疫 | Hamlet Skill                      | 复核结果或更正 |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---: | ----: | ----: | ---------- | -------- | --------------------------------- | -------------- |
| I    | Corebox FRONT p21 · [查看卡面](../../.cache/print-card-art/png/DARKEST_DUNGEON_PRINT_EN_WAVE_1_MG_DD_01_EN_COREBOX_Print_02_DD_CARDS_COREBOX_DD_EN_COREBOX_CARDS_100x180_Hero_STAT_FRONT.pdf_p021.png) |   13 |     1 |     2 | 腐蚀       | 空       | Psyche Up (once per Hamlet phase) | 通过           |
| II   | Corebox FRONT p22 · [查看卡面](../../.cache/print-card-art/png/DARKEST_DUNGEON_PRINT_EN_WAVE_1_MG_DD_01_EN_COREBOX_Print_02_DD_CARDS_COREBOX_DD_EN_COREBOX_CARDS_100x180_Hero_STAT_FRONT.pdf_p022.png) |   18 |     2 |     3 | 眩晕、腐蚀 | 空       | Psyche Up (once per Hamlet phase) | 通过           |
| III  | Corebox FRONT p23 · [查看卡面](../../.cache/print-card-art/png/DARKEST_DUNGEON_PRINT_EN_WAVE_1_MG_DD_01_EN_COREBOX_Print_02_DD_CARDS_COREBOX_DD_EN_COREBOX_CARDS_100x180_Hero_STAT_FRONT.pdf_p023.png) |   23 |     3 |     3 | 眩晕       | 腐蚀     | Psyche Up (once per Hamlet phase) | 通过           |

### h12 MAN-AT-ARMS

| 等级 | PDF / 卡图                                                                                                                                                         | Life | Dodge | Speed | 左栏抗性         | 右栏免疫 | Hamlet Skill | 复核结果或更正           |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---: | ----: | ----: | ---------------- | -------- | ------------ | ------------------------ |
| I    | Cove FRONT p3 · [查看卡面](../../.cache/print-card-art/png/DARKEST_DUNGEON_PRINT_EN_WAVE_2_MG_DD_05_EN_COVE_DD_EN_COVE_CARDS_100x180_Hero_STAT_FRONT.pdf_p003.png) |   16 |     1 |     1 | 位移             | 空       | Wound Care   | 通过（提取含未命名图样） |
| II   | Cove BACK p3 · [查看卡面](../../.cache/print-card-art/png/DARKEST_DUNGEON_PRINT_EN_WAVE_2_MG_DD_05_EN_COVE_DD_EN_COVE_CARDS_100x180_Hero_STAT_BACK.pdf_p003.png)   |   22 |     2 |     1 | 位移、流血       | 空       | Wound Care   | 通过（提取含未命名图样） |
| III  | Cove FRONT p4 · [查看卡面](../../.cache/print-card-art/png/DARKEST_DUNGEON_PRINT_EN_WAVE_2_MG_DD_05_EN_COVE_DD_EN_COVE_CARDS_100x180_Hero_STAT_FRONT.pdf_p004.png) |   28 |     3 |     2 | 眩晕、位移、流血 | 空       | Wound Care   | 通过（提取含未命名图样） |

### h13 FLAGELLANT

| 等级 | PDF / 卡图                                                                                                                                                         | Life | Dodge | Speed | 左栏抗性         | 右栏免疫 | Hamlet Skill   | 复核结果或更正           |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---: | ----: | ----: | ---------------- | -------- | -------------- | ------------------------ |
| I    | Cove FRONT p1 · [查看卡面](../../.cache/print-card-art/png/DARKEST_DUNGEON_PRINT_EN_WAVE_2_MG_DD_05_EN_COVE_DD_EN_COVE_CARDS_100x180_Hero_STAT_FRONT.pdf_p001.png) |   12 |     2 |     2 | 流血             | 空       | Lashe’s Solace | 通过                     |
| II   | Cove BACK p1 · [查看卡面](../../.cache/print-card-art/png/DARKEST_DUNGEON_PRINT_EN_WAVE_2_MG_DD_05_EN_COVE_DD_EN_COVE_CARDS_100x180_Hero_STAT_BACK.pdf_p001.png)   |   16 |     3 |     3 | 位移、流血       | 空       | Lashe’s Solace | 通过（提取含未命名图样） |
| III  | Cove FRONT p2 · [查看卡面](../../.cache/print-card-art/png/DARKEST_DUNGEON_PRINT_EN_WAVE_2_MG_DD_05_EN_COVE_DD_EN_COVE_CARDS_100x180_Hero_STAT_FRONT.pdf_p002.png) |   22 |     3 |     3 | 眩晕、位移、流血 | 空       | Lashe’s Solace | 通过                     |

### h14 LEPER

| 等级 | PDF / 卡图                                                                                                                                                                                                    | Life | Dodge | Speed | 左栏抗性         | 右栏免疫 | Hamlet Skill | 复核结果或更正 |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---: | ----: | ----: | ---------------- | -------- | ------------ | -------------- |
| I    | The Darkest Heroes FRONT p28 · [查看卡面](../../.cache/print-card-art/png/DARKEST_DUNGEON_PRINT_EN_WAVE_2_MG_DD_10_EN_The_Darkest_Heroes_DD_EN_THE_DARKEST_HEROES_CARDS_100x180_Hero_STAT_FRONT.pdf_p028.png) |   18 |     0 |     1 | 减益             | 空       | Quarantine   | 通过           |
| II   | The Darkest Heroes BACK p28 · [查看卡面](../../.cache/print-card-art/png/DARKEST_DUNGEON_PRINT_EN_WAVE_2_MG_DD_10_EN_The_Darkest_Heroes_DD_EN_THE_DARKEST_HEROES_CARDS_100x180_Hero_STAT_BACK.pdf_p028.png)   |   25 |     1 |     1 | 位移、减益       | 空       | Quarantine   | 通过           |
| III  | The Darkest Heroes FRONT p29 · [查看卡面](../../.cache/print-card-art/png/DARKEST_DUNGEON_PRINT_EN_WAVE_2_MG_DD_10_EN_The_Darkest_Heroes_DD_EN_THE_DARKEST_HEROES_CARDS_100x180_Hero_STAT_FRONT.pdf_p029.png) |   33 |     2 |     1 | 眩晕、位移、减益 | 空       | Quarantine   | 通过           |

### h15 ANTIQUARIAN

| 等级 | PDF / 卡图                                                                                                                                                                                                    | Life | Dodge | Speed | 左栏抗性   | 右栏免疫   | Hamlet Skill     | 复核结果或更正           |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---: | ----: | ----: | ---------- | ---------- | ---------------- | ------------------------ |
| I    | The Darkest Heroes FRONT p30 · [查看卡面](../../.cache/print-card-art/png/DARKEST_DUNGEON_PRINT_EN_WAVE_2_MG_DD_10_EN_The_Darkest_Heroes_DD_EN_THE_DARKEST_HEROES_CARDS_100x180_Hero_STAT_FRONT.pdf_p030.png) |    9 |     1 |     2 | 位移       | 空         | Trinket Scrounge | 通过                     |
| II   | The Darkest Heroes BACK p30 · [查看卡面](../../.cache/print-card-art/png/DARKEST_DUNGEON_PRINT_EN_WAVE_2_MG_DD_10_EN_The_Darkest_Heroes_DD_EN_THE_DARKEST_HEROES_CARDS_100x180_Hero_STAT_BACK.pdf_p030.png)   |   12 |     2 |     2 | 眩晕、位移 | 空         | Trinket Scrounge | 通过（提取含未命名图样） |
| III  | The Darkest Heroes FRONT p31 · [查看卡面](../../.cache/print-card-art/png/DARKEST_DUNGEON_PRINT_EN_WAVE_2_MG_DD_10_EN_The_Darkest_Heroes_DD_EN_THE_DARKEST_HEROES_CARDS_100x180_Hero_STAT_FRONT.pdf_p031.png) |   15 |     3 |     2 | 眩晕       | 位移、疾病 | Trinket Scrounge | 通过（提取含未命名图样） |

### h16 SHIELDBREAKER

| 等级 | PDF / 卡图                                                                                                                                                            | Life | Dodge | Speed | 左栏抗性   | 右栏免疫 | Hamlet Skill      | 复核结果或更正           |
| ---- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---: | ----: | ----: | ---------- | -------- | ----------------- | ------------------------ |
| I    | Weald FRONT p3 · [查看卡面](../../.cache/print-card-art/png/DARKEST_DUNGEON_PRINT_EN_WAVE_2_MG_DD_06_EN_WEALD_DD_EN_WEALD_CARDS_100x180_Hero_STAT_FRONT.pdf_p003.png) |   11 |     1 |     2 | 眩晕       | 空       | Snake Skin & Eyes | 通过（提取含未命名图样） |
| II   | Weald BACK p3 · [查看卡面](../../.cache/print-card-art/png/DARKEST_DUNGEON_PRINT_EN_WAVE_2_MG_DD_06_EN_WEALD_DD_EN_WEALD_CARDS_100x180_Hero_STAT_BACK.pdf_p003.png)   |   15 |     2 |     2 | 眩晕、位移 | 空       | Snake Skin & Eyes | 通过（提取含未命名图样） |
| III  | Weald FRONT p4 · [查看卡面](../../.cache/print-card-art/png/DARKEST_DUNGEON_PRINT_EN_WAVE_2_MG_DD_06_EN_WEALD_DD_EN_WEALD_CARDS_100x180_Hero_STAT_FRONT.pdf_p004.png) |   19 |     3 |     3 | 眩晕       | 位移     | Snake Skin & Eyes | 通过（提取含未命名图样） |

### h17 HOUNDMASTER

| 等级 | PDF / 卡图                                                                                                                                                            | Life | Dodge | Speed | 左栏抗性         | 右栏免疫 | Hamlet Skill      | 复核结果或更正           |
| ---- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---: | ----: | ----: | ---------------- | -------- | ----------------- | ------------------------ |
| I    | Weald FRONT p1 · [查看卡面](../../.cache/print-card-art/png/DARKEST_DUNGEON_PRINT_EN_WAVE_2_MG_DD_06_EN_WEALD_DD_EN_WEALD_CARDS_100x180_Hero_STAT_FRONT.pdf_p001.png) |   11 |     1 |     2 | 眩晕             | 空       | Release the Hound | 通过（提取含未命名图样） |
| II   | Weald BACK p1 · [查看卡面](../../.cache/print-card-art/png/DARKEST_DUNGEON_PRINT_EN_WAVE_2_MG_DD_06_EN_WEALD_DD_EN_WEALD_CARDS_100x180_Hero_STAT_BACK.pdf_p001.png)   |   15 |     2 |     2 | 眩晕、流血       | 空       | Release the Hound | 通过（提取含未命名图样） |
| III  | Weald FRONT p2 · [查看卡面](../../.cache/print-card-art/png/DARKEST_DUNGEON_PRINT_EN_WAVE_2_MG_DD_06_EN_WEALD_DD_EN_WEALD_CARDS_100x180_Hero_STAT_FRONT.pdf_p002.png) |   19 |     3 |     2 | 眩晕、流血、腐蚀 | 空       | Release the Hound | 通过（提取含未命名图样） |

### h18 MUSKETEER

| 等级 | PDF / 卡图                                                                                                                                                                        | Life | Dodge | Speed | 左栏抗性   | 右栏免疫 | Hamlet Skill   | 复核结果或更正           |
| ---- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---: | ----: | ----: | ---------- | -------- | -------------- | ------------------------ |
| I    | Musketeer FRONT p1 · [查看卡面](../../.cache/print-card-art/png/DARKEST_DUNGEON_PRINT_EN_WAVE_1_MG_DD_08_EN_MUSKETEER_DD_EN_MUSKETEER_CARDS_100x180_Hero_STAT_FRONT.pdf_p001.png) |   14 |     0 |     1 | 位移       | 空       | Field Dressing | 通过（提取含未命名图样） |
| II   | Musketeer BACK p1 · [查看卡面](../../.cache/print-card-art/png/DARKEST_DUNGEON_PRINT_EN_WAVE_1_MG_DD_08_EN_MUSKETEER_DD_EN_MUSKETEER_CARDS_100x180_Hero_STAT_BACK.pdf_p001.png)   |   19 |     1 |     1 | 眩晕、位移 | 空       | Field Dressing | 通过（提取含未命名图样） |
| III  | Musketeer FRONT p2 · [查看卡面](../../.cache/print-card-art/png/DARKEST_DUNGEON_PRINT_EN_WAVE_1_MG_DD_08_EN_MUSKETEER_DD_EN_MUSKETEER_CARDS_100x180_Hero_STAT_FRONT.pdf_p002.png) |   24 |     2 |     2 | 眩晕       | 位移     | Field Dressing | 通过（提取含未命名图样） |

## PDF 文件对照

| 表内简称                 | 印刷 PDF 文件名                                              |
| ------------------------ | ------------------------------------------------------------ |
| Corebox FRONT            | `DD_EN_COREBOX_CARDS_100x180_Hero_STAT_FRONT.pdf`            |
| Corebox BACK             | `DD_EN_COREBOX_CARDS_100x180_Hero_STAT_BACK.pdf`             |
| The Darkest Heroes FRONT | `DD_EN_THE_DARKEST_HEROES_CARDS_100x180_Hero_STAT_FRONT.pdf` |
| The Darkest Heroes BACK  | `DD_EN_THE_DARKEST_HEROES_CARDS_100x180_Hero_STAT_BACK.pdf`  |
| Cove FRONT               | `DD_EN_COVE_CARDS_100x180_Hero_STAT_FRONT.pdf`               |
| Cove BACK                | `DD_EN_COVE_CARDS_100x180_Hero_STAT_BACK.pdf`                |
| Weald FRONT              | `DD_EN_WEALD_CARDS_100x180_Hero_STAT_FRONT.pdf`              |
| Weald BACK               | `DD_EN_WEALD_CARDS_100x180_Hero_STAT_BACK.pdf`               |
| Musketeer FRONT          | `DD_EN_MUSKETEER_CARDS_100x180_Hero_STAT_FRONT.pdf`          |
| Musketeer BACK           | `DD_EN_MUSKETEER_CARDS_100x180_Hero_STAT_BACK.pdf`           |

卡图链接使用当前工作区的本地缓存。换设备时可按表中 PDF 文件和页码找到原件。
