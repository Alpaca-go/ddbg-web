# 核心房间板块来源与裁定映射（2026-12-01）

2026-12-01 核心房间与板块批次从 `room_tile_geometry.json` 移除了卡级 `ruling`、`deployment.ruling`、
`effectSource.ruling` 与 `approval` 字段。几何、邻接、容量、高低地、部署位置、区域效果语义与
`usable` / `printReview` / `runtimeReady` 判定保持不变。此表保留被移除字段的裁定与审阅来源，
供按面复核；裁定正文见 [docs/rulings.md](../rulings.md) 与[遗迹房间板块审阅稿](ruins-room-tile-review-2026-10-10.md)。

| 板块                 | 名称                   | 印刷面                               | 原裁定        | 原批准记录                      | 区域效果                         |
| -------------------- | ---------------------- | ------------------------------------ | ------------- | ------------------------------- | -------------------------------- |
| room_tile:ruins:01   | Ritual Chamber         | DD_COREBOX_TILES_FRONT.pdf p1 front  | R-054 / R-055 | —                               | —                                |
| room_tile:ruins:02   | Torture Chamber        | DD_COREBOX_TILES_BACK.pdf p2 back    | R-048         | Kyries/Grok 2026-10-12 VQ-01–05 | unholyAura                       |
| room_tile:ruins:03   | Healing Fountain       | DD_COREBOX_TILES_FRONT.pdf p2 front  | R-065         | Kyries/Grok 2026-10-13          | healingWaters                    |
| room_tile:ruins:04   | Spiked Pit             | DD_COREBOX_TILES_BACK.pdf p3 back    | R-066         | Kyries/Grok 2026-10-13          | circleOfPower、spikedPit         |
| room_tile:ruins:05   | Beacon of Light        | DD_COREBOX_TILES_FRONT.pdf p3 front  | R-065         | Kyries/Grok 2026-10-13          | stressfulDarkness、beaconOfLight |
| room_tile:ruins:06   | Treasure Chamber       | DD_COREBOX_TILES_BACK.pdf p4 back    | R-065         | Kyries/Grok 2026-10-13          | lootTheChest、hideAndHeal        |
| room_tile:ruins:07   | Tomb of Ancestor       | DD_COREBOX_TILES_FRONT.pdf p4 front  | R-065         | Kyries/Grok 2026-10-13          | ancestorGlory                    |
| room_tile:ruins:08   | Invocation Chamber     | DD_COREBOX_TILES_BACK.pdf p5 back    | R-065         | Kyries/Grok 2026-10-13          | theInvokers、invokingAbyss       |
| room_tile:ruins:09   | Old Abbey              | DD_COREBOX_TILES_FRONT.pdf p5 front  | R-065         | Kyries/Grok 2026-10-13          | feelingThePresence               |
| room_tile:ruins:10   | Necromancer Room       | DD_COREBOX_TILES_BACK.pdf p6 back    | R-166         | —                               | —                                |
| room_tile:ruins:11   | Prophet Room           | DD_COREBOX_TILES_FRONT.pdf p6 front  | R-167         | —                               | —                                |
| room_tile:ruins:12   | Collector Room         | DD_COREBOX_TILES_BACK.pdf p7 back    | R-168         | —                               | —                                |
| room_tile:ruins:13   | Fanatic Room           | DD_COREBOX_TILES_FRONT.pdf p7 front  | R-169         | —                               | —                                |
| room_tile:darkest:01 | Pool of Rebirth        | DD_COREBOX_TILES_FRONT.pdf p9 front  | R-144 / R-145 | —                               | poolOfRebirth                    |
| room_tile:darkest:02 | Hall of Ascension      | DD_COREBOX_TILES_BACK.pdf p9 back    | R-153         | —                               | hallOfAscensionUpgrade           |
| room_tile:darkest:03 | Eldritch Vault         | DD_COREBOX_TILES_FRONT.pdf p10 front | R-156         | —                               | eldritchVaultTrinkets            |
| room_tile:darkest:04 | Toxic Chamber          | DD_COREBOX_TILES_BACK.pdf p10 back   | R-157         | —                               | toxicVapors                      |
| room_tile:darkest:05 | Eldritch Power Chamber | DD_COREBOX_TILES_FRONT.pdf p11 front | R-158         | —                               | eldritchPower                    |
| room_tile:darkest:06 | Teleporters            | DD_COREBOX_TILES_BACK.pdf p11 back   | R-159         | —                               | teleporters                      |
| room_tile:darkest:07 | Evil Eye               | DD_COREBOX_TILES_FRONT.pdf p12 front | R-160         | —                               | evilGaze、staringEyes            |
| room_tile:darkest:08 | Temple of the Chosen   | DD_COREBOX_TILES_BACK.pdf p12 back   | R-161         | —                               | riteOfTheChosen                  |
| room_tile:darkest:09 | Templars Room          | DD_COREBOX_TILES_FRONT.pdf p13 front | R-162         | —                               | spikes                           |
| room_tile:darkest:10 | Shuffling Horror Room  | DD_COREBOX_TILES_BACK.pdf p13 back   | R-163         | —                               | —                                |
| room_tile:darkest:11 | Mammoth Cyst Room      | DD_COREBOX_TILES_FRONT.pdf p14 front | R-164         | —                               | —                                |
| room_tile:darkest:12 | Ancestor Room          | DD_COREBOX_TILES_BACK.pdf p14 back   | R-165         | —                               | —                                |
