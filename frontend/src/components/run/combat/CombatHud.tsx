import type { CombatSnapshot } from "../../../domain/session/types";

interface CombatHudProps {
  combat: CombatSnapshot;
  headline: string;
}

function renderStat(label: string, value: number | null, maxValue?: number | null) {
  if (value === null) {
    return `${label} hidden`;
  }
  if (typeof maxValue === "number") {
    return `${label} ${value}/${maxValue}`;
  }
  return `${label} ${value}`;
}

export function CombatHud({ combat, headline }: CombatHudProps) {
  return (
    <section className="combat-hud">
      <div className="combat-hud-copy">
        <p className="section-kicker">Combat Table</p>
        <h3>{combat.round ? `Round ${combat.round}` : combat.statusLabel}</h3>
        <p>{combat.summary}</p>
        <p className="combat-headline">{headline}</p>
      </div>

      <div className="combatant-grid">
        <article className="combatant-card combatant-card-player">
          <p className="combatant-label">You</p>
          <h4>{combat.player.name}</h4>
          <p>{renderStat("HP", combat.player.hp, combat.player.maxHp)}</p>
          {combat.player.ward !== null && <p>Ward {combat.player.ward}</p>}
          {combat.player.pressure && <p>{combat.player.pressure}</p>}
          {combat.player.note && <p className="combatant-note">{combat.player.note}</p>}
        </article>

        <article className="combatant-card combatant-card-enemy">
          <p className="combatant-label">Enemy</p>
          <h4>{combat.enemy.name}</h4>
          <p>{renderStat("HP", combat.enemy.hp, combat.enemy.maxHp)}</p>
          {combat.enemy.ward !== null && <p>Ward {combat.enemy.ward}</p>}
          {combat.enemy.pressure && <p>{combat.enemy.pressure}</p>}
          {combat.enemy.note && <p className="combatant-note">{combat.enemy.note}</p>}
        </article>

        {combat.helper && (
          <article className="combatant-card combatant-card-helper">
            <p className="combatant-label">Assist</p>
            <h4>{combat.helper.name}</h4>
            <p>{renderStat("HP", combat.helper.hp, combat.helper.maxHp)}</p>
            {combat.helper.ward !== null && <p>Ward {combat.helper.ward}</p>}
            {combat.helper.pressure && <p>{combat.helper.pressure}</p>}
            {combat.helper.note && <p className="combatant-note">{combat.helper.note}</p>}
          </article>
        )}
      </div>
    </section>
  );
}
