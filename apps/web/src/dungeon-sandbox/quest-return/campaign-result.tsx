import { useState } from "react";
import type { GameState } from "@ddbg/engine";
import { basicQuests } from "../../../../../packages/data/src/shared/quests/basic-quests";
import { CampaignIcon, HeroFigure, sceneArt } from "../../card-art/campaign-art";
import { partyName } from "../../shared/hero-name";
import { campaignParty } from "../campaign-party";

export type CampaignResultProps = {
  game: GameState;
  onNewCampaign?: () => void;
  recent?: readonly string[];
  archive?: { steps: number; download: (compressed?: boolean) => Promise<void> } | undefined;
};

export function CampaignResult({
  game,
  victory,
  reason,
  recent,
  archive,
  onNewCampaign,
}: CampaignResultProps & { victory: boolean; reason: string }) {
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const d = game.dungeon!;
  const quest = basicQuests.find((q) => q.id === d.questDistribution?.questId);
  const title = victory ? "战役胜利" : "战役失败";
  const scenario = victory ? "Heart of Darkness" : quest?.name;
  const tag = victory ? "campaign-victory" : "campaign-defeat";
  async function download(compressed = false) {
    if (!archive || busy) return;
    setBusy(true);
    try {
      await archive.download(compressed);
      setNotice("已发起终局存档下载，请确认文件已保存。");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "未能导出，请重试。");
    } finally {
      setBusy(false);
    }
  }
  return (
    <main
      className="campaign-end"
      data-testid={tag}
      style={{ backgroundImage: sceneArt(victory ? "hamlet" : "darkest") }}
    >
      <section aria-label={title}>
        <CampaignIcon name="mark" />
        <p className="end-quest">
          {scenario && scenario + " · "}种子 {game.seed}
          {archive && " · 第 " + archive.steps + " 步"}
        </p>
        <h1>{title}</h1>
        <p>{reason}</p>
        <ul aria-label="终局队伍">
          {campaignParty(game).map((hero) => {
            const { name } = hero;
            return (
              <li
                key={hero.id}
                data-fallen={!!hero.dead}
                data-testid={(victory ? !hero.dead : hero.dead) ? tag + "-hero" : undefined}
              >
                {name && (
                  <span aria-hidden="true">
                    <HeroFigure name={name} />
                  </span>
                )}
                <b>{partyName(game, hero.id)}</b>
                {name && <small>{name}</small>}
                {hero.dead ? (
                  <strong>阵亡</strong>
                ) : (
                  <span>
                    伤口 {hero.wounds ?? 0} · 压力 {hero.stress ?? 0}
                  </span>
                )}
              </li>
            );
          })}
        </ul>
        {!!recent?.length && (
          <details className="end-history">
            <summary>最后 {recent.length} 条记录</summary>
            <ol>
              {recent.map((line, index) => (
                <li key={index}>{line}</li>
              ))}
            </ol>
          </details>
        )}
        <div className="end-actions">
          {archive && (
            <button type="button" disabled={busy} onClick={() => void download()}>
              导出终局存档
            </button>
          )}
          {archive && typeof CompressionStream !== "undefined" && (
            <button type="button" disabled={busy} onClick={() => void download(true)}>
              导出压缩档 .gz
            </button>
          )}
          {onNewCampaign && (
            <button
              className="campaign-primary"
              type="button"
              disabled={busy}
              data-testid={tag + "-new-campaign"}
              onClick={onNewCampaign}
            >
              开新战役
            </button>
          )}
        </div>
        {archive && (
          <p className="end-note" role="status">
            {busy
              ? "正在校验终局存档…"
              : notice || "终局存档可导入回看。导出不会覆盖快捷档或存档位。"}
          </p>
        )}
      </section>
    </main>
  );
}
