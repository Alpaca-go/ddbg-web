import { usePlayers, seatOwner } from "../../shared/table-players";
import { Journey } from "./journey";
import { AidIcon } from "../../card-art/player-aid-icon";
import { useState, type ReactNode } from "react";
import type { GameState } from "@ddbg/engine";
import { basicQuests } from "../../../../../packages/data/src/shared/quests/basic-quests";
import { CampaignIcon, HeroFigure, sceneArt } from "../../card-art/campaign-art";
import { partyName } from "../../shared/hero-name";
import { campaignParty } from "../campaign-party";
import type { EndingHighlight } from "./ending-highlight";

export type CampaignResultProps = {
  game: GameState;
  overview?: ReactNode;
  journal?: import("@ddbg/engine").CampaignJournal;
  onNewCampaign?: () => void;
  recent?: readonly string[];
  highlight?: EndingHighlight | undefined;
  archive?:
    | {
        endingNotice?: string;
        recoveryStep?: number;
        steps: number;
        download: (compressed?: boolean) => Promise<void>;
      }
    | undefined;
};

export function CampaignResult({
  overview,
  journal,
  game,
  victory,
  reason,
  recent,
  highlight,
  archive,
  onNewCampaign,
}: CampaignResultProps & { victory: boolean; reason: string }) {
  const table = usePlayers((s) => s.table);
  const seats = journal?.seats ?? game.dungeon!.heroes.map((h) => h.id);
  const party = campaignParty(game).sort((a, b) => seats.indexOf(a.id) - seats.indexOf(b.id));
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
        <p>{!victory && highlight ? "本次战役结束，不再回村。" : reason}</p>
        {highlight && (
          <p className="end-highlight">
            <b>{highlight.label}</b> {highlight.text}
          </p>
        )}
        <ul aria-label="终局队伍">
          {party.map((hero, i) => {
            const { name, life, wounds, stress } = hero;
            const remaining = life === undefined ? undefined : Math.max(0, life - wounds);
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
                <small>
                  席 {i + 1} {seatOwner(table, i)}
                </small>
                <b>{partyName(game, hero.id)}</b>
                {name && <small>{name}</small>}
                {hero.dead ? (
                  <strong>阵亡</strong>
                ) : (
                  <span className="end-vitals">
                    {life !== undefined && life > 0 && (
                      <span>
                        生命 {remaining}/{life} {remaining === 0 && <strong>死门</strong>}
                      </span>
                    )}
                    <span>
                      <AidIcon kind="wound" /> 伤口 {wounds} · <AidIcon kind="stress" /> 压力{" "}
                      {stress}
                    </span>
                  </span>
                )}
              </li>
            );
          })}
        </ul>
        {journal && <Journey game={game} journal={journal} />}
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
          {overview}
          {archive && (
            <button
              className="campaign-primary"
              type="button"
              disabled={busy}
              onClick={() => void download()}
            >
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
            {archive.endingNotice}
            {busy
              ? "正在校验终局存档…"
              : notice ||
                (archive.recoveryStep !== undefined &&
                archive.recoveryStep >= 0 &&
                archive.recoveryStep < archive.steps
                  ? "可继续的备份在第 " + archive.recoveryStep + " 步。"
                  : "") + "导出终局存档可长期保留本次战报。"}
          </p>
        )}
      </section>
    </main>
  );
}
