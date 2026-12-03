import type { DungeonState } from "../../shared/dungeon/dungeon";
import {
  FACE_EMBARK_LAYOUT_PLACED,
  FACE_EMBARK_LAYOUT_WIRING_HOLD,
} from "./face-the-threat-embark-runtime";
import { SHRIEKER_I_SCRIPT_ID } from "../../weald/bosses/shrieker/shrieker-i-content";

type Equal = (a: unknown, b: unknown) => boolean;
type ActiveRoom = NonNullable<NonNullable<DungeonState["roomCards"]>["active"]>;

const legacyMidBoss = {
  "quest:p016": {
    command: "deployShufflingHorrorI",
    ruling: "R-182",
    wiringHold:
      "Undulations + Echoing Disassembly 召唤（含先攻洗入，R-034）+ Lacerate Acc 已接；生产部署 deployShufflingHorrorI（R-163/R-182）；autoMonsterTurn 已接（Undulations 走专用运行时，召唤落真实 room tile 区域）；Echoing 仍走显式命令",
  },
  "quest:p017": {
    command: "deployTemplarsI",
    ruling: "R-180",
    wiringHold:
      "Templars Torment/Body Slam/Revelation/Stinger Shot Acc 最小结算已接；生产部署 deployTemplarsI（R-162/R-180）；Spikes / Pit Toss 已接（R-193）；autoMonsterTurn 已接（Pit Toss 仍由位移结算触发）",
  },
  "quest:p018": {
    command: "deployMammothCystI",
    ruling: "R-184",
    wiringHold:
      "Summon White Cell Stalk + Bulging Gaze/Digestion Acc + Revivify Self 最小结算已接；White Cell Teleport 已接（R-195）；生产部署 deployMammothCystI（R-164/R-184）；autoMonsterTurn 已接；Summon White Cell 仍走显式能力命令",
  },
} as const;

function restoreLegacyRecord<T extends object>(
  old: T | undefined,
  current: T,
  previous: object,
  equal: Equal,
): T | undefined {
  return old && equal(old, previous) ? current : old;
}

function upgradeFacePlan(
  old: DungeonState["faceTheThreatEmbarkPlan"],
  current: DungeonState["faceTheThreatEmbarkPlan"],
  equal: Equal,
): DungeonState["faceTheThreatEmbarkPlan"] {
  if (!old || typeof old !== "object" || !current) return old;
  const { layoutWiringHold, ...plan } = current;
  const rulesRef =
    current.resolvedScriptId === SHRIEKER_I_SCRIPT_ID
      ? ["W3", "R30", "R-261", "R-262"]
      : ["spec:§14.1", "R30", "R35", "R11", current.questId, current.resolvedScriptId];
  if (!Object.hasOwn(old, "layoutWiringHold"))
    return restoreLegacyRecord(old, current, { ...plan, rulesRef }, equal);
  const previousNote =
    layoutWiringHold === FACE_EMBARK_LAYOUT_PLACED
      ? "R30 边缘房代币已布置；Boss 专属战斗房间由各 Boss deploy* 绑定"
      : layoutWiringHold === FACE_EMBARK_LAYOUT_WIRING_HOLD
        ? "边缘房选图 / R-121 三格洗牌与 room token 写入 dungeon 未接（R-121 §6、R-046；最暗 p016–p018 Boss 击败判定仍 hold）"
        : undefined;
  return previousNote
    ? restoreLegacyRecord(
        old,
        current,
        { ...plan, rulesRef, layoutWiringHold: previousNote },
        equal,
      )
    : old;
}

function legacyRuinsReason(room: ActiveRoom): string | undefined {
  const reason = room.blockedReason;
  if (!reason) return undefined;
  if (reason.endsWith("保留房间牌，不能改抽普通房间。")) {
    return reason
      .replace("专属房间、部署与战斗尚不可用", "专属房间几何、印刷部署及生产战斗尚未获批接通")
      .replace(/普通房间。$/, "普通房间（R30 / R-048）。");
  }
  const level = /^(?:Prophet|Collector|Fanatic) (III|II|I) 已在专属房间部署/.exec(reason)?.[1];
  if (!level) return undefined;
  const first = level === "I";
  switch (room.cardId) {
    case "room:ruins:11":
      return reason.replace(
        "已在专属房间部署",
        first ? "已按 R-173 部署" : "已按 R-167 几何 / R-173 模式 部署",
      );
    case "room:ruins:12":
      return reason.replace(
        "已在专属房间部署",
        first ? "已按 R-175 部署" : "已按 R-168 几何 / R-175 模式 部署",
      );
    case "room:ruins:13":
      return reason
        .replace(
          "已在专属房间部署",
          first ? "已按 R-178 部署" : "已按 R-136 / R-169 几何 / R-178 模式 部署",
        )
        .replace("四英雄按姿态区部署", "四英雄按 R-169 姿态区部署");
    default:
      return undefined;
  }
}

