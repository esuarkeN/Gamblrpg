import type { ActiveRelicSynergy, Relic } from "../../domain/game";

function formatTag(tag: string): string {
  return tag.charAt(0).toUpperCase() + tag.slice(1);
}

export function RelicList({
  relics,
  synergies,
}: {
  relics: Relic[];
  synergies: ActiveRelicSynergy[];
}) {
  return (
    <section className="panel">
      <div className="panel-header">
        <h2>Relics</h2>
        <p>Passive modifiers earned from chaotic wins.</p>
      </div>
      {synergies.length > 0 && (
        <div className="selection-box">
          <p>
            <strong>Active synergies</strong>
          </p>
          {synergies.map((synergy) => (
            <p key={synergy.id}>
              <strong>{synergy.name}</strong> ({formatTag(synergy.tag)} x{synergy.activeCount}):
              {" "}{synergy.description}
            </p>
          ))}
        </div>
      )}
      <ul className="relic-list">
        {relics.length === 0 && <li className="empty">No relics yet.</li>}
        {relics.map((relic) => (
          <li key={relic.id}>
            <strong>{relic.name}</strong>
            <p>{relic.description}</p>
            <p>Tags: {relic.tags.map(formatTag).join(", ")}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
