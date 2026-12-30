import { useState } from "react";
import {
  canUpgradeHamletBuilding,
  hamletUpgradeCost,
  currentHamletHero,
  readHeroProfile,
  recoveryBuildingLevel,
  upgradableBuildings,
  hamletServicePreview,
  type GameState,
  type Command,
  type blacksmithOptions,
  type hamletActionOptions,
} from "@ddbg/engine";
import { heroName, partyName } from "../../shared/hero-name";
import { HeroPortrait } from "../../card-art/hero-portrait";
import { lookupQuirkRule, lookupDiseaseRule } from "../../shared/card-rule-catalog";
import { SkillEmblem } from "../../card-art/skill-emblem";
import { CardInspectModal, type CardInspectPayload } from "../../shared/card-inspect-modal";
import { SkillComparison, type Profile } from "../../tabletop/hero/hero-skills";
import { buildingLabels } from "../labels";
import { Stagecoach } from "./party-readiness";

type SmithOption = ReturnType<typeof blacksmithOptions>[number];
type Action = ReturnType<typeof hamletActionOptions>[number];
type Send = (c: Command) => void;
const level = (n: number) => ["I", "II", "III"][n - 1] ?? "—";

export function ServiceEstimate({ game, option }: { game: GameState; option: Action }) {
  const preview = hamletServicePreview(game, option.command);
  if (!preview || option.command.type !== "visitHamletBuilding") return null;
  const { hero, life, stress, total, service, base, exposure } = preview;
  const coins = game.dungeon!.gold;
  return (
    <span className="service-estimate">
      <strong>
        {total === 0 ? "免费" : total + " 金"} · 余额 {coins - total} 金
        {total > base && " · 含加价 " + (total - base) + " 金"}
      </strong>
      {!!exposure && <span className="watch-party">进门须先结算 {exposure} 个伤口，结果未定</span>}
      {stress !== undefined && (
        <span>
          压力 {hero.stress} → {stress}
        </span>
      )}
      {life !== undefined && hero.life !== undefined && (
        <span>
          生命 {Math.max(0, hero.life - (hero.wounds ?? 0))} → {life}/{hero.life} · 未计可选饰品
        </span>
      )}
      {service.effect === "disease" && hero.diseaseId && (
        <span>移除 {lookupDiseaseRule(hero.diseaseId)?.name ?? "疾病"}</span>
      )}
      {service.effect === "quirks" &&
        option.command.quirkIds.map((id) => {
          const rule = lookupQuirkRule(id);
          return (
            rule && (
              <span key={id}>
                {rule.polarity === "positive" ? "正面" : "负面"} · {rule.name}
              </span>
            )
          );
        })}
      {service.effect === "positiveQuirk" && <span>结算后公开抽到的怪癖</span>}
      {service.effect === "provisions" && (
        <span>
          个人奖励补给骰 {hero.nextQuestProvisionDice ?? 0} →{" "}
          {(hero.nextQuestProvisionDice ?? 0) + service.amount}
        </span>
      )}
    </span>
  );
}

