import { CampaignResult, type CampaignResultProps } from "./campaign-result";

// R9 与核心裁定：终局不回村，导出记录不派发战役命令。
export function CampaignVictoryPanel(props: CampaignResultProps) {
  return (
    <CampaignResult
      {...props}
      victory
      reason="第 4 幕 · Heart of Darkness 已被击败。战役到此结束，不回到村庄。"
    />
  );
}

/** 开新战役 = 回到出征设置页：只清查询串与 hash，保留站点路径。 */
export function campaignRestartUrl(href: string): string {
  const url = new URL(href);
  url.search = "";
  url.hash = "";
  return url.toString();
}
