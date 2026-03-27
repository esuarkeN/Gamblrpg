import type {
  ActionOption,
  EventMetadata,
  OutcomeEffects,
  Tone,
  WheelSegment,
} from "../../domain/game";
import { formatTier } from "../../components/run/encounter/encounterText";

export function summarizeChances(action: ActionOption | null): Record<Tone, number> {
  const summary: Record<Tone, number> = {
    jackpot: 0,
    good: 0,
    mixed: 0,
    bad: 0,
    disaster: 0,
  };
  if (!action) {
    return summary;
  }
  for (const segment of action.wheelSegments) {
    summary[segment.tone] += segment.chance;
  }
  return summary;
}

export function formatPercent(value: number): string {
  return `${Math.round(value * 100)}%`;
}

export function describeActionOdds(action: ActionOption | null): string {
  if (!action) {
    return "Select an action to compare odds.";
  }

  const summary = summarizeChances(action);
  const positive = summary.jackpot + summary.good;
  const risk = summary.bad + summary.disaster;
  const topSegment = sortByChanceDesc(action.wheelSegments)[0];
  const parts: string[] = [];

  if (positive > 0) {
    parts.push(`Positive ${formatPercent(positive)}`);
  }
  if (summary.mixed > 0) {
    parts.push(`Mixed ${formatPercent(summary.mixed)}`);
  }
  if (risk > 0) {
    parts.push(`Risk ${formatPercent(risk)}`);
  }
  if (topSegment) {
    parts.push(`Top ${topSegment.label} ${formatPercent(topSegment.chance)}`);
  }

  return parts.join(" | ");
}

export function formatActionStakes(metadata: EventMetadata | undefined): string {
  if (!metadata) {
    return "Select an action to compare stakes.";
  }

  const encounterTier = formatTier(metadata.encounterTier) ?? "Unknown";
  const hpTier = formatTier(metadata.hpTier) ?? "Unknown";
  return `${encounterTier} stakes / ${hpTier} health`;
}

export function formatLuckPushPreview(currentLuck: number, luckPush: number): string {
  if (luckPush <= 0) {
    return `No luck spent. You stay at ${currentLuck} luck.`;
  }

  if (currentLuck < luckPush) {
    return `Need ${luckPush - currentLuck} more luck for push ${luckPush}.`;
  }

  return `Spend ${luckPush} luck now, leaving ${currentLuck - luckPush}.`;
}

function formatSignedPercentDelta(value: number): string {
  const rounded = Math.round(value * 100);
  return `${rounded >= 0 ? "+" : ""}${rounded}%`;
}

export function describeLuckPushDelta(
  baseAction: ActionOption | null,
  pushedAction: ActionOption | null,
): string {
  if (!pushedAction) {
    return "Pick an action to preview luck push changes.";
  }

  if (!baseAction) {
    return "Base odds unavailable for comparison.";
  }

  const base = summarizeChances(baseAction);
  const pushed = summarizeChances(pushedAction);
  const positiveDelta = pushed.jackpot + pushed.good - (base.jackpot + base.good);
  const riskDelta = pushed.bad + pushed.disaster - (base.bad + base.disaster);
  const mixedDelta = pushed.mixed - base.mixed;

  return [
    `Positive ${formatSignedPercentDelta(positiveDelta)}`,
    `Mixed ${formatSignedPercentDelta(mixedDelta)}`,
    `Risk ${formatSignedPercentDelta(riskDelta)}`,
  ].join(" | ");
}

export function describeOutcomeEffects(effects: OutcomeEffects): string {
  const parts: string[] = [];

  if (effects.gold) {
    parts.push(`${effects.gold > 0 ? "+" : ""}${effects.gold} gold`);
  }
  if (effects.hp) {
    parts.push(`${effects.hp > 0 ? "+" : ""}${effects.hp} HP`);
  }
  if (effects.luck) {
    parts.push(`${effects.luck > 0 ? "+" : ""}${effects.luck} luck`);
  }
  if (effects.xp) {
    parts.push(`${effects.xp > 0 ? "+" : ""}${effects.xp} XP`);
  }
  if (effects.corruption) {
    parts.push(`${effects.corruption > 0 ? "+" : ""}${effects.corruption} corruption`);
  }
  if (effects.ward) {
    parts.push(`${effects.ward > 0 ? "+" : ""}${effects.ward} ward`);
  }
  if (effects.floors) {
    parts.push(`${effects.floors > 0 ? "+" : ""}${effects.floors} floor`);
  }
  if (effects.relic) {
    parts.push("relic chance");
  }
  if (effects.attributes) {
    for (const [attribute, amount] of Object.entries(effects.attributes)) {
      if (!amount) {
        continue;
      }
      parts.push(`${amount > 0 ? "+" : ""}${amount} ${attribute}`);
    }
  }

  return parts.length > 0 ? parts.join(", ") : "No direct stat swing.";
}

export function scoreActionFlow(action: ActionOption): number {
  const summary = summarizeChances(action);
  return (
    summary.jackpot * 2.2 +
    summary.good * 1.35 +
    summary.mixed * 0.3 -
    summary.bad * 0.9 -
    summary.disaster * 1.6
  );
}

export function sortByChanceDesc(segments: WheelSegment[]): WheelSegment[] {
  return [...segments].sort((left, right) => right.chance - left.chance);
}
