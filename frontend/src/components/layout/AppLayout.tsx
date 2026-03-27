import { Outlet, useLocation, useNavigate } from "react-router-dom";
import { TopNav } from "./TopNav";
import { useGameSession } from "../../state/GameSessionContext";
import { GameIcon } from "../ui/GameStat";

export function AppLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const { gameState, cashOutRun, startRun, spinning, soulOrbs } = useGameSession();
  const isRunRoute = location.pathname.startsWith("/run");

  return (
    <div className={`app-shell ${isRunRoute ? "app-shell-run" : ""}`}>
      {!isRunRoute && (
        <header className="hero">
          <p className="kicker">Wayward Fantasy Campaign</p>
          <h1>GamblRPG: The Wheel of Fate</h1>
          <p className="hero-copy">
            Gather soul orbs, earn blessings, and march into a grim fantasy run shaped by fortune.
          </p>
          <p className="hero-copy hero-resource-line">
            <span className="game-icon-shell game-icon-shell-soul">
              <GameIcon name="soul" />
            </span>
            <span>
              Soul orbs banked: <strong>{soulOrbs}</strong>
            </span>
          </p>
          <div className="hero-actions">
            <TopNav />
            <div className="header-buttons">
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
                className="btn ghost"
                onClick={() => {
                  startRun();
                  navigate("/run");
                }}
              >
                New Pilgrimage
              </button>
            </div>
          </div>
        </header>
      )}

      <main className={`page-content ${isRunRoute ? "page-content-run" : ""}`}>
        <Outlet />
      </main>
    </div>
  );
}
