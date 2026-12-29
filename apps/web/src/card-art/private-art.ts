export type ArtSources = Record<"print" | "campaign" | "icons" | "extras", boolean>;
const none: ArtSources = { print: false, campaign: false, icons: false, extras: false };

export function readArtSources(data: unknown): ArtSources {
  if (!data || typeof data !== "object") return none;
  const flags = data as Partial<ArtSources>;
  return {
    print: flags.print === true,
    campaign: flags.campaign === true,
    icons: flags.icons === true,
    extras: flags.extras === true,
  };
}

// 服务端渲染和目录工具只生成资源路径。网页进入视图前与首屏模块并行探测一次。
export let art: ArtSources = { print: true, campaign: true, icons: true, extras: true };
export async function discoverArt() {
  if (typeof window === "undefined") return;
  try {
    const response = await fetch("/ddbg-art.json", { signal: AbortSignal.timeout(2000) });
    art =
      response.ok && response.headers.get("Content-Type")?.startsWith("application/json")
        ? readArtSources(await response.json())
        : none;
  } catch {
    art = none;
  }
}
