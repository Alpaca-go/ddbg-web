import { useId, useState } from "react";
import {
  hamletUpgradeCost,
  currentHamletHero,
  heroSkillSlotCount,
  readHeroProfile,
  recoveryBuildingLevel,
  upgradableBuildings,
  hamletServicePreview,
  previewHamletSkill,
  type guildVisitPreview,
  type GameState,
  type Command,
  type blacksmithOptions,
  hamletActionOptions,
} from "@ddbg/engine";
import { heroName, partyName, playerText } from "../../shared/hero-name";
import { CampaignIcon } from "../../card-art/campaign-art";
import { HeroPortrait } from "../../card-art/hero-portrait";
import { lookupQuirkRule, lookupDiseaseRule } from "../../shared/card-rule-catalog";
import { SkillEmblem } from "../../card-art/skill-emblem";
import { CardInspectModal, type CardInspectPayload } from "../../shared/card-inspect-modal";
import { SkillComparison, type Profile } from "../../tabletop/hero/hero-skills";
import { buildingLabels } from "../labels";
import { Stagecoach } from "./party-readiness";
import { BuildingUpgrade, buildingBenefit } from "./building-upgrade";

type SmithOption = ReturnType<typeof blacksmithOptions>[number];
type Action = ReturnType<typeof hamletActionOptions>[number];
type Send = (c: Command) => void;
const level = (n: number) => ["I", "II", "III"][n - 1] ?? "—";

type Preview = NonNullable<ReturnType<typeof hamletServicePreview>>;

function noBenefit({ hero, life, stress, service, exposure }: Preview) {
  if (exposure) return;
  if (stress !== undefined && stress >= hero.stress)
    return hero.stress === 0 ? "压力已为零" : "预计无法减压";
  if (
    life !== undefined &&
    hero.life !== undefined &&
    hero.wounds !== undefined &&
    life <= hero.life - hero.wounds
  )
    return hero.wounds === 0 ? "生命已满" : "预计无法恢复生命";
  if (service.effect === "provisions" && !service.amount) return "不会增加补给骰";
}

export function ServiceAction({
  game,
  option,
  icon,
  send,
}: {
  game: GameState;
  option: Action;
  icon: string | false | undefined;
  send: Send;
}) {
  const id = useId();
  const preview = hamletServicePreview(game, option.command);
  const warning = preview && noBenefit(preview);
  const projected = previewHamletSkill(game, option.command);
  const dangerous =
    option.command.type === "visitHamletBuilding" && option.command.serviceId === "graveyardVirtue";
  const cheaper =
    preview && !warning && (preview.life !== undefined || preview.stress !== undefined)
      ? hamletActionOptions(game)
          .map((o) => hamletServicePreview(game, o.command))
          .filter(
            (p) =>
              p &&
              p.service.building === preview.service.building &&
              p.service.effect === preview.service.effect &&
              p.total < preview.total &&
              p.life === preview.life &&
              p.stress === preview.stress &&
              p.exposure === preview.exposure,
          )
          .sort((a, b) => a!.total - b!.total)[0]
      : undefined;
  const actor = partyName(game, option.command.actorId);
  const label =
    option.command.type === "passHamletDay"
      ? "跳过" + actor + "今天的行动"
      : playerText(game, option.label).replace(
          /(De)?[Bb]uff (\d+)t/g,
          (_, negative: string | undefined, turns: string) =>
            (negative ? "减益（被敌人攻击时对方暴击值 +1）" : "增益（自身暴击值 +1）") +
            turns +
            " 回合",
        );
  const split = option.command.type === "useHamletSkill" ? label.indexOf("：") : -1;
  return (
    <button
      type="button"
      aria-label={label}
      aria-describedby={preview ? id : undefined}
      data-action={option.command.type}
      data-no-benefit={!!warning}
      data-intent={dangerous || warning ? "danger" : undefined}
      onClick={() => {
        if (
          warning &&
          preview &&
          !window.confirm(
            actor +
              warning +
              "。仍要花费 " +
              preview.total +
              " 金、用掉今天的行动并占用" +
              buildingLabels[preview.service.building] +
              "吗？",
          )
        )
          return;
        send(option.command);
      }}
    >
      {icon && <CampaignIcon name={icon} />}
      {dangerous && <b className="service-caution">压力到 10 将直接死亡</b>}
      {split > 0 ? (
        <>
          <strong className="hamlet-skill-name">{label.slice(0, split)}</strong>
          {label.slice(split + 1)}
        </>
      ) : (
        label
      )}
      {!!projected.length && (
        <small style={{ display: "block" }}>
          {projected
            .map(
              (p) =>
                partyName(game, p.id) +
                (p.before !== p.after ? " 压力 " + p.before + " → " + p.after : "") +
                (p.buff ? " 增益 +" + p.buff : "") +
                (p.debuff ? " 减益 +" + p.debuff : ""),
            )
            .join(" · ")}
        </small>
      )}
      {cheaper && preview && (
        <b className="service-caution">
          相同恢复可选 {cheaper.total} 金，省 {preview.total - cheaper.total} 金
        </b>
      )}
      {preview && (
        <ServiceEstimate id={id} game={game} option={option} preview={preview} warning={warning} />
      )}
    </button>
  );
}

