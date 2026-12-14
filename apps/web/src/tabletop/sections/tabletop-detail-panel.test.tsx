vi.mock("virtual:quest-battle-data", () => ({
  battleData: {
    bossMonsters: [
      {
        id: "monster_large:p018",
        name: "Ancestor 2",
        skills: [{ slot: 3, name: "Embrace Futility" }],
      },
    ],
  },
}));
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("virtual:battle-data", () => ({
  battleData: {
    monsters: [
      {
        id: "monster_medium:p001",
        name: "Bone Soldier",
        skills: [{ slot: 1, name: "Strike" }],
      },
      {
        id: "monster_medium:p004",
        name: "Bone Courtier",
        skills: [],
      },
    ],
    heroStats: [],
    skills: [],
  },
}));

import { createTabletopInitialState } from "../tabletop-initial-state";
import { TabletopDetailPanel } from "./tabletop-detail-panel";

const base = createTabletopInitialState();
const entityName = (id: string) => id;

describe("TabletopDetailPanel", () => {
  it("无选中时渲染阶段默认提示", () => {
    const html = renderToStaticMarkup(
      <TabletopDetailPanel
        detailCaption="怪物卡 / 英雄卡 + 房间卡"
        kind="hero"
        targetId={null}
        quest={base.quest}
        heroes={base.heroes}
        monsters={base.monsters}
        entityName={entityName}
      />,
    );
    expect(html).toContain("tabletop-detail-phase-hint");
    expect(html).toContain("怪物卡 / 英雄卡 + 房间卡");
  });

  it("选中怪物渲染选招区块", () => {
    const html = renderToStaticMarkup(
      <TabletopDetailPanel
        detailCaption=""
        kind="monster"
        targetId="m0"
        quest={base.quest}
        heroes={base.heroes}
        monsters={base.monsters}
        entityName={() => "HELLION"}
      />,
    );
    expect(html).toContain("tabletop-detail-monster");
    expect(html).toContain("伤口 3/9");
    expect(html).toContain("选招 d10=4");
  });

  it("选中英雄渲染状态列表", () => {
    const html = renderToStaticMarkup(
      <TabletopDetailPanel
        detailCaption=""
        kind="hero"
        targetId="hero-1"
        quest={base.quest}
        heroes={base.heroes}
        monsters={base.monsters}
        entityName={entityName}
      />,
    );
    expect(html).toContain("tabletop-detail-hero-status");
    expect(html).toContain("增益");
  });

  it("五类详情均接入真实规则数据且不输出待确认占位", () => {
    const enrichedHero = {
      ...base.heroes[0]!,
      dodge: 2,
      speed: 1,
      trinkets: [{ cardId: "trinket:p001", face: "upright" as const }],
      quirkIds: ["quirk:p001"],
      quirkCount: 1,
      diseaseId: "disease:p001",
      diseaseCount: 1,
      resolveCardId: "virtue_affliction:p001",
    };
    const heroHtml = renderToStaticMarkup(
      <TabletopDetailPanel
        detailCaption=""
        kind="hero"
        targetId={enrichedHero.id}
        quest={base.quest}
        heroes={[enrichedHero, ...base.heroes.slice(1)]}
        monsters={base.monsters}
        entityName={entityName}
      />,
    );
    expect(heroHtml).toContain("Clotter");
    expect(heroHtml).toContain("Black Plague");
    expect(heroHtml).toContain("Stalwart");
    expect(heroHtml).toContain("Accuracy Stone");
    expect(heroHtml).toContain("Acc+1");
    expect(heroHtml).not.toContain("待确认");

    const enrichedMonster = {
      ...base.monsters[0]!,
      dodge: 1,
      speed: 2,
      innateProtection: true,
      resistances: ["bleed"],
      immunities: ["stun"],
      preparedSkill: {
        ...base.monsters[0]!.preparedSkill!,
        printedLabels: [{ label: "Acc", value: 9 }],
        lines: [
          [
            { type: "icon" as const, icon: { key: "damage", naming: "confirmed" } },
            { type: "text" as const, text: " 4" },
          ],
        ],
      },
    };
    const monsterHtml = renderToStaticMarkup(
      <TabletopDetailPanel
        detailCaption=""
        kind="monster"
        targetId={enrichedMonster.id}
        quest={base.quest}
        heroes={base.heroes}
        monsters={[enrichedMonster]}
        entityName={() => "HELLION"}
      />,
    );
    expect(monsterHtml).toContain("抗性：");
    expect(monsterHtml).toContain("免疫：");
    expect(monsterHtml).toContain("天生防护");
    expect(monsterHtml).toContain("[伤害]");
    expect(monsterHtml).toContain("Acc 9");
    expect(monsterHtml).not.toContain("待确认");

    const roomHtml = renderToStaticMarkup(
      <TabletopDetailPanel
        detailCaption=""
        kind="room"
        targetId="room:weald:01"
        quest={base.quest}
        heroes={base.heroes}
        monsters={base.monsters}
        entityName={entityName}
      />,
    );
    expect(roomHtml).toContain("Fungal Spores");
    expect(roomHtml).toContain("Toxic Mushrooms");
    expect(roomHtml).toContain("[腐蚀]");
    expect(roomHtml).not.toContain("待确认");

    const questHtml = renderToStaticMarkup(
      <TabletopDetailPanel
        detailCaption=""
        kind="quest"
        targetId="quest:warrens:p015"
        quest={{ ...base.quest, questCardId: "quest:warrens:p015", questLabel: "Drums of Doom" }}
        heroes={base.heroes}
        monsters={base.monsters}
        entityName={entityName}
      />,
    );
    expect(questHtml).toContain("休息点 / 柴火：8");
    expect(questHtml).toContain("房间构成");
    expect(questHtml).toContain("[守护]");
    expect(questHtml).not.toContain("待确认");

    const buildingHtml = renderToStaticMarkup(
      <TabletopDetailPanel
        detailCaption=""
        kind="building"
        targetId="abbey"
        quest={base.quest}
        heroes={base.heroes}
        monsters={base.monsters}
        entityName={entityName}
      />,
    );
    expect(buildingHtml).toContain("Abbey · 等级 I");
    expect(buildingHtml).toContain("升至 II 级需 20 金币");
    expect(buildingHtml).not.toContain("待确认");
  });
});