type Darkest = NonNullable<DungeonState["darkest"]>;
type MidBoss = (typeof legacyMidBoss)[keyof typeof legacyMidBoss];

function legacyDarkestReason(
  reason: string,
  plan: NonNullable<Darkest["bossEncounterPlan"]>,
  legacy: MidBoss,
): string | undefined {
  const step = "下一步 " + legacy.command;
  if (reason.endsWith(step + "。保留专属房间牌。")) {
    return reason.replace(
      step + "。保留专属房间牌。",
      step + "（" + legacy.ruling + "）。保留原牌，不改抽遗迹房间（R36 / R-048）。",
    );
  }
  const oldGeometry = reason.replace("已在专属房间部署", "已按 " + legacy.ruling + " 部署");
  if (oldGeometry !== reason) {
    if (plan.questId === "quest:p016") return oldGeometry.replace("按姿态区", "按 R-163 姿态区");
    if (plan.questId === "quest:p017") return oldGeometry.replace("按姿态区", "按 R-162 姿态区");
    return oldGeometry;
  }
  return legacyDarkestDeploymentReason(reason, plan.wiringHold, legacy.wiringHold);
}

function legacyDarkestDeploymentReason(
  reason: string,
  note: string,
  previousNote: string,
): string | undefined {
  const current = "；" + note + "。";
  return reason.includes(current)
    ? reason.replace(current, "；" + previousNote + "（R-048）。")
    : undefined;
}

/** 只转换由回放重建、且完整匹配的历史房间、部署及出征记录。 */
export function upgradeLegacyCoreBossDungeon(
  old: DungeonState,
  current: DungeonState,
  equal: Equal,
): DungeonState {
  const next = { ...old };
  const afterFace = upgradeFacePlan(
    old.faceTheThreatEmbarkPlan,
    current.faceTheThreatEmbarkPlan,
    equal,
  );
  if (afterFace !== old.faceTheThreatEmbarkPlan)
    Object.assign(next, { faceTheThreatEmbarkPlan: afterFace });

  const plan = current.darkest?.bossEncounterPlan;
  const legacy = plan ? legacyMidBoss[plan.questId] : undefined;
  if (old.darkest && plan && legacy) {
    const upgradedPlan = restoreLegacyRecord(
      old.darkest.bossEncounterPlan,
      plan,
      { ...plan, wiringHold: legacy.wiringHold },
      equal,
    );
    const deployment = current.darkest?.bossDeployment;
    const restoredReason =
      deployment &&
      legacyDarkestDeploymentReason(deployment.blockedReason, plan.wiringHold, legacy.wiringHold);
    const upgradedDeployment =
      deployment && restoredReason
        ? restoreLegacyRecord(
            old.darkest.bossDeployment,
            deployment,
            { ...deployment, blockedReason: restoredReason },
            equal,
          )
        : old.darkest.bossDeployment;
    if (
      upgradedPlan !== old.darkest.bossEncounterPlan ||
      upgradedDeployment !== old.darkest.bossDeployment
    )
      Object.assign(next, {
        darkest: {
          ...old.darkest,
          bossEncounterPlan: upgradedPlan,
          bossDeployment: upgradedDeployment,
        },
      });
  }

  const active = current.roomCards?.active;
  if (!old.roomCards?.active || !active?.blockedReason) return next;
  const previousReason =
    plan && legacy && active.cardId === plan.roomCardId
      ? legacyDarkestReason(active.blockedReason, plan, legacy)
      : /^room:ruins:1[0-3]$/.test(active.cardId)
        ? legacyRuinsReason(active)
        : undefined;
  if (previousReason && equal(old.roomCards.active, { ...active, blockedReason: previousReason }))
    Object.assign(next, { roomCards: { ...old.roomCards, active } });
  return next;
}
