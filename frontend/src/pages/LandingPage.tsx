import { useNavigate } from "react-router-dom";
import { GameEngine } from "../domain/game";
import {
  META_GAMBLE_COST,
  META_UPGRADE_CATEGORY_LABELS,
  META_UPGRADE_DEFS,
} from "../domain/meta";
import { useGameSession } from "../state/GameSessionContext";
import { GameIcon, IconStat } from "../components/ui/GameStat";

export function LandingPage() {
  const navigate = useNavigate();
  const {
    gameState,
    metaProfile,
    runStartBonuses,
    soulOrbs,
    lastRunSoulReward,
    lastMetaGamble,
    runPhase,
    runResult,
    runMode,
    runSeed,
    checkpoints,
    checkpointHistory,
    startRun,
    gambleMetaUpgrade,
  } = useGameSession();

  const upgrades = Object.values(META_UPGRADE_DEFS);
  const upgradesByCategory = Object.entries(
    upgrades.reduce<Record<string, typeof upgrades>>((groups, upgrade) => {
      groups[upgrade.category] = [...(groups[upgrade.category] ?? []), upgrade];
      return groups;
    }, {}),
  );
  const currentMutator = GameEngine.getRunMutators(gameState)[0] ?? null;
  const canGamble = soulOrbs >= META_GAMBLE_COST;
  const continueTarget =
    gameState.status !== "running"
      ? "/run/result"
      : runPhase === "result" && runResult
        ? "/run/result"
        : runPhase === "arrival" || runPhase === "dialogue" || runPhase === "decision" || runPhase === "resolving"
          ? "/run/location"
          : "/run";

  return (
    <section className="hub-grid">
      <section className="panel">
        <div className="panel-header">
          <p className="section-kicker">Meta Progression</p>
          <h2>Run Hall</h2>
          <p>
            Bank your rewards, tune the next pilgrimage, and review the last tale before you set
            out again.
          </p>
        </div>

        <div className="selection-box">
          <p className="text-icon-line">
            <span className="game-icon-shell game-icon-shell-soul">
              <GameIcon name="soul" />
            </span>
            <span>
              <strong>Soul orbs:</strong> {soulOrbs}
            </span>
          </p>
          <p>
            <strong>Lifetime runs:</strong> {metaProfile.lifetimeRuns}
          </p>
          <p>
            <strong>Lifetime wins:</strong> {metaProfile.lifetimeWins}
          </p>
          <p>
            <strong>Last run reward:</strong>{" "}
            {lastRunSoulReward !== null ? `+${lastRunSoulReward} soul orbs` : "No run finished yet"}
          </p>
          <p>
            <strong>Current run:</strong> {gameState.status === "running" ? "In progress" : "Ended"}
          </p>
          {gameState.ending && (
            <>
              <p>
                <strong>Latest ending:</strong> {gameState.ending.title}
              </p>
              <p>{gameState.ending.epilogue}</p>
            </>
          )}
          <p>
            <strong>Mode:</strong> {runMode === "chaos" ? "Chaos" : "Checkpoint"}
          </p>
          {runMode === "checkpoint" && (
            <>
              <p>
                <strong>Run seed:</strong> {runSeed}
              </p>
              <p>
                <strong>Checkpoints logged:</strong> {checkpoints.length}
              </p>
              <p>
                <strong>Stored checkpoint runs:</strong> {checkpointHistory.length}
              </p>
            </>
          )}
          {currentMutator && (
            <>
              <p>
                <strong>Current mutator:</strong> {currentMutator.name}
              </p>
              <p>{currentMutator.summary}</p>
            </>
          )}
        </div>

        <div className="selection-box">
          <p>
            <strong>Next run package</strong>
          </p>
          <div className="compact-stat-grid">
            <IconStat icon="level" label="Free Levels" value={`+${runStartBonuses.freeLevels}`} />
            <IconStat icon="gold" label="Starting Gold" value={`+${runStartBonuses.bonusGold}`} />
            <IconStat icon="luck" label="Starting Luck" value={`+${runStartBonuses.bonusLuck}`} />
            <IconStat icon="ward" label="Starting Ward" value={`+${runStartBonuses.bonusWard}`} />
          </div>
          <p>
            <strong>Run tools:</strong>{" "}
            {[
              runStartBonuses.freeLuckPushCredits > 0
                ? `${runStartBonuses.freeLuckPushCredits} omen credit`
                : null,
              runStartBonuses.relicCapacityBonus > 0
                ? `Relic cap +${runStartBonuses.relicCapacityBonus}`
                : null,
              runStartBonuses.oracleGlass ? "Oracle Glass online" : null,
            ]
              .filter(Boolean)
              .join(" | ") || "No extra tools yet."}
          </p>
        </div>

        <div className="button-row">
          <button
            type="button"
            className="btn primary"
            onClick={() => {
              startRun(undefined, "chaos");
              navigate("/run");
            }}
          >
            Start Chaos Pilgrimage
          </button>
          <button
            type="button"
            className="btn ghost"
            onClick={() => {
              startRun(undefined, "checkpoint");
              navigate("/run");
            }}
          >
            Start Checkpoint Chronicle
          </button>
          <button type="button" className="btn ghost" onClick={() => navigate(continueTarget)}>
            {gameState.status === "running" ? "Continue Current Tale" : "Review Last Run"}
          </button>
        </div>
      </section>

      <section className="panel">
        <div className="panel-header">
          <p className="section-kicker">Shrine</p>
          <h2>Soul Orb Blessing</h2>
          <p>
            Each offering costs {META_GAMBLE_COST} soul orbs. Fortune may answer with a stronger
            blessing.
          </p>
        </div>

        <div className="button-row">
          <button
            type="button"
            className="btn primary"
            onClick={gambleMetaUpgrade}
            disabled={!canGamble}
          >
            Offer {META_GAMBLE_COST} Soul Orbs
          </button>
        </div>

        {lastMetaGamble && (
          <div className={`selection-box ${lastMetaGamble.success ? "tone-good" : "tone-bad"}`}>
            <p>
              <strong>Last shrine result:</strong> {lastMetaGamble.message}
            </p>
          </div>
        )}

        {upgradesByCategory.map(([category, categoryUpgrades]) => (
          <div key={category}>
            <p className="section-kicker">
              {META_UPGRADE_CATEGORY_LABELS[category as keyof typeof META_UPGRADE_CATEGORY_LABELS]}
            </p>
            <ul className="meta-upgrade-list">
              {categoryUpgrades.map((upgrade) => {
                const rank = metaProfile.upgrades[upgrade.id];
                return (
                  <li key={upgrade.id}>
                    <h3>
                      {upgrade.name} <span>Rank {rank}/{upgrade.maxRank}</span>
                    </h3>
                    <p>{upgrade.description}</p>
                    <p>
                      <strong>{upgrade.effectSummary.label}:</strong> {upgrade.effectSummary.perRank}
                    </p>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </section>
    </section>
  );
}
