import { useDungeonStore } from "../store";

export function CampaignRecovery({ view }: { view: string }) {
  const step = useDungeonStore((s) => s.commands.length);
  return (
    <section className="panel" role="alert">
      <h2>{view}版图暂时无法显示</h2>
      <p>战役仍停在第 {step} 步。请先保存进度或导出存档文件，待网络恢复后刷新页面并读档。</p>
    </section>
  );
}
