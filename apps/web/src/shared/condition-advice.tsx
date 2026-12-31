import type { GameState, PendingChoice } from "@ddbg/engine";
import { lookupQuirkRule } from "./card-rule-catalog";
import { SemanticSegmentsLines } from "./semantic-icon-badge";
import { partyName } from "./hero-name";

export function QuirkAdvice({ id, level }: { id: string; level: number }) {
  const q = lookupQuirkRule(id);
  if (!q) return null;
  const effect: Record<string, string> = {
    "Hard Skinned": "受到暴击时，所受暴击伤害减半，向上取整。",
    "On Guard": "受到攻击时，基础伤害减少 1。",
    "Weak Grip": "受到暴击伤害时，自身压力 +1。",
    Infirm: "每次接受治疗时，治疗量减少 1，最低为 0。",
    "Fast Healer": "每次接受治疗额外恢复 " + level + " 点生命。",
    "Fear of the Unknown": "结算奇物前，自身基础压力 +1。",
    Soft: "每次承受压力时，额外受到 " + level + " 点伤口。在死门时须另掷死门骰。",
    Clumsy: "受伤时，自身获得 1 回合减益。",
    Shocker: "受到暴击伤害时，自身眩晕 1 回合。",
    "Off Guard": "受伤时，自身压力 +1。",
    "Light Sensitive": "光照提升时，自身受到 " + 2 * level + " 点创伤（等级 × 2）。",
    "Early Riser": "光照提升时，自身获得 2 回合增益。",
    Nocturnal: "光照提升时，自身压力 +1。",
    "Photo Mania": "光照提升时，自身压力 −1。",
    "Warrior of Light": "光照提升时，自身恢复 " + 2 * level + " 点生命。",
    "Stress Faster": "自己吃食物时，压力 −1。",
    "Stress Eater": "自己吃食物时，压力 +1。",
    "Thick Blooded": "自身获得的腐蚀缩短 1 回合。",
    Clotter: "自身获得的流血缩短 1 回合。",
    "Hard Noggin": "自身获得的眩晕缩短 1 回合。",
    "Thin Blooded": "自己被施加腐蚀后，额外获得每回合 1 点、持续 3 回合的腐蚀。",
    Anemic: "自己被施加流血后，额外获得每回合 1 点、持续 3 回合的流血。",
    "Night Blindness": "光照降低时，自身压力 +1。",
    "Night Owl": "光照降低时，自身压力 −1。",
  };
  return effect[q.name] ? <p>{effect[q.name]}</p> : <SemanticSegmentsLines lines={q.effectLines} />;
}

export function ReturnRisk({ game }: { game: GameState }) {
  const d = game.dungeon!;
  return (
    <>
      {d.heroes.map((h) => {
        if (h.dead || d.hamletReturn?.convertedHeroIds?.includes(h.id)) return null;
        const role =
          d.hamletReturn?.resolveRoles?.[h.id] ??
          d.resolveCards?.find((c) => c.id === h.resolveCardId)?.role;
        if (
          role !== "affliction" ||
          h.quirkIds?.filter(
            (id) => d.conditions?.quirks.find((q) => q.id === id)?.polarity === "negative",
          ).length !== 3
        )
          return null;
        return (
          <strong key={h.id} role="alert" className="estate-risk">
            {partyName(game, h.id)}
            已有三张负面怪癖。回村时苦难转为第四张负面怪癖会发疯阵亡，恢复生命无法阻止。
          </strong>
        );
      })}
    </>
  );
}

export function CurioRisk({ game }: { game: GameState }) {
  const d = game.dungeon!,
    a = d.curio?.active,
    h = d.heroes.find((hero) => hero.id === a?.heroId);
  if (!a || !h || a.protected) return null;
  const rows = d.curio?.cards.find((c) => c.id === a.cardId)?.rows ?? [];
  const negatives =
    h.quirkIds?.filter((id) => lookupQuirkRule(id)?.polarity === "negative").length ?? 0;
  const pending = d.conditions?.incomingQuirk;
  const adding = rows.filter(
    (r) => r.effect?.type === "drawQuirk" && r.effect.polarity === "negative",
  ).length;
  const disease = !!h.diseaseId && rows.some((r) => r.effect?.type === "drawDisease");
  if (!disease && !(adding && negatives + adding >= 4)) return null;
  return (
    <strong className="estate-risk" role="alert">
      {partyName(game, h.id)}已有 {negatives} 张负面怪癖。
      {pending && adding > 0 ? "替换后将继续结算奇物。" : ""}
      {adding > 0 && "本卡抽取负面怪癖 ×" + adding + "。"}
      {disease && "已有疾病，再次患病会替换旧病并追加一张负面怪癖。"}
      {negatives + adding + Number(disease) >= 4 && "可能取得第四张负面怪癖，发疯永久阵亡。"}
    </strong>
  );
}
export function QuirkChoice({
  game,
  choice,
  choose,
}: {
  game: GameState;
  choice: PendingChoice;
  choose: (id: string) => void;
}) {
  const d = game.dungeon!,
    incoming = d.conditions!.incomingQuirk!;
  const level = d.heroes.find((h) => h.id === incoming.heroId)?.level ?? 1;
  return (
    <>
      <p>{partyName(game, incoming.heroId)} · 怪癖已满，选一张放弃。负面新牌必须保留。</p>
      <CurioRisk game={game} />
      <div className="estate-grid">
        {[
          incoming.cardId,
          ...choice.options.map((o) => o.id).filter((id) => id !== incoming.cardId),
        ].map((id) => {
          const fresh = id === incoming.cardId,
            q = d.conditions!.quirks.find((c) => c.id === id)!,
            opt = choice.options.find((o) => o.id === id);
          return (
            <article key={id}>
              <strong>
                {fresh ? "新" : "旧"} · {q.polarity === "negative" ? "负面" : "正面"} · {q.name}
              </strong>
              <QuirkAdvice id={id} level={level} />
              {opt ? (
                <button onClick={() => choose(id)}>
                  {fresh ? "弃新，保留原有怪癖" : "替换旧牌"} · {q.name}
                </button>
              ) : (
                <b>必须保留</b>
              )}
            </article>
          );
        })}
      </div>
    </>
  );
}
