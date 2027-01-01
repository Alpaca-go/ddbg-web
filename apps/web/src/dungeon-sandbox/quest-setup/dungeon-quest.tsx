import { PartyTactics } from "./party-tactics";
import { newExpeditionPlan, regionNames, type ExpeditionPlan } from "./expedition-settings";
import { ModeStats } from "./expedition-summary";
import { TablePlayersButton } from "../../shared/table-players-button";
import { seatOwner, usePlayers } from "../../shared/table-players";
import { heroTitles } from "../../shared/hero-name";
import { useEffect, useState } from "react";
import {
  embarkRosterSlotIndexForStance,
  moveEmbarkRosterSeatToSlot,
  type EmbarkRosterSlotIndex,
} from "../../../../../packages/engine/src/shared/hamlet/embark-roster-slots";
import type { QuestParty, DungeonState, ContentPackId } from "@ddbg/engine";
import { roster } from "virtual:embark-roster";
import { FormalFrame, FormalCenter, useFormalTools } from "../../tabletop/formal-frame";
import { TabletopTopBar } from "../../tabletop/sections/tabletop-top-bar";
import { createFormalDisplayState } from "../../tabletop/phase/formal-display-state";
import { QUEST_SETUP_STEP } from "../../tabletop/phase/flow-phase";
import { clearDraft, readDraft, reloadWithDraft } from "./embark-recovery";
import { EmbarkPosition } from "./embark-position";
import { EmbarkSkillIconPicker } from "./embark-skill-icon-picker";
import { QuestSaveControls } from "../save/quest-save-controls";
import { scheduleDraftCompaction } from "../save/automatic-storage";
import type { Restore } from "../save/save-mark";
import { sceneArt, CampaignIcon } from "../../card-art/campaign-art";
import { EmbarkHeroToken } from "./embark-hero-picker";
import "./embark.css";
import {
  applyRosterSlotsToParty,
  assignEmbarkRosterSlotForSeat,
  defaultPartyNames,
  formalHeroLevel1Skills,
  formalPartySlot,
  stanceLabels,
  stanceFit,
  toggleEmbarkSkillIds,
} from "./formal-party";

const { contentPacks: CONTENT_PACKS } = roster;
const setup = createFormalDisplayState();

