import type { EncounterPhase } from "./encounterText";

interface PhaseItem {
  id: EncounterPhase;
  label: string;
  available: boolean;
}

interface EncounterPhaseRailProps {
  phases: PhaseItem[];
  activePhase: EncounterPhase;
  onSelectPhase: (phase: EncounterPhase) => void;
}

export function EncounterPhaseRail({
  phases,
  activePhase,
  onSelectPhase,
}: EncounterPhaseRailProps) {
  return (
    <div className="button-row encounter-phase-rail" role="tablist" aria-label="Encounter phases">
      {phases.map((phase) => (
        <button
          key={phase.id}
          type="button"
          className={`btn ghost ${phase.id === activePhase ? "active-overlay-tab" : ""}`}
          onClick={() => onSelectPhase(phase.id)}
          disabled={!phase.available}
          aria-pressed={phase.id === activePhase}
        >
          {phase.label}
        </button>
      ))}
    </div>
  );
}
