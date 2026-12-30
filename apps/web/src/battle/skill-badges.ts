import type { HeroSkillCardView } from "@ddbg/engine";

function formatShuffleText(sh: { readonly direction: "push" | "pull"; readonly distance: number }) {
  return `${sh.direction === "push" ? "Push" : "Pull"} ${sh.distance}`;
}

type StatusChip = {
  readonly kind: string;
  readonly scope: "self" | "target";
  readonly amount?: number | undefined;
  readonly duration?: number | undefined;
};

type ShuffleChip = {
  readonly scope: "self" | "target";
  readonly text: string;
};

type RemovalChip = {
  readonly scope: "self" | "target";
  readonly kind: "bleed" | "blight";
};

export function collectVerifiedSkillBadges(skill: HeroSkillCardView) {
  const rules = skill.rules;
  const ignoreSet = new Set<"protection" | "guard">();
  for (const item of rules?.ignores ?? []) ignoreSet.add(item.kind);
  if (rules?.directAttack?.ignoresProtection) ignoreSet.add("protection");
  if (rules?.directAttack?.ignoresGuard) ignoreSet.add("guard");

  const statusChips: StatusChip[] = [];
  const primary =
    rules?.directAttack ?? rules?.healSupport ?? rules?.buffGuard ?? rules?.control ?? undefined;
  if (primary) {
    for (const s of primary.onHit ?? []) {
      statusChips.push({ kind: s.kind, scope: "target", amount: s.amount, duration: s.duration });
    }
    for (const s of primary.onUse ?? []) {
      statusChips.push({ kind: s.kind, scope: "self", amount: s.amount, duration: s.duration });
    }
  } else {
    for (const s of rules?.statuses ?? []) {
      statusChips.push({ kind: s.kind, scope: s.scope, amount: s.amount, duration: s.duration });
    }
  }

  const shuffleChips: ShuffleChip[] = [];
  if (rules?.directAttack?.targetShuffle) {
    shuffleChips.push({
      scope: "target",
      text: formatShuffleText(rules.directAttack.targetShuffle),
    });
  }
  if (rules?.directAttack?.selfShuffle) {
    shuffleChips.push({ scope: "self", text: formatShuffleText(rules.directAttack.selfShuffle) });
  }
  if (rules?.buffGuard?.targetShuffle) {
    shuffleChips.push({ scope: "target", text: formatShuffleText(rules.buffGuard.targetShuffle) });
  }
  if (rules?.buffGuard?.selfShuffle) {
    shuffleChips.push({ scope: "self", text: formatShuffleText(rules.buffGuard.selfShuffle) });
  }
  if (rules?.control?.selfShuffle) {
    shuffleChips.push({ scope: "self", text: formatShuffleText(rules.control.selfShuffle) });
  }
  if (shuffleChips.length === 0) {
    for (const sh of rules?.shuffle ?? []) {
      shuffleChips.push({ scope: sh.scope, text: sh.text });
    }
  }

  const removalChips: RemovalChip[] = [];
  const structuredRemovals = rules?.healSupport?.removal ?? rules?.buffGuard?.removal;
  for (const rem of structuredRemovals ?? rules?.removal ?? []) {
    for (const kind of rem.kinds) {
      removalChips.push({ scope: rem.scope, kind });
    }
  }

  return {
    ignores: [...ignoreSet],
    statuses: statusChips,
    shuffles: shuffleChips,
    removals: removalChips,
  };
}
