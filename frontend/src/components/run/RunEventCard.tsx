import { ENEMIES_BY_ID, HELPERS_BY_ID, NPCS_BY_ID, type ActionEvent } from "../../domain/game";
import { formatDelta } from "../../domain/session/logging";

function formatChoice(choiceId: string): string {
  return choiceId.charAt(0).toUpperCase() + choiceId.slice(1);
}

export function RunEventCard({
  event,
  title,
}: {
  event: ActionEvent;
  title: string;
}) {
  const npcName = event.metadata.npcId ? NPCS_BY_ID[event.metadata.npcId]?.name : null;
  const enemyName = event.metadata.enemyId ? ENEMIES_BY_ID[event.metadata.enemyId]?.name : null;
  const sceneTags = [
    ...(npcName ? [`NPC: ${npcName}`] : []),
    ...(enemyName ? [`Threat: ${enemyName}`] : []),
    ...((event.metadata.plotTags ?? []).slice(0, 3)),
  ];

  return (
    <div className={`selection-box run-event-card tone-${event.outcomeTone}`}>
      <p>
        <strong>{title}:</strong> {event.outcomeLabel} at {event.locationName}
      </p>
      {event.eventKind === "action" && (
        <p>
          <strong>Action:</strong> {event.actionName}
        </p>
      )}
      <p>{event.narrative}</p>
      {(npcName || enemyName) && (
        <p>
          <strong>Scene:</strong> {npcName ? npcName : enemyName}
          {npcName && enemyName ? ` vs ${enemyName}` : ""}
        </p>
      )}
      {sceneTags.length > 0 && (
        <div className="action-chip-row">
          {sceneTags.map((tag) => (
            <span key={tag} className={`scene-chip ${tag.startsWith("Threat:") ? "danger" : ""}`}>
              {tag}
            </span>
          ))}
        </div>
      )}
      {(event.metadata.encounterTier || event.metadata.hpTier) && (
        <p>
          <strong>Threat:</strong> {event.metadata.encounterTier ?? "unknown"} /{" "}
          {event.metadata.hpTier ?? "unknown"}
        </p>
      )}
      {event.metadata.plotTags && event.metadata.plotTags.length > 0 && (
        <p>
          <strong>Plot threads:</strong> {event.metadata.plotTags.join(", ")}
        </p>
      )}
      {event.combat && (
        <p>
          <strong>Combat:</strong> {event.combat.result} in {event.combat.rounds} round
          {event.combat.rounds === 1 ? "" : "s"} against {event.combat.enemyName}. Lines:{" "}
          {event.combat.choices.map(formatChoice).join(", ")}
          {event.combat.helperIds.length > 0
            ? `. Helpers: ${event.combat.helperIds
                .map((helperId) => HELPERS_BY_ID[helperId]?.name ?? helperId)
                .join(", ")}`
            : ""}
        </p>
      )}
      <p>
        <strong>Delta:</strong> {formatDelta(event.delta)}
      </p>
      {event.luckPush > 0 && (
        <p>
          <strong>Luck push:</strong> {event.luckPush}
        </p>
      )}
      {event.levelUps > 0 && (
        <p>
          <strong>Level ups:</strong> {event.levelUps}
        </p>
      )}
      {event.newRelics.length > 0 && (
        <p>
          <strong>New relics:</strong> {event.newRelics.join(", ")}
        </p>
      )}
      {event.notes.length > 0 && (
        <p>
          <strong>Notes:</strong> {event.notes.join(" ")}
        </p>
      )}
      {event.scheduledChains.length > 0 && (
        <p>
          <strong>Foreshadowing:</strong> {event.scheduledChains.join(" ")}
        </p>
      )}
      {event.resolvedChains.length > 0 && (
        <p>
          <strong>Aftershocks:</strong>{" "}
          {event.resolvedChains.map((chain) => chain.narrative).join(" ")}
        </p>
      )}
      {event.resolvedStoryGoals.length > 0 && (
        <p>
          <strong>Story payoff:</strong>{" "}
          {event.resolvedStoryGoals
            .map((goal) => `${goal.title} (${goal.rewardLabel})`)
            .join(" | ")}
        </p>
      )}
      {event.metadata.notes && event.metadata.notes.length > 0 && (
        <p>
          <strong>Encounter notes:</strong> {event.metadata.notes.join(" ")}
        </p>
      )}
    </div>
  );
}