export function GrowthSummary({
  profile: p,
  compact = false,
}: {
  profile: Profile;
  compact?: boolean;
}) {
  const next = p.nextStat;
  return (
    <div className="guild-overview">
      <strong>
        {heroName(p.stat.name)} {level(p.stat.level)} · {p.xp} XP
      </strong>
      <p>
        {next
          ? "升级英雄 · " +
            p.prices.hero.xp +
            " XP + " +
            p.prices.hero.gold +
            " 金 · 生命 " +
            p.stat.life +
            " → " +
            next.life +
            " · 闪避 " +
            p.stat.dodge +
            " → " +
            next.dodge
          : "英雄已达最高等级"}
      </p>
      <p>
        升级技能 · {p.prices.skill.xp} XP + {p.prices.skill.gold} 金 · 可选已装备或备用技能
      </p>
      {p.prices.surcharge > 0 && <p>每次升级已含首领威胁加价 {p.prices.surcharge} 金</p>}
      {!compact && (
        <div className="guild-owned">
          {p.skills?.map((s) => (
            <span key={s.base.id} title={s.base.name + " " + level(s.base.level)}>
              <SkillEmblem id={s.base.id} />
              <small>
                {level(s.base.level)} {s.equipped ? "已装" : "备用"}
              </small>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

function Forge({
  options,
  send,
  enabled,
}: {
  options: SmithOption[];
  send: Send;
  enabled: boolean;
}) {
  const [selected, choose] = useState("");
  const [inspect, show] = useState<CardInspectPayload | null>(null);
  const choice = options.find((o) => o.original.id === selected) ?? options[0];
  if (!choice) return null;
  return (
    <div className="forge-panel">
      <p>只强化下次任务的已装备技能，任务结束归还原卡。重复强化同一项也要付费。</p>
      <div className="forge-options">
        {options.map((o) => (
          <button
            key={o.original.id}
            type="button"
            onClick={() => choose(o.original.id)}
            aria-pressed={choice === o}
          >
            <SkillEmblem id={o.original.id} />
            {o.original.name} {level(o.original.level)} → {level(o.upgraded.level)}
          </button>
        ))}
      </div>
      <div className="skill-split">
        <SkillComparison label="归还卡" skill={choice.original} inspect={show} />
        <SkillComparison label="临时强化" skill={choice.upgraded} inspect={show} />
      </div>
      <button
        disabled={!enabled}
        type="button"
        className="campaign-primary"
        onClick={() => send(choice.command)}
      >
        {choice.label}
      </button>
      <CardInspectModal payload={inspect} onClose={() => show(null)} />
    </div>
  );
}

export function BuildingService({
  id,
  game,
  send,
  status,
  smith,
  go,
}: {
  id: string;
  game: GameState;
  send: Send;
  status: string;
  smith: SmithOption[];
  go: (building: string) => void;
}) {
  const d = game.dungeon!;
  const current = currentHamletHero(game);
  const p = current && readHeroProfile(game, current.id);
  const upgradable = upgradableBuildings.find((b) => b === id);
  const rank = upgradable && recoveryBuildingLevel(d, upgradable);
  const cost = upgradable && hamletUpgradeCost(upgradable, d);
  const disease = current?.diseaseId && lookupDiseaseRule(current.diseaseId);
  const blocked = status !== "可访问";
  return (
    <div className="service-detail">
      {p && current && id !== "stagecoach" && (
        <header>
          <HeroPortrait name={p.stat.name as Parameters<typeof HeroPortrait>[0]["name"]} />
          <div>
            <b>{partyName(game, current.id)}</b> · 生命{" "}
            {Math.max(0, p.stat.life - (current.wounds ?? 0))}/{p.stat.life} · 压力 {current.stress}
            /10
          </div>
          <strong>共享 {d.gold} 金</strong>
        </header>
      )}
      {id === "guild" && p && <GrowthSummary profile={p} />}
      {id === "blacksmith" && <Forge options={smith} send={send} enabled={!blocked} />}
      {id === "stagecoach" && <Stagecoach game={game} />}
      {id === "sanitarium" && current && (
        <>
          <p>{disease ? "可治疗疾病 · " + disease.name : "当前英雄没有疾病。"}</p>
          {!!current.quirkIds?.length && (
            <p>
              怪癖{" "}
              {current.quirkIds
                .map((q) => lookupQuirkRule(q)?.name)
                .filter(Boolean)
                .join("、")}{" "}
              <button type="button" onClick={() => go("abbey")}>
                前往修道院移除
              </button>
            </p>
          )}
        </>
      )}
      {id === "abbey" && <p>可指定移除正面或负面怪癖。获得新怪癖时由系统按规则抽取。</p>}
      {id === "nomadWagon" && <p>访问后公开商品。可先出售一件，再购买一件。支付后选择由谁装备。</p>}
      {id === "survivalist" && <p>奖励补给骰在下一次出征时掷出。</p>}
      {id === "tavern" && <p>减压预览已计入当前英雄与首领威胁的修正。</p>}
      {id === "graveyard" && <p>获得美德后，下次压力达到 10 时会死亡。</p>}
      {blocked && id !== "stagecoach" && (
        <p className="town-closed">
          {status === "无可用服务"
            ? "当前英雄没有可用服务，请检查金币与英雄状况。"
            : buildingLabels[id] + status + "，请选择其他建筑。"}
        </p>
      )}
      {upgradable && rank && rank < 3 && (
        <button
          type="button"
          className="service-upgrade"
          disabled={!canUpgradeHamletBuilding(game, upgradable)}
          onClick={() => send({ type: "upgradeHamletBuilding", building: upgradable })}
        >
          升至 {level(rank + 1)} 级 · {cost} 金
          {upgradable === "stagecoach" ? " · 增加 1 枚等待代币" : ""} · 不消耗英雄行动
        </button>
      )}
    </div>
  );
}
