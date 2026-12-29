import { replayModule, replayQuest, type ReplayReply, type ReplayRequest } from "./quest-replay";

let worker: Worker | undefined;
let queue = Promise.resolve();
let idle: ReturnType<typeof setTimeout> | undefined;

function disconnect() {
  worker?.terminate();
  worker = undefined;
}

// 仅限一个存档操作在途。传输失败时使用页面内已有的相同引擎，断网也能导出。
function inWorker(request: ReplayRequest): Promise<ReplayReply | null> {
  return new Promise((resolve) => {
    let startup: ReturnType<typeof setTimeout> | undefined;
    const unavailable = () => {
      clearTimeout(startup);
      disconnect();
      resolve(null);
    };
    try {
      if (!worker) {
        worker = new Worker(replayModule, { type: "module", name: "ddbg-quest-replay" });
        // 只限制模块启动时间，不给长档的严格校验设时限。
        startup = setTimeout(unavailable, 8000);
      }
      worker.onmessage = ({ data }: MessageEvent<ReplayReply | "ready">) => {
        clearTimeout(startup);
        if (data !== "ready") resolve(data);
      };
      worker.onerror = (error) => {
        error.preventDefault();
        unavailable();
      };
      worker.onmessageerror = unavailable;
      worker.postMessage(request);
    } catch {
      unavailable();
    }
  });
}

// 只对很小的开局档做调度判断，正文仍须接受与长档完全相同的严格校验。
// 避免为几步回放再下载、解析一套引擎。长档不在页面上做任何预解析。
function openingReplay(request: ReplayRequest) {
  if (request.kind === "save") return request.input.commands.length <= 8;
  if (request.json.length > 32 * 1024) return false;
  const commands = JSON.parse(request.json)?.commands;
  return Array.isArray(commands) && commands.length <= 8;
}

// 自动备份与玩家操作共用一个 Worker，后一请求不得替换前一请求的处理器。
export function runReplay(request: ReplayRequest) {
  const current = queue.then(() => executeReplay(request));
  queue = current.then(
    () => undefined,
    () => undefined,
  );
  return current;
}

async function executeReplay(request: ReplayRequest) {
  clearTimeout(idle);
  try {
    if (!worker && openingReplay(request)) return replayQuest(request);
    const reply = (await inWorker(request)) ?? replayQuest(request);
    if (reply.kind === "error") throw new Error(reply.message);
    return reply;
  } finally {
    if (worker) {
      worker.onmessage = null;
      worker.onerror = disconnect;
      worker.onmessageerror = disconnect;
      idle = setTimeout(disconnect, 120_000);
    }
  }
}
