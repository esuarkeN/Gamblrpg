import type { CombatChoiceSnapshot } from "../../../domain/session/types";

interface CombatActionStripProps {
  choices: CombatChoiceSnapshot[];
  resolving: boolean;
  onChoose: (choiceId: string) => void;
}

export function CombatActionStrip({
  choices,
  resolving,
  onChoose,
}: CombatActionStripProps) {
  if (choices.length === 0) {
    return (
      <div className="selection-box">
        <p>No tactical line is available for this round yet.</p>
      </div>
    );
  }

  return (
    <div className="combat-action-strip">
      {choices.map((choice) => (
        <button
          key={choice.id}
          type="button"
          className={`combat-action-card tone-${choice.tone}`}
          disabled={resolving || !choice.available}
          onClick={() => onChoose(choice.id)}
        >
          <span className="combat-action-card-top">
            <strong>{choice.label}</strong>
            {choice.oddsLabel && <span>{choice.oddsLabel}</span>}
          </span>
          <span>{choice.description}</span>
          <span className="combat-action-card-meta">
            {choice.riskLabel ?? "Let the round settle."}
          </span>
          {(choice.assistLabel || choice.luckDelta !== null || choice.tags.length > 0) && (
            <span className="combat-action-card-tags">
              {choice.assistLabel && <span className="scene-chip">{choice.assistLabel}</span>}
              {choice.luckDelta !== null && (
                <span className="scene-chip muted">
                  {choice.luckDelta > 0 ? `+${choice.luckDelta}` : choice.luckDelta} luck swing
                </span>
              )}
              {choice.tags.slice(0, 2).map((tag) => (
                <span key={tag} className="scene-chip muted">
                  {tag}
                </span>
              ))}
            </span>
          )}
          {!choice.available && choice.disabledReason && (
            <span className="combat-action-card-disabled">{choice.disabledReason}</span>
          )}
        </button>
      ))}
    </div>
  );
}
