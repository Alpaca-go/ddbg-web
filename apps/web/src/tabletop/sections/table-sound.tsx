import { useEffect, useRef } from "react";
import { create } from "zustand";
import type { Cue } from "./table-moment";
import type { TableAction } from "../../dungeon-sandbox/store";
import type { Impact } from "../../battle/battle-feedback";

type Bed = "embers" | "cellar";
type Track = Cue | Bed;
const settings = create(() => ({ effects: false, ambient: false, volume: 45, warning: "" }));
const sounds = new Map<Track, HTMLAudioElement>();
function track(key: Track) {
  const prior = sounds.get(key);
  if (prior) return prior;
  const clip = new Audio("/audio/" + key + ".wav");
  clip.preload = "auto";
  sounds.set(key, clip);
  return clip;
}
function start(audio: HTMLAudioElement) {
  void audio.play().catch((error: Error) => {
    if (error.name !== "AbortError")
      settings.setState({ warning: "声音未播放，请检查浏览器的音频权限。" });
  });
}
const gain = (key: Track) =>
  key === "cellar" ? 0.11 : key === "embers" ? 0.33 : key === "glass" ? 0.4 : 0.68;
function sound(key: Cue, preview = false) {
  const clip = track(key);
  clip.volume = (settings.getState().volume / 100) * gain(key) * (preview ? 0.6 : 1);
  clip.currentTime = 0;
  start(clip);
}
export function cueForAction(
  action: TableAction | undefined,
  impacts: Impact[],
  cue?: Cue,
): Cue | undefined {
  if (!action || action.kind === "undo") return;
  if (cue) return cue;
  if (action.kind === "commit") return;
  if (
    impacts.some(
      (p) => p.tone === "hit" || p.tone === "crit" || p.tone === "death" || p.tone === "riposte",
    )
  )
    return "hit";
  if (impacts.some((p) => p.tone === "heal" || p.tone === "relief")) return "glass";
  if (
    action.events.some(
      (e) =>
        e.type === "heroMoved" ||
        e.type === "monsterPositioned" ||
        e.type === "stanceChanged" ||
        e.type === "shuffleResolved" ||
        e.type === "smallMonsterDisplaced",
    )
  )
    return "step";
  if (action.events.some((e) => e.trapCheck?.outcome === "crit" || e.trapCheck?.outcome === "hit"))
    return "hit";
  if (
    action.command.type === "prepareDungeonBattle" ||
    action.command.type === "prepareDungeonMonsters" ||
    action.events.some((e) => e.type === "dungeonUpdated" && e.report?.kind === "curioDraw")
  )
    return "card";
  if (
    action.events.some(
      (e) => e.type === "provisionConsumed" || e.explorationStep?.kind === "resolved",
    )
  )
    return "step";
}
export function useTableSound(action: TableAction | undefined, bed: Bed, cue: Cue | undefined) {
  const { effects, ambient, volume } = settings();
  const last = useRef<TableAction | undefined>(undefined);
  useEffect(() => {
    if (last.current === action) return;
    last.current = action;
    if (effects && cue && !document.hidden) sound(cue, action?.kind === "preview");
  }, [action, effects, cue]);
  useEffect(() => {
    if (!ambient) return;
    const loop = track(bed);
    loop.loop = true;
    loop.volume = (settings.getState().volume / 100) * gain(bed);
    const update = () => {
      if (document.hidden) loop.pause();
      else start(loop);
    };
    update();
    document.addEventListener("visibilitychange", update);
    return () => {
      loop.pause();
      document.removeEventListener("visibilitychange", update);
    };
  }, [ambient, bed]);
  useEffect(() => {
    for (const [key, clip] of sounds) {
      clip.volume = (volume / 100) * gain(key);
      if (!effects && !clip.loop) clip.pause();
    }
  }, [volume, effects]);
  useEffect(
    () => () => {
      for (const clip of sounds.values()) clip.pause();
    },
    [],
  );
}
export function SoundControls() {
  const { effects, ambient, volume, warning } = settings();
  return (
    <div className="table-audio" role="group" aria-label="桌面声音">
      <label>
        <input
          type="checkbox"
          checked={effects}
          onChange={(e) => {
            settings.setState({ effects: e.currentTarget.checked, warning: "" });
            if (e.currentTarget.checked) sound("step");
          }}
        />
        操作音效
      </label>
      <label>
        <input
          type="checkbox"
          checked={ambient}
          onChange={(e) => settings.setState({ ambient: e.currentTarget.checked, warning: "" })}
        />
        环境声
      </label>
      <label>
        音量{" "}
        <input
          type="range"
          min="0"
          max="100"
          value={volume}
          onChange={(e) => settings.setState({ volume: e.currentTarget.valueAsNumber })}
        />
        {volume}%
      </label>
      {warning && <span role="status">{warning}</span>}
    </div>
  );
}
