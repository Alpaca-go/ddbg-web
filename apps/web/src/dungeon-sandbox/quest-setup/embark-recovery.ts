import type { ContentPackId, DungeonState, QuestParty } from "@ddbg/engine";
import { roster } from "virtual:embark-roster";
import type { ExpeditionPlan } from "./expedition-settings";
import { stanceLabels } from "./formal-party";

type EmbarkDraft = {
  party: QuestParty;
  skillsConfirmedBySeat: boolean[];
  mode: DungeonState["mode"];
  contentPacks: ContentPackId[];
  plan: ExpeditionPlan | null;
};

// 仅在玩家选择重新加载时写入当前历史记录。不同标签页、正常刷新和本机存档互不影响。
export function reloadWithDraft(draft: EmbarkDraft) {
  history.replaceState({ ...history.state, embarkDraft: draft }, "");
  window.location.reload();
}

export function clearDraft() {
  if (history.state?.embarkDraft) history.replaceState({ ...history.state, embarkDraft: null }, "");
}

export function readDraft(): EmbarkDraft | null {
  const draft = history.state?.embarkDraft as EmbarkDraft | undefined;
  if (!draft) return null;
  const { party, mode, contentPacks, skillsConfirmedBySeat, plan } = draft;
  // 刷新后可能已发布新目录，不能将已失效的英雄或技能传入建队界面。
  if (
    !Array.isArray(party) ||
    party.length !== 4 ||
    !party.every((seat) => {
      const hero = roster.heroes.find((h) => h.heroStatId === seat?.heroStatId);
      return (
        hero &&
        Object.hasOwn(stanceLabels, seat.stance) &&
        Array.isArray(seat.skillIds) &&
        seat.skillIds.length <= 3 &&
        seat.skillIds.every((id: string) => hero.skills.some((s) => s.id === id))
      );
    }) ||
    new Set(party.map((h) => h.stance)).size !== 4 ||
    new Set(party.map((h) => h.heroStatId)).size !== 4 ||
    !["radiant", "standard", "stygian"].includes(mode) ||
    !Array.isArray(contentPacks) ||
    !contentPacks.includes("core") ||
    !contentPacks.every((id) => roster.contentPacks.some((pack) => pack.id === id)) ||
    !Array.isArray(skillsConfirmedBySeat) ||
    skillsConfirmedBySeat.length !== 4 ||
    !skillsConfirmedBySeat.every((locked) => typeof locked === "boolean") ||
    (plan !== null && typeof plan?.seedText !== "string")
  )
    return null;
  return draft;
}
