import { ENEMIES_BY_ID, NPCS_BY_ID, type ActionOption } from "../../domain/game";

interface WheelActionCardProps {
  action: ActionOption;
  selected: boolean;
  onSelect: (actionId: string) => void;
  disabled?: boolean;
}

export function WheelActionCard({
  action,
  selected,
  onSelect,
  disabled = false,
}: WheelActionCardProps) {
  const npcName = action.metadata.npcId ? NPCS_BY_ID[action.metadata.npcId]?.name : null;
  const enemyName = action.metadata.enemyId ? ENEMIES_BY_ID[action.metadata.enemyId]?.name : null;

  return (
    <button
      type="button"
      className={`action-card ${selected ? "selected" : ""} ${
        !action.available ? "disabled" : ""
      }`}
      onClick={() => onSelect(action.id)}
      disabled={disabled}
    >
      <div className="action-top">
        <h3>{action.name}</h3>
        <span className="cost-pill">{action.costLabel}</span>
      </div>
      <p>{action.description}</p>
      {(npcName || enemyName || action.metadata.encounterTier || action.metadata.hpTier) && (
        <div className="action-chip-row">
          {npcName && <span className="action-chip">{npcName}</span>}
          {enemyName && <span className="action-chip danger">{enemyName}</span>}
          {action.metadata.encounterTier && (
            <span className="action-chip">{action.metadata.encounterTier} stakes</span>
          )}
          {action.metadata.hpTier && (
            <span className="action-chip">{action.metadata.hpTier} health</span>
          )}
        </div>
      )}
      {action.metadata.plotTags && action.metadata.plotTags.length > 0 && (
        <small className="requirement-note">
          Plot: {action.metadata.plotTags.join(", ")}
        </small>
      )}
      {action.requirementsLabel !== "No attribute requirement" && (
        <small className="requirement-note">Requires: {action.requirementsLabel}</small>
      )}
      {!action.available && (
        <small>{action.blockedReason ?? "Unavailable for this character build."}</small>
      )}
    </button>
  );
}
