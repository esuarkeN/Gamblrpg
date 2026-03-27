import { useMemo } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { GameEngine } from "../../domain/game";
import { useGameSession } from "../../state/GameSessionContext";
import { IconStat } from "../ui/GameStat";

function getRunSurface(pathname: string): "map" | "location" | "result" | "character" {
  if (pathname.startsWith("/run/location")) {
    return "location";
  }
  if (pathname.startsWith("/run/result")) {
    return "result";
  }
  if (pathname.startsWith("/run/character")) {
    return "character";
  }
  return "map";
}

export function RunOverlay() {
  const location = useLocation();
  const navigate = useNavigate();
  const {
    gameState,
    currentLocation,
    runResult,
    resultHeadline,
    soulOrbs,
    spinning,
    cashOutRun,
    startRun,
    runMode,
    setRunPhase,
  } = useGameSession();

  const surface = getRunSurface(location.pathname);
  const activeMutator = GameEngine.getRunMutators(gameState)[0] ?? null;
  const hasResultSnapshot = Boolean(runResult);
  const isMidRunReview = surface === "result" && gameState.status === "running" && hasResultSnapshot;
  const overlayTitle =
    surface === "location"
      ? currentLocation?.name ?? "Current Location"
      : surface === "result"
        ? gameState.ending?.title ?? runResult?.event.outcomeLabel ?? "Run Result"
        : surface === "character"
          ? "Character Ledger"
          : "Journey Map";
  const overlayLabel =
    surface === "location"
      ? `${currentLocation?.biome ?? "field"} node`
      : surface === "result"
        ? isMidRunReview
          ? "Mid-run review"
          : hasResultSnapshot
            ? "Aftermath"
            : "Result log"
        : surface === "character"
          ? "Build and inventory"
          : "Travel map";
  const overlaySummary =
    surface === "location"
      ? resultHeadline
      : surface === "result"
        ? isMidRunReview
          ? runResult?.event.narrative ??
            "Review the last resolved action before returning to the road."
          : gameState.ending?.epilogue ??
            runResult?.event.narrative ??
            (resultHeadline || "Review the last resolution before returning to the road.")
        : surface === "character"
          ? "Character sheet, relics, and the live run log."
          : "Choose a destination and keep the pilgrimage moving.";

  const headerStats = useMemo(
    () => [
      {
        icon: "hp" as const,
        label: "HP",
        value: `${gameState.hp}/${gameState.maxHp}`,
      },
      {
        icon: "gold" as const,
        label: "Gold",
        value: `${gameState.gold}g`,
      },
      {
        icon: "soul" as const,
        label: "Soul orbs",
        value: `${soulOrbs}`,
      },
      {
        icon: "floor" as const,
        label: "Floor",
        value: `${gameState.floor}`,
      },
      {
        icon: "status" as const,
        label: "Status",
        value: gameState.status.toUpperCase(),
        className: gameState.status,
      },
    ],
    [gameState, soulOrbs],
  );

  const handleEncounterNavigate = () => {
    if (isMidRunReview) {
      setRunPhase("decision");
    }
    navigate("/run/location");
  };

  return (
    <header className="run-header">
      <div className="run-header-copy">
        <p className="run-header-kicker">{overlayLabel}</p>
        <h2>{overlayTitle}</h2>
        <p>{overlaySummary}</p>
      </div>

      <div className="run-header-toolbar">
        <div className="run-header-nav">
          <button type="button" className="btn ghost" onClick={() => navigate("/meta")}>
            Meta
          </button>
          <button type="button" className="btn ghost" onClick={() => navigate("/run")}>
            Map
          </button>
          <button
            type="button"
            className="btn ghost"
            onClick={handleEncounterNavigate}
            disabled={!currentLocation}
          >
            {isMidRunReview ? "Back To Encounter" : "Encounter"}
          </button>
          <button
            type="button"
            className="btn ghost"
            onClick={() => navigate("/run/result")}
            disabled={gameState.status === "running" && !runResult}
          >
            {isMidRunReview ? "Review" : "Result"}
          </button>
          <button type="button" className="btn ghost" onClick={() => navigate("/run/character")}>
            Character
          </button>
        </div>
        <div className="run-header-actions">
          <button
            type="button"
            className="btn ghost"
            onClick={() => {
              cashOutRun();
              navigate("/run/result");
            }}
            disabled={gameState.status !== "running" || spinning}
          >
            Take Tribute
          </button>
          <button
            type="button"
            className="btn primary"
            onClick={() => {
              startRun();
              navigate("/run");
            }}
          >
            New Pilgrimage
          </button>
        </div>
      </div>

      <div className="run-header-stats">
        {headerStats.map((stat) => (
          <IconStat
            key={`${stat.icon}-${stat.label}`}
            icon={stat.icon}
            label={stat.label}
            value={stat.value}
            className={stat.className}
          />
        ))}
      </div>
      <div className="run-header-mode">
        <p>{runMode === "chaos" ? "Chaos pilgrimage" : "Checkpoint chronicle"}</p>
        {activeMutator && <p>Mutator: {activeMutator.name}</p>}
        <p>Doctrine: {gameState.growthDoctrineId}</p>
      </div>
    </header>
  );
}
