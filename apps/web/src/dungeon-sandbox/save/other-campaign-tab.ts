import { useEffect, useState } from "react";
import type { QuestStart } from "@ddbg/engine";

// 同种子、难度、首趟任务可能来自同一局。只提示共用快捷档，不同步命令或限制分支。
export function useOtherCampaignTab(start: QuestStart | undefined) {
  const [shared, setShared] = useState(false);
  useEffect(() => {
    if (!start || typeof BroadcastChannel === "undefined") return;
    const name = ["ddbg-quest", start.seed, start.mode, start.questId].join("/");
    let channel: BroadcastChannel | undefined;
    const peers = new Set<string>();
    const id = crypto.getRandomValues(new Uint32Array(4)).join("-");
    function leave() {
      channel?.postMessage({ type: "leave", id });
      channel?.close();
      channel = undefined;
    }
    function join() {
      if (channel) return;
      peers.clear();
      setShared(false);
      try {
        channel = new BroadcastChannel(name);
      } catch {
        return;
      }
      channel.onmessage = ({ data }) => {
        if (!data || typeof data.id !== "string") return;
        if (data.type === "leave") peers.delete(data.id);
        if (data.type === "join" || data.type === "present") peers.add(data.id);
        if (data.type === "join") channel?.postMessage({ type: "present", id });
        setShared(peers.size > 0);
      };
      channel.postMessage({ type: "join", id });
    }
    join();
    window.addEventListener("pagehide", leave);
    window.addEventListener("pageshow", join);
    return () => {
      window.removeEventListener("pagehide", leave);
      window.removeEventListener("pageshow", join);
      leave();
    };
  }, [start]);
  return shared;
}
