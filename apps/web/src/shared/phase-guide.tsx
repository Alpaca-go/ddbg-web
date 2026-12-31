import "./phase-guide.css";
import {
  FLOW_PHASE_BREADCRUMB,
  flowPhaseLabel,
  type FlowPhaseId,
} from "../tabletop/phase/flow-phase";
import type { RulesCategoryId } from "./rules-reference-drawer";

type Lesson = {
  readonly title: string;
  readonly steps: readonly [string, string][];
  readonly note: string;
  readonly pages: string;
  readonly category: Exclude<RulesCategoryId, "all">;
};

// 操作提示只使用当前公开阶段，不接收战役状态、抽牌结果或未揭示的地图。
const lessons: Record<FlowPhaseId, Lesson> = {
  questSetup: {
    title: "先搭好四人的队伍",
    steps: [
      [
        "选英雄",
        "点立牌更换英雄。单人可以操作整队。多人共用设备时，轮到哪名英雄，就交给对应玩家操作。",
      ],
      [
        "选技能",
        "每人预选三招。点技能只调整本席，点「全队调整技能与站位」可同时比较四人。姿态符合时还得看距离。同高时，恶女在进攻位用 Iron Swan 只能打距离 2。高处打低处射程上限 +1，也能打距离 3。",
      ],
      [
        "排姿态",
        "拖动或点选两个席位换位，再看每人有几项技能可用。确认模式和内容包后，前往出征准备。",
      ],
    ],
    note: "姿态决定能用哪些技能。进入战斗后，棋子所在的区域还会影响射程。",
    pages: "10–12、17–19",
    category: "stats",
  },
  expeditionPrep: {
    title: "读清任务，再领补给",
    steps: [
      ["核对目标", "读任务卡的目标和特殊规则。出现多张任务时，先比较条件与奖励，再决定去哪一趟。"],
      ["处理威胁", "按页面提示处理迫近威胁。查看对应的首领卡，留意本趟任务会受哪些效果影响。"],
      ["分配补给", "掷开局补给骰后，逐项完成需要你决定的分配。等页面显示路线选择，再从入口出发。"],
    ],
    note: "共用设备时，先和队友商量补给安排。「存档管理」可以保留独立的手动进度。",
    pages: "11–12、30",
    category: "exploration",
  },
  dungeonExploration: {
    title: "比较路线，逐颗处理探索骰",
    steps: [
      [
        "看地图",
        "点青色虚线房间预览新路线，比较骰数、压力和已知风险，在右侧确认目的地。展开「调整站位」或「使用补给」做准备。",
      ],
      [
        "处理危险",
        "有不同骰面时先选顺序，只有一种危险时直接选应对方式。同一英雄的多颗空白骰可一起结算。遇到奇物时，先看可用补给，决定是否用火把，再抽卡。",
      ],
      [
        "进入房间",
        "抵达后按提示结算房间。需要战斗时先准备版图与怪物。能休息时，可打开营火查看可分配点数。",
      ],
    ],
    note: "侦察揭示的信息有限。已揭示的房间可能仍有守卫或尚未完成的目标。",
    pages: "12–16",
    category: "exploration",
  },
  battle: {
    title: "先看行动者，再选技能和目标",
    steps: [
      [
        "抽先攻",
        "左下角看轮数，抽牌按钮旁看余牌和双方可能的行动者。先处理回合开始效果和待选决定，再安排英雄通常拥有的两次行动。",
      ],
      [
        "选技能",
        "悬停或聚焦图标查看原卡。点亮起的目标，看名册中的命中率与预计余血，再核对试算明细和消耗。空放技能会消耗行动，需在空放菜单中另选区域。",
      ],
      [
        "换位或移动",
        "换姿态会改变队列。移动会改变所在区域。先看路径、终点容量和地形，再确认行动。",
      ],
      [
        "处理怪物",
        "先看受击人和风险，结算前可用时展开「使用补给」。需要挤出时，从有空间的相邻区域中选择合法去处。",
      ],
    ],
    note: "普通战斗打完第四轮仍有怪物存活，就要撤离，房间保持未清理。首领战不受四轮限制。",
    pages: "17–19、24–25、30",
    category: "statuses",
  },
  questReturn: {
    title: "核对任务结果和队伍状态",
    steps: [
      [
        "看结算",
        "核对任务目标是否完成、队伍阵亡和所得奖励。提前离开时，按本次结算记录确认实际收益。",
      ],
      ["处理英雄", "按提示完成美德、苦难与怪癖处理。如有阵亡，先看驿站剩余人选和替补安排。"],
      ["结算补给", "按页面给出的选项决定怎样处理剩余补给，再核对金币和经验。最后进入村庄。"],
    ],
    note: "需要中途暂停时，可在「存档管理」查看已保存的步数和队伍概况。换设备前记得导出文件。",
    pages: "28、31–32",
    category: "combat",
  },
  hamlet: {
    title: "用好出征前的准备天数",
    steps: [
      ["看今日安排", "确认事件和剩余天数，按提示掷看守人骰。再看轮到哪名英雄以及今天可用的建筑。"],
      [
        "选服务",
        "点建筑查看服务和费用，按 Esc 返回地图。公会提供成长选项，铁匠铺只在下一趟任务临时强化技能。",
      ],
      [
        "检查队伍",
        "出征前检查生命、压力、候补和技能槽。铁匠强化过的技能需要保留原卡，缺少时先装回。",
      ],
    ],
    note: "展开「队列与照料」核对全队需求。若要跳过当天余下所有人的行动，在这里确认。",
    pages: "28–34",
    category: "combat",
  },
};

export function PhaseGuide({
  phase,
  selected,
  select,
  lookup,
}: {
  phase: FlowPhaseId;
  selected: FlowPhaseId;
  select: (phase: FlowPhaseId) => void;
  lookup: (category: Lesson["category"]) => void;
}) {
  const guide = lessons[selected];
  return (
    <div className="phase-guide" data-testid="phase-guide">
      <div className="phase-guide__phases" role="group" aria-label="查看各阶段指引">
        {FLOW_PHASE_BREADCRUMB.map(({ id, label }, index) => (
          <button
            type="button"
            key={id}
            aria-current={id === phase ? "step" : undefined}
            aria-pressed={id === selected}
            onClick={() => select(id)}
          >
            <span aria-hidden="true">0{index + 1}</span> {label}
          </button>
        ))}
      </div>
      <section aria-live="polite" aria-atomic="true">
        <p>当前阶段 · {flowPhaseLabel(phase)}</p>
        <h3>{guide.title}</h3>
        <ol>
          {guide.steps.map(([action, text]) => (
            <li key={action}>
              <strong>{action}</strong>
              <p>{text}</p>
            </li>
          ))}
        </ol>
        <p className="phase-guide__note">{guide.note}</p>
        <footer>
          <span>核心规则书第 {guide.pages} 页</span>
          <button type="button" onClick={() => lookup(guide.category)}>
            查看相关图标
          </button>
        </footer>
      </section>
    </div>
  );
}
