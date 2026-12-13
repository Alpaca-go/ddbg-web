import type { GameState } from "../core/command";
import { sha256Hex } from "../core/sha256";
import { compareCodeUnits } from "../core/stable-json";

type RecordView = Readonly<Record<string, unknown>>;

const asRecord = (value: unknown): RecordView | undefined =>
  value && typeof value === "object" && !Array.isArray(value) ? (value as RecordView) : undefined;

function omitKeys(obj: RecordView, keys: readonly string[]): Record<string, unknown> {
  const drop = new Set(keys);
  const result: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(obj)) {
    if (!drop.has(key) && value !== undefined) result[key] = value;
  }
  return result;
}

/** 仅保留待选的结构性标识（id、actorId、选项 id 序列），剥离中文 prompt 与选项展示文案。 */
function projectChoice(choice: unknown): unknown {
  const rec = asRecord(choice);
  if (!rec) return choice;
  const projected = omitKeys(rec, ["prompt"]);
  if (Array.isArray(rec.options)) {
    projected.options = rec.options.map((option) => {
      const opt = asRecord(option);
      return opt ? omitKeys(opt, ["label"]) : option;
    });
  }
  return projected;
}

/** 剥离静态停点说明文案（blockedReason），保留卡号、房间号等全部规则态字段。 */
function projectStopRecord(stop: unknown): unknown {
  const rec = asRecord(stop);
  return rec ? omitKeys(rec, ["blockedReason"]) : stop;
}

function projectBufferedEvents(events: unknown): unknown {
  if (!Array.isArray(events)) return events;
  return events.map((event) => {
    const rec = asRecord(event);
    return rec ? omitKeys(rec, ["message"]) : event;
  });
}

function projectConditions(conditions: unknown): unknown {
  const rec = asRecord(conditions);
  return rec ? omitKeys(rec, ["diseases", "quirks"]) : conditions;
}

function projectTrinkets(trinkets: unknown): unknown {
  const rec = asRecord(trinkets);
  return rec ? omitKeys(rec, ["cards"]) : trinkets;
}

function projectBattle(battle: unknown): unknown {
  const rec = asRecord(battle);
  if (!rec) return battle;
  const next = omitKeys(rec, ["heroStats", "skills", "monsters", "resolveCards"]);
  if ("conditions" in next) next.conditions = projectConditions(next.conditions);
  if ("trinkets" in next) next.trinkets = projectTrinkets(next.trinkets);
  const skillPrefix = asRecord(next.skillPrefix);
  if (skillPrefix) {
    next.skillPrefix = {
      ...skillPrefix,
      ...("original" in skillPrefix ? { original: projectBattle(skillPrefix.original) } : {}),
    };
  }
  const pending = asRecord(next.pending);
  if (pending) {
    const nextPending: Record<string, unknown> = { ...pending };
    if ("choice" in nextPending) nextPending.choice = projectChoice(nextPending.choice);
    if ("events" in nextPending) nextPending.events = projectBufferedEvents(nextPending.events);
    const prefix = asRecord(nextPending.prefix);
    if (prefix) {
      nextPending.prefix = {
        ...prefix,
        ...("original" in prefix ? { original: projectBattle(prefix.original) } : {}),
      };
    }
    next.pending = nextPending;
  }
  return next;
}

function projectDungeon(dungeon: unknown): unknown {
  const rec = asRecord(dungeon);
  if (!rec) return dungeon;
  const next = omitKeys(rec, ["battleCatalog", "resolveCards"]);
  if ("conditions" in next) next.conditions = projectConditions(next.conditions);
  if ("trinkets" in next) next.trinkets = projectTrinkets(next.trinkets);
  if ("pending" in next) next.pending = projectChoice(next.pending);
  if ("deathTrinketChoice" in next)
    next.deathTrinketChoice = projectChoice(next.deathTrinketChoice);

  const replacement = asRecord(next.replacementPreparation);
  if (replacement && "choice" in replacement) {
    next.replacementPreparation = {
      ...replacement,
      choice: projectChoice(replacement.choice),
    };
  }

  const curio = asRecord(next.curio);
  if (curio) {
    const nextCurio = omitKeys(curio, ["cards"]);
    if ("active" in nextCurio) nextCurio.active = projectStopRecord(nextCurio.active);
    if ("last" in nextCurio) nextCurio.last = projectStopRecord(nextCurio.last);
    next.curio = nextCurio;
  }

  const roomCards = asRecord(next.roomCards);
  if (roomCards) {
    const nextRooms = omitKeys(roomCards, ["cards"]);
    if ("active" in nextRooms) nextRooms.active = projectStopRecord(nextRooms.active);
    next.roomCards = nextRooms;
  }

  const monsterPool = asRecord(next.monsterPool);
  if (monsterPool) {
    const nextPool = omitKeys(monsterPool, ["cards"]);
    if ("active" in nextPool) nextPool.active = projectStopRecord(nextPool.active);
    next.monsterPool = nextPool;
  }

  const darkest = asRecord(next.darkest);
  if (darkest && "ordinaryDeployment" in darkest) {
    next.darkest = {
      ...darkest,
      ordinaryDeployment: projectStopRecord(darkest.ordinaryDeployment),
    };
  }

  return next;
}

function projectGameObject(value: unknown): unknown {
  const rec = asRecord(value);
  if (!rec) return value;
  const next: Record<string, unknown> = {};
  for (const [key, field] of Object.entries(rec)) {
    if (field === undefined) continue;
    next[key] = field;
  }
  if ("dungeon" in next) next.dungeon = projectDungeon(next.dungeon);
  if ("battle" in next) next.battle = projectBattle(next.battle);
  const trinketChoice = asRecord(next.trinketChoice);
  if (trinketChoice) {
    next.trinketChoice = {
      ...trinketChoice,
      ...("choice" in trinketChoice ? { choice: projectChoice(trinketChoice.choice) } : {}),
      ...("original" in trinketChoice
        ? { original: projectGameObject(trinketChoice.original) }
        : {}),
    };
  }
  return next;
}

/** 忽略对象键顺序与 undefined，保留数组顺序，输出确定性 JSON 字符串。 */
export function canonicalJson(value: unknown): string {
  const sort = (v: unknown): unknown => {
    if (Array.isArray(v)) return v.map(sort);
    if (v && typeof v === "object") {
      return Object.fromEntries(
        Object.entries(v)
          .filter(([, field]) => field !== undefined)
          .sort(([a], [b]) => compareCodeUnits(a, b))
          .map(([key, field]) => [key, sort(field)]),
      );
    }
    return v;
  };
  return JSON.stringify(sort(value));
}

/**
 * 投影出纯规则态核心快照（剥离静态卡表目录与中文 UI 文案）。
 * 用于 v2 紧凑存档的体积收敛与摘要校验，避免因文案润色或目录扩充破坏既有存档。
 */
export function projectRuleStateCore(game: GameState): unknown {
  return JSON.parse(ruleStateJson(game));
}

export function ruleStateJson(game: GameState): string {
  return canonicalJson(projectGameObject(game));
}

export function digestRuleStateJson(json: string): string {
  return `sha256:${sha256Hex(json)}`;
}

/** 计算纯规则态核心投影的规范化 SHA-256 摘要。 */
export function computeRuleStateDigest(game: GameState): string {
  return digestRuleStateJson(ruleStateJson(game));
}