function ServiceEstimate({
  id,
  game,
  option,
  preview,
  warning,
}: {
  id: string;
  game: GameState;
  option: Action;
  preview: Preview;
  warning: string | undefined;
}) {
  if (option.command.type !== "visitHamletBuilding") return null;
  const { hero, life, stress, total, service, base, exposure } = preview;
  const coins = game.dungeon!.gold;
  return (
    <span className="service-estimate" id={id}>
      <strong>
        {total === 0 ? "免费" : total + " 金"} · 余额 {coins - total} 金
        {total > base && " · 含加价 " + (total - base) + " 金"}
      </strong>
      {!!exposure && <span className="watch-party">进门须先结算 {exposure} 个伤口，结果未定</span>}
      {warning && <b className="service-caution">{warning} · 仍会占用今日行动</b>}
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

export function GuildVisit({
  actorId,
  offer,
  send,
}: {
  actorId: string;
  offer: NonNullable<ReturnType<typeof guildVisitPreview>>;
  send: Send;
}) {
  const id = useId();
  const { available, limit, missing, exposure } = offer;
  const needs = [missing?.xp && missing.xp + " XP", missing?.gold && missing.gold + " 金"]
    .filter(Boolean)
    .join("、");
  return (
    <button
      type="button"
      data-intent={available ? undefined : "danger"}
      aria-label="访问公会：永久升级英雄/技能"
      aria-describedby={id}
      onClick={() => {
        if (!available && !window.confirm("当前没有可升级项目。仍要占用公会并用掉今天的行动吗？"))
          return;
        send({ type: "visitGuild", actorId });
      }}
    >
      <CampaignIcon name="guild" />
      访问公会：永久升级英雄/技能
      <span className="service-estimate" id={id}>
        <strong>
          本次最多 {limit} 项 · 当前可选 {available} 项
        </strong>
        {!available && (
          <b className="service-caution">
            {needs ? "还差 " + needs : "没有可升级的卡"} · 访问消耗行动
          </b>
        )}
        {!!exposure && <span>进门须先结算 {exposure} 个伤口</span>}
      </span>
    </button>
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
  const currentGap = Math.max(
    0,
    heroSkillSlotCount(p.stat.level) - (p.skills?.filter((s) => s.equipped).length ?? 0),
  );
  const [compare, setCompare] = useState("");
  const [inspect, show] = useState<CardInspectPayload | null>(null);
  const selected = p.skills?.find((s) => s.base.id === compare);
  return (
    <div className="guild-overview">
      <strong>
        {heroName(p.stat.name)} {level(p.stat.level)} · {p.xp} XP
      </strong>
      {currentGap > 0 && <p>当前空槽 {currentGap} 个 · 出征前补齐</p>}
      <p>
        {next
          ? (p.xp < p.prices.hero.xp ? "下一级预览（经验不足） · " : "升级英雄 · ") +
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
            next.dodge +
            " · 技能槽 " +
            heroSkillSlotCount(p.stat.level) +
            " → " +
            heroSkillSlotCount(next.level) +
            "，届时需补选 " +
            Math.max(
              0,
              heroSkillSlotCount(next.level) - (p.skills?.filter((s) => s.equipped).length ?? 0),
            ) +
            " 招"
          : "英雄已达最高等级"}
      </p>
      <p>
        升级技能 · {p.prices.skill.xp} XP + {p.prices.skill.gold} 金 · 可选已装备或备用技能
      </p>
      {p.prices.surcharge > 0 && <p>每次升级已含首领威胁加价 {p.prices.surcharge} 金</p>}
      {!compact && (
        <>
          <p>点技能比较升级前后，查看不消耗行动。</p>
          <div className="guild-owned">
            {p.skills?.map((s) => (
              <button
                key={s.base.id}
                type="button"
                title={s.base.name + " " + level(s.base.level)}
                aria-label={"预览升级 " + s.base.name}
                disabled={!s.next}
                aria-pressed={selected === s}
                onClick={() => setCompare(selected === s ? "" : s.base.id)}
              >
                <SkillEmblem id={s.base.id} />
                <small>
                  {level(s.base.level)} {s.equipped ? "已装" : "备用"}
                </small>
              </button>
            ))}
          </div>
          {selected?.next && (
            <div className="skill-split">
              <SkillComparison compareStats label="当前" skill={selected.base} inspect={show} />
              <SkillComparison
                compareStats
                previous={selected.base}
                label="永久升级后"
                skill={selected.next}
                inspect={show}
              />
            </div>
          )}
          <CardInspectModal payload={inspect} onClose={() => show(null)} />
        </>
      )}
    </div>
  );
}

function repeated(game: GameState, option: SmithOption) {
  const prior = currentHamletHero(game)?.nextQuestSkillUpgrades?.find(
    (u) => u.originalSkillId === option.original.id,
  );
  return prior?.temporarySkillId === option.upgraded.id;
}
export function ForgePurchase({
  game,
  option,
  enabled,
  send,
}: {
  game: GameState;
  option: SmithOption;
  enabled: boolean;
  send: Send;
}) {
  const same = repeated(game, option);
  const reason = !enabled
    ? "铁匠今日不可用"
    : game.dungeon!.gold < option.cost
      ? "还差 " + (option.cost - game.dungeon!.gold) + " 金"
      : undefined;
  const warning =
    "已预约 " + option.original.name + " " + level(option.upgraded.level) + " · 本次等级不变";
  return (
    <button
      disabled={!!reason}
      title={reason}
      data-intent={same ? "danger" : undefined}
      type="button"
      className="campaign-primary"
      aria-label={option.label}
      aria-description={reason ?? (same ? warning : undefined)}
      onClick={() => {
        if (
          !same ||
          window.confirm(
            warning + "。仍要再付 " + option.cost + " 金并占用今日铁匠和本人的行动吗？",
          )
        )
          send(option.command);
      }}
    >
      {same && <b className="service-caution">{warning}</b>}
      {reason && <b className="service-caution">{reason}</b>}
      强化 {option.original.name} → {level(option.upgraded.level)} · {option.cost} 金
      {recoveryBuildingLevel(game.dungeon!, "blacksmith") === 3 && " · 补给骰 +1"}
    </button>
  );
}
function Forge({
  game,
  options,
  send,
  enabled,
}: {
  game: GameState;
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
      <p>仅限下次任务，结束后归还原卡。重复强化仍需付费。</p>
      <div className="forge-options">
        {options.map((o) => (
          <button
            key={o.original.id}
            type="button"
            onClick={() => choose(o.original.id)}
            aria-pressed={choice === o}
          >
            <SkillEmblem id={o.original.id} />
            {repeated(game, o) && "已预约 · "}
            {o.original.name} {level(o.original.level)} → {level(o.upgraded.level)}
          </button>
        ))}
      </div>
      <div className="skill-split">
        <SkillComparison compareStats label="归还卡" skill={choice.original} inspect={show} />
        <SkillComparison
          compareStats
          previous={choice.original}
          label="临时强化"
          skill={choice.upgraded}
          inspect={show}
        />
      </div>
      <ForgePurchase game={game} option={choice} enabled={enabled} send={send} />
      <CardInspectModal payload={inspect} onClose={() => show(null)} />
    </div>
  );
}

export function ServiceUpgrade({ id, game, send }: { id: string; game: GameState; send: Send }) {
  const d = game.dungeon!;
  const upgradable = upgradableBuildings.find((b) => b === id);
  const rank = upgradable && recoveryBuildingLevel(d, upgradable);
  const cost = upgradable && hamletUpgradeCost(upgradable, d);

  return (
    <>
      {" "}
      {upgradable && rank && rank < 3 && cost !== undefined && (
        <BuildingUpgrade game={game} send={send} building={upgradable} className="service-upgrade">
          建筑升至 {level(rank + 1)} 级 · {cost} 金 · {d.gold >= cost ? "不占行动" : "金币不足"}
          <br />
          {buildingBenefit(upgradable, rank)}
        </BuildingUpgrade>
      )}
    </>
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
  const current = currentHamletHero(game);
  const p = current && readHeroProfile(game, current.id);
  const disease = current?.diseaseId && lookupDiseaseRule(current.diseaseId);
  const blocked = status !== "可访问";
  return (
    <div className="service-detail">
      {p && current && id !== "stagecoach" && id !== "blacksmith" && id !== "guild" && (
        <header>
          <HeroPortrait name={p.stat.name as Parameters<typeof HeroPortrait>[0]["name"]} />
          <div>
            <b>{partyName(game, current.id)}</b> · 生命{" "}
            {Math.max(0, p.stat.life - (current.wounds ?? 0))}/{p.stat.life} · 压力 {current.stress}
            /10
          </div>
          <strong>共享 {game.dungeon!.gold} 金</strong>
        </header>
      )}
      {id === "guild" && p && <GrowthSummary profile={p} />}
      {id === "blacksmith" && <Forge game={game} options={smith} send={send} enabled={!blocked} />}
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
      {blocked && id !== "stagecoach" && status !== "暂无可升级项" && (
        <p className="town-closed">
          {status === "无可用服务"
            ? "当前英雄没有可用服务，请检查金币与英雄状况。"
            : buildingLabels[id] + status + "，请选择其他建筑。"}
        </p>
      )}
    </div>
  );
}
