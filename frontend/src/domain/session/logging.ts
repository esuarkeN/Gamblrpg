import {
  CHARACTER_ATTRIBUTE_KEYS,
  CHARACTER_ATTRIBUTE_LABELS,
  type ActionEvent,
  type OutcomeDelta,
} from "../game/types";
import type { LogEntry } from "./types";

export const INITIAL_LOG: LogEntry = {
  id: 0,
  title: "Run Started",
  text: "Pick a tile, survive the road, then decide what to do when you arrive.",
  tone: "mixed",
};

export function formatDelta(delta: OutcomeDelta): string {
  const parts: string[] = [];
  if (delta.gold !== 0) {
    parts.push(`${delta.gold > 0 ? "+" : ""}${delta.gold} gold`);
  }
  if (delta.hp !== 0) {
    parts.push(`${delta.hp > 0 ? "+" : ""}${delta.hp} HP`);
  }
  if (delta.luck !== 0) {
    parts.push(`${delta.luck > 0 ? "+" : ""}${delta.luck} luck`);
  }
  if (delta.xp !== 0) {
    parts.push(`${delta.xp > 0 ? "+" : ""}${delta.xp} XP`);
  }
  if (delta.corruption !== 0) {
    parts.push(`${delta.corruption > 0 ? "+" : ""}${delta.corruption} corruption`);
  }
  if (delta.ward !== 0) {
    parts.push(`${delta.ward > 0 ? "+" : ""}${delta.ward} ward`);
  }
  if (delta.floors > 1) {
    parts.push(`+${delta.floors - 1} extra floor`);
  }
  for (const attribute of CHARACTER_ATTRIBUTE_KEYS) {
    const amount = delta.attributes[attribute];
    if (!amount) {
      continue;
    }
    parts.push(
      `${amount > 0 ? "+" : ""}${amount} ${CHARACTER_ATTRIBUTE_LABELS[attribute]}`,
    );
  }
  return parts.length > 0 ? parts.join(", ") : "No notable stat change.";
}

export function buildLogEntry(id: number, event: ActionEvent): LogEntry {
  const eventLead =
    event.eventKind === "travel"
      ? "Travel"
      : event.eventKind === "system"
        ? "System"
        : event.locationName;
  const noteText = event.notes.length > 0 ? ` ${event.notes.join(" ")}` : "";
  const luckPushText = event.luckPush > 0 ? ` Luck push ${event.luckPush}.` : "";
  const levelText = event.levelUps > 0 ? ` Level up x${event.levelUps}.` : "";
  const relicText =
    event.newRelics.length > 0 ? ` New relic: ${event.newRelics.join(", ")}.` : "";
  const scheduledChainsText =
    event.scheduledChains.length > 0
      ? ` Foreshadowing: ${event.scheduledChains.join(" ")}`
      : "";
  const resolvedChainsText =
    event.resolvedChains.length > 0
      ? ` Aftershock: ${event.resolvedChains.map((chain) => chain.narrative).join(" ")}`
      : "";
  const resolvedStoryGoalsText =
    event.resolvedStoryGoals.length > 0
      ? ` Story payoff: ${event.resolvedStoryGoals
          .map((goal) => `${goal.title} (${goal.rewardLabel})`)
          .join(" | ")}`
      : "";

  return {
    id,
    title: `${eventLead}: ${event.outcomeLabel}`,
    text: `${event.narrative} ${formatDelta(event.delta)}.${luckPushText}${levelText}${relicText}${scheduledChainsText}${resolvedChainsText}${resolvedStoryGoalsText}${noteText}`,
    tone: event.outcomeTone,
  };
}
