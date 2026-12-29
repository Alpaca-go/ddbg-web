import { CampaignResult, type CampaignResultProps } from "./campaign-result";
import type { GameState } from "@ddbg/engine";

type CampaignFailure = NonNullable<GameState["dungeon"]>["campaignFailure"];

const FAILURE_TEXT: Readonly<Record<NonNullable<CampaignFailure>, string>> = {
  bossQuestHeroesDefeated: "Boss任务英雄全灭，战役失败。",
  insufficientWaitingHeroes: "英雄全灭，驿站等待英雄不足四人，战役失败。",
  noWaitingHeroes: "等待英雄代币耗尽，战役失败。",
};

export function campaignFailureText(failure: CampaignFailure): string {
  return failure ? FAILURE_TEXT[failure] : "战役失败。";
}

export function CampaignDefeatPanel(props: CampaignResultProps) {
  return (
    <CampaignResult
      {...props}
      victory={false}
      reason={campaignFailureText(props.game.dungeon!.campaignFailure) + "本次战役结束，不再回村。"}
    />
  );
}
