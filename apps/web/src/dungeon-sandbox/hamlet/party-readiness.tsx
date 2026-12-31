import { seatOwner, usePlayers } from "../../shared/table-players";
import { useTabletopFormalUi } from "../../tabletop/tabletop-formal-ui-context";
import { AidIcon } from "../../card-art/player-aid-icon";
import {
  stagecoachRoster,
  readHeroProfile,
  canUpgradeHamletBuilding,
  hamletUpgradeCost,
  type Command,
  type GameState,
  type FormalHeroName,
} from "@ddbg/engine";
import { heroName, partyName } from "../../shared/hero-name";
import { HeroPortrait } from "../../card-art/hero-portrait";
import { lookupDiseaseRule } from "../../shared/card-rule-catalog";
import { byStance } from "../../shared/party-order";
import { campaignParty } from "../campaign-party";
import { BuildingUpgrade } from "./building-upgrade";

export function Stagecoach({ game }: { game: GameState }) {
  const pool = stagecoachRoster(game);
  if (!pool) return null;
  return (
    <section className="coach-roster" aria-label="驿站替补">
      <h4>
        可补位 {pool.remaining ?? "—"} 人 · 等待代币 {pool.waiting ?? "—"} 枚
      </h4>
      <p>
        新英雄从 I 级开始，继承驿站 {pool.xp} XP。每位消耗 1 枚代币，候选职业共{" "}
        {pool.available.length} 种。
      </p>
      {pool.revived.map((h) => (
        <p key={h.id}>
          复活 · {heroName(h.name ?? "英雄")} {h.level ?? "—"} 级 · {h.xp ?? 0} XP ·
          保留持牌，无需代币
        </p>
      ))}
      {!pool.waiting && <strong>没有等待代币，不能招募新的 I 级英雄。</strong>}
      <ol>
        {pool.available.map((name) => (
          <li key={name} data-locked={!pool.waiting}>
            <HeroPortrait name={name as FormalHeroName} />
            <span>{heroName(name)}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}

export function PartyReadiness({ game, send }: { game: GameState; send: (c: Command) => void }) {
  const d = game.dungeon!;
  const pool = stagecoachRoster(game);
  const table = usePlayers((s) => s.table);
  const seats = useTabletopFormalUi()?.seats ?? d.heroes.map((h) => h.id);
  const party = byStance(campaignParty(game));
  const eligible: string[] = [];
  const door = party.filter((h) => !h.dead && h.life !== undefined && h.wounds >= h.life);
  return (
    <section className="embark-check" aria-label="出征前队伍检查">
      <header>
        <h3>出征前队伍检查</h3>
        {!d.hamlet?.finalPreparation && (
          <span>
            可补位 {pool?.remaining ?? "—"} 人 · 等待代币 {pool?.waiting ?? "—"} · 驿站{" "}
            {pool?.xp ?? "—"} XP
          </span>
        )}
      </header>
      <ol>
        {party.map((h) => {
          const raw = d.heroes.find((hero) => hero.id === h.id)!;
          const seat = seats.indexOf(h.id);
          const owner = seatOwner(table, seat);
          const danger = door.includes(h);
          const profile = readHeroProfile(game, raw.id);
          const next = profile?.skills?.filter((s) => s.next && s.equipped).length;
          const disease = raw.diseaseId && lookupDiseaseRule(raw.diseaseId);
          if (
            !d.hamlet?.finalPreparation &&
            !h.dead &&
            next &&
            profile &&
            profile.xp >= profile.prices.skill.xp &&
            d.gold >= profile.prices.skill.gold
          )
            eligible.push(partyName(game, h.id));
          return (
            <li key={h.id} data-danger={danger}>
              {h.name && <HeroPortrait name={h.name as FormalHeroName} />}
              <div>
                <b>
                  {owner && owner + " · "}席{(seat < 0 ? d.heroes.indexOf(raw) : seat) + 1} ·{" "}
                  {partyName(game, h.id)}
                  {danger && " · 死门"}
                </b>
                <p>
                  生命 {h.life === undefined ? "—" : Math.max(0, h.life - h.wounds) + "/" + h.life}{" "}
                  · <AidIcon kind="stress" /> 压力 {h.stress}/10
                </p>
                {disease && <p>{disease.name}</p>}
                {raw.resolveCardId && <p>已有意志卡，留意心脏病</p>}
                {profile && (
                  <p>
                    经验 {profile.xp} XP · 技能 {raw.skillIds?.length ?? 0}/{profile.slots}
                  </p>
                )}
                {!!raw.nextQuestSkillUpgrades?.length && (
                  <p>
                    {d.hamlet?.finalPreparation ? "最终战强化" : "下趟临时强化"} ×{" "}
                    {raw.nextQuestSkillUpgrades.length} ·{" "}
                    {raw.nextQuestSkillUpgrades
                      .map(
                        (u) =>
                          d.battleCatalog?.skills.find((s) => s.id === u.temporarySkillId)?.name,
                      )
                      .join("、")}
                  </p>
                )}
              </div>
            </li>
          );
        })}
      </ol>
      {eligible.length > 0 && (
        <p>按当前经验和金币，{eligible.join("、")}下次访问公会时可考虑升级技能。</p>
      )}
      {door.length > 0 && (
        <p className="watch-party">
          {door.map((h) => partyName(game, h.id)).join("、")}正处于死门。再受伤可能阵亡。
        </p>
      )}
      {!d.hamlet?.finalPreparation && pool?.remaining === 0 && (
        <p className="watch-party">驿站没有可用替补。若须补员而无人可用，战役将失败。</p>
      )}
      {d.hamlet?.finalPreparation && (
        <p>最终战各形态之间不补人。确认每位英雄的生命和压力后再出发。</p>
      )}
      {!d.hamlet?.finalPreparation &&
        pool?.waiting === 0 &&
        canUpgradeHamletBuilding(game, "stagecoach") && (
          <BuildingUpgrade game={game} send={send} building="stagecoach">
            支付 {hamletUpgradeCost("stagecoach", d)} 金升级驿站 · 增加 1 枚等待代币
          </BuildingUpgrade>
        )}
      <p className="embark-help">可查看英雄详情、调整技能或使用可用饰品。风险提示不限制出征。</p>
    </section>
  );
}