export function DungeonQuest({ sandbox = false }: { sandbox?: boolean }) {
  const table = usePlayers((s) => s.table);
  const [entry, setEntry] = useState<typeof import("../campaign-entry") | null>(null);
  const [started, setStarted] = useState(false);
  const [draft] = useState(readDraft);
  useEffect(clearDraft, []);
  useEffect(() => (sandbox ? undefined : scheduleDraftCompaction()), [sandbox]);
  const [plan, setPlan] = useState<ExpeditionPlan | null>(draft?.plan ?? null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [mode, setMode] = useState<DungeonState["mode"]>(draft?.mode ?? "standard");
  const [contentPacks, setContentPacks] = useState<ContentPackId[]>(
    draft?.contentPacks ?? ["core"],
  );
  const tools = useFormalTools();
  const [party, setParty] = useState<QuestParty>(
    () =>
      draft?.party ??
      defaultPartyNames.map((name, index) => {
        const slot = formalPartySlot(name, index);
        if (sandbox || name !== "VESTAL") return slot;
        const skills = formalHeroLevel1Skills(name);
        const heal = skills.find((s) => s.heal && s.stances.includes(slot.stance));
        const swap = skills.find(
          (s) => slot.skillIds.includes(s.id) && !s.stances.includes(slot.stance),
        );
        return heal && swap && !slot.skillIds.includes(heal.id)
          ? { ...slot, skillIds: slot.skillIds.map((id) => (id === swap.id ? heal.id : id)) }
          : slot;
      }),
  );
  const [skillsConfirmedBySeat, setSkillsConfirmedBySeat] = useState(
    () => draft?.skillsConfirmedBySeat ?? [false, false, false, false],
  );
  const [editing, setEditing] = useState<number | "all" | null>(null);
  const [skillHost, setSkillHost] = useState<HTMLDivElement | null>(null);
  const [pickedSeat, pick] = useState<number | null>(null);
  const rosterSlotBySeat = party.map((hero) => embarkRosterSlotIndexForStance(hero.stance));
  const partyNames = party.map(
    (hero) => roster.heroes.find((entry) => entry.heroStatId === hero.heroStatId)!.name,
  );
  const moveRosterSeat = (fromSeat: number, toSlot: EmbarkRosterSlotIndex) => {
    const next = moveEmbarkRosterSeatToSlot(rosterSlotBySeat, fromSeat, toSlot);
    setParty((partyState) => applyRosterSlotsToParty(partyState, next));
  };
  const loadEntry = async () => {
    try {
      return await import("../campaign-entry");
    } catch {
      setError("战役加载失败，请在恢复网络后重新加载。");
      return null;
    }
  };
  const restore: Restore = async (json, source, options) => {
    const campaign = entry ?? (await loadEntry());
    if (!campaign) throw new Error("读档模块加载失败，当前编队已保留。");
    const loaded = await campaign.restoreQuest(json, source, options);
    if (loaded) {
      setEntry(campaign);
      setStarted(true);
    }
    return loaded;
  };
  const prepare = async () => {
    if (error) {
      try {
        reloadWithDraft({ party, mode, skillsConfirmedBySeat, contentPacks, plan });
      } catch {
        setError("浏览器无法暂存编队，已取消刷新。");
      }
      return;
    }
    if (!plan) setPlan(newExpeditionPlan(window.location.search, sandbox));
    setLoading(true);
    setEntry(await loadEntry());
    setLoading(false);
  };
  if (entry && started) return <entry.CampaignSession sandbox={sandbox} />;
  if (entry && plan)
    return (
      <entry.QuestExpedition
        sandbox={sandbox}
        mode={mode}
        contentPacks={contentPacks}
        party={party}
        partyNames={partyNames}
        tools={tools}
        plan={plan}
        onBack={(next) => {
          setPlan(next);
          setEntry(null);
        }}
        onStart={() => setStarted(true)}
        restore={restore}
      />
    );

  const stygianHint =
    "核心 17 张普通房间使用 Stygian 卡" +
    (contentPacks.some((id) => id !== "core") ? "，所选扩展各替换九张普通房" : "") +
    "。Boss 房不替换，有 Boss 能力卡的角色技能暴击 +1。";
  const incomplete = partyNames.filter((_, i) => party[i]!.skillIds.length !== 3);
  const fits = party.map((hero, i) => stanceFit(partyNames[i]!, hero.skillIds, hero.stance));
  const ready = fits.flatMap((fit) => fit.picked);
  const healing = ready.filter((s) => s.heal).length;
  const warnings = fits.flatMap((fit, i) =>
    fit.count
      ? []
      : [
          heroTitles[partyNames[i]!]! +
            "建议" +
            (fit.bestCount ? "换到" + fit.best + "位" : "更换技能"),
        ],
  );
  return (
    <FormalFrame tools={tools} flowPhase="questSetup" scene="road">
      <TabletopTopBar
        {...tools}
        phase="questSetup"
        stepText={QUEST_SETUP_STEP}
        quest={setup.quest}
        battle={setup.battle}
        formalResources={{
          gold: undefined,
          light: undefined,
          round: undefined,
          stagecoachXp: undefined,
        }}
      />
      <FormalCenter flowPhase="questSetup">
        <main className="muster" aria-busy={loading}>
          <header className="muster-heading">
            <h1>{sandbox ? "自由选关 · 建队" : "开局建队"}</h1>
            <p aria-live="polite">
              {pickedSeat !== null
                ? "已选" + heroTitles[partyNames[pickedSeat]!] + "，点另一席换位，再点本席取消"
                : editing !== null
                  ? "每人选 3 招，点未选技能可直接替换。数字表示各位置可用招数。"
                  : "点英雄换人，点技能换招，拖动席位换位。"}
              <button type="button" className="muster-guide" onClick={tools.openGuide}>
                新手指引
              </button>
            </p>
          </header>
          <form
            id="muster-form"
            data-testid="embark-party-roster"
            onKeyDown={(e) => {
              if (e.key === "Escape" && !e.currentTarget.querySelector("dialog[open]")) {
                if (pickedSeat === null) setEditing(null);
                pick(null);
              }
            }}
            inert={loading}
            onSubmit={(event) => {
              event.preventDefault();
              if ((error || !incomplete.length) && !loading) void prepare();
            }}
          >
            <div className="embark-party-grid" data-testid="embark-party-grid">
              {party
                .map((hero, index) => ({ hero, index }))
                .sort((a, b) => rosterSlotBySeat[b.index]! - rosterSlotBySeat[a.index]!)
                .map(({ hero, index }) => {
                  const name = partyNames[index]!;
                  const locked = skillsConfirmedBySeat[index]!;
                  const expanded = editing === index || editing === "all";
                  const player = seatOwner(table, index);
                  return (
                    <fieldset
                      className="embark-seat-column"
                      data-editing={editing === "all"}
                      data-single={editing === index}
                      data-linked={pickedSeat === index}
                      data-warning={fits[index]!.count === 0}
                      key={index}
                      aria-label={`席位 ${index + 1} · ${stanceLabels[hero.stance]}`}
                    >
                      {player && (
                        <span className="setup-owner" title={player}>
                          {player}
                        </span>
                      )}
                      <EmbarkHeroToken
                        seatIndex={index}
                        heroName={name}
                        stance={hero.stance}
                        selectedSkills={hero.skillIds}
                        partyNames={partyNames}
                        heroLocked={locked}
                        slots={party}
                        lockedSeats={skillsConfirmedBySeat}
                        onSelect={(next) => {
                          const other = partyNames.indexOf(next);
                          if (other >= 0) {
                            if (locked || skillsConfirmedBySeat[other]) return;
                            setParty(
                              party.map((h, i) =>
                                i === index || i === other
                                  ? { ...party[i === index ? other : index]!, stance: h.stance }
                                  : h,
                              ),
                            );
                            return;
                          }
                          setParty(
                            party.map((h, i) =>
                              i === index
                                ? { ...formalPartySlot(next, index), stance: h.stance }
                                : h,
                            ),
                          );
                        }}
                      />
                      <EmbarkPosition
                        seat={index}
                        slot={rosterSlotBySeat[index]!}
                        title={heroTitles[name]}
                        stance={stanceLabels[hero.stance]}
                        selected={pickedSeat}
                        select={pick}
                        onMoveRosterSeat={moveRosterSeat}
                      />
                      <div
                        className="embark-seat-skills"
                        role="group"
                        aria-label={`${name} 起始技能（已选 ${hero.skillIds.length}/3）`}
                      >
                        <EmbarkSkillIconPicker
                          editor={editing === index ? skillHost : null}
                          editing={expanded}
                          onEdit={
                            editing === "all"
                              ? undefined
                              : () => setEditing(expanded ? null : index)
                          }
                          key={name}
                          seatIndex={index}
                          heroName={name}
                          skills={formalHeroLevel1Skills(name)}
                          selectedSkillIds={hero.skillIds}
                          skillsConfirmed={locked}
                          stance={hero.stance}
                          counts={fits[index]!.counts}
                          onMove={(stance) => {
                            pick(null);
                            moveRosterSeat(index, embarkRosterSlotIndexForStance(stance));
                          }}
                          onAuto={() =>
                            moveRosterSeat(
                              index,
                              assignEmbarkRosterSlotForSeat(
                                index,
                                hero.skillIds,
                                rosterSlotBySeat,
                                skillsConfirmedBySeat,
                              ).rosterSlot,
                            )
                          }
                          onSkillsConfirmedChange={(confirmed) => {
                            setSkillsConfirmedBySeat((prev) =>
                              prev.map((value, i) => (i === index ? confirmed : value)),
                            );
                          }}
                          onToggleSkill={(id, replace) =>
                            setParty(
                              party.map((h, i) =>
                                i === index
                                  ? {
                                      ...h,
                                      skillIds: replace
                                        ? h.skillIds.map((s) => (s === replace ? id : s))
                                        : toggleEmbarkSkillIds(h.skillIds, id),
                                    }
                                  : h,
                              ),
                            )
                          }
                        />
                      </div>
                    </fieldset>
                  );
                })}
            </div>
            <div className="muster-controls">
              <button
                type="button"
                className="edit-party"
                aria-expanded={editing === "all"}
                onClick={() => setEditing(editing === "all" ? null : "all")}
              >
                {editing === "all" ? "收起调整" : "全队调整技能与站位"}
              </button>
              <div className="formation-brief">
                <span aria-live="polite">姿态符合 {ready.length}/12</span>
                <PartyTactics
                  party={party}
                  names={partyNames}
                  healing={healing}
                  locked={skillsConfirmedBySeat}
                  onApply={(next) => {
                    pick(null);
                    setParty(next);
                  }}
                />
              </div>
            </div>
          </form>
          <div className="muster-editor" ref={setSkillHost} />
          <aside
            className="campaign-settings"
            aria-label="战役设置"
            inert={typeof editing === "number"}
          >
            <h2>
              <CampaignIcon name="map" />
              战役设置
            </h2>
            <div role="group" className="embark-mode-toggle" aria-label="任务模式">
              {(["radiant", "standard", "stygian"] as const).map((value) => (
                <button
                  type="button"
                  key={value}
                  data-testid={`embark-mode-${value}`}
                  aria-pressed={mode === value}
                  onClick={() => setMode(value)}
                >
                  {value === "radiant" ? "Radiant" : value === "standard" ? "标准模式" : "Stygian"}
                </button>
              ))}
            </div>
            <div className="mode-overview" aria-live="polite">
              <ModeStats mode={mode} />
              <p className="embark-roster-hint">
                <strong>
                  {mode === "radiant"
                    ? "新手推荐 · 补给更充裕。"
                    : mode === "standard"
                      ? "常规挑战。"
                      : "高难挑战。"}
                </strong>
                {mode === "stygian" ? (
                  <span data-testid="embark-stygian-warning">{stygianHint}</span>
                ) : (
                  "使用标准房间卡。"
                )}
              </p>
            </div>
            <fieldset aria-label="战役内容包" data-testid="campaign-content-packs">
              <legend>战役内容包</legend>
              {CONTENT_PACKS.map((pack) => (
                <label
                  key={pack.id}
                  className="region-choice"
                  title={pack.description}
                  style={{
                    backgroundImage: `linear-gradient(90deg, #090706ef, #0b090735 68%, #08070699),${sceneArt(pack.id === "core" ? "ruins" : pack.id, "region")}`,
                  }}
                >
                  <strong>{pack.id === "core" ? "核心包" : regionNames[pack.id]}</strong>
                  <span>{pack.id === "core" ? "Ruins" : pack.name}</span>
                  <input
                    type="checkbox"
                    data-testid={`content-pack-${pack.id}`}
                    checked={contentPacks.includes(pack.id)}
                    disabled={pack.id === "core"}
                    onChange={(event) => {
                      setPlan((prev) => prev && { ...prev, drawnMode: null });
                      const checked = event.currentTarget.checked;
                      setContentPacks((previous) =>
                        checked ? [...previous, pack.id] : previous.filter((id) => id !== pack.id),
                      );
                    }}
                  />
                </label>
              ))}
            </fieldset>
            <p>全部英雄可选，出征后锁定地点。</p>
          </aside>
          <footer className="embark-party-footer">
            <QuestSaveControls restore={restore} />
            <div className="muster-next">
              {error ? (
                <p role="alert">{error}</p>
              ) : incomplete.length > 0 ? (
                <p role="alert">
                  {incomplete.map((name) => heroTitles[name]).join("、")}还需选满 3 项技能
                </p>
              ) : warnings.length ? (
                <p className="party-warning" role="alert">
                  {warnings.join("，")}，或调整技能后再出发。也可继续。
                </p>
              ) : null}
              <button
                type="submit"
                form="muster-form"
                className="campaign-primary"
                data-testid="embark-begin-btn"
                aria-label={!loading && !error ? "前往出征准备" : undefined}
                disabled={loading || (!error && incomplete.length > 0)}
              >
                {loading ? "正在加载出征准备…" : error ? "保留编队并重新加载" : "前往出征准备"}
              </button>
            </div>
          </footer>
          <div className="training-link">
            <TablePlayersButton heroes={partyNames.map((n) => heroTitles[n])} />
            <details
              className="sandbox-menu"
              onBlur={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget))
                  event.currentTarget.open = false;
              }}
              onKeyDown={(event) => {
                if (event.key === "Escape") {
                  event.currentTarget.open = false;
                  event.currentTarget.querySelector("summary")?.focus();
                }
              }}
            >
              <summary>练习与自由选关</summary>
              <div>
                <a href="/?view=battle" aria-label="打开战斗沙盒">
                  战斗沙盒
                </a>
                <a href="/?view=quest-sandbox">自由选关</a>
              </div>
            </details>
          </div>
        </main>
      </FormalCenter>
    </FormalFrame>
  );
}
