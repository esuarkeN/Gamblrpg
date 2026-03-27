import { Navigate, Route, Routes } from "react-router-dom";
import { AppLayout } from "./components/layout/AppLayout";
import { CharacterPage } from "./pages/CharacterPage";
import { LandingPage } from "./pages/LandingPage";
import { RunCharacterPage } from "./pages/run/RunCharacterPage";
import { RunLayout } from "./pages/run/RunLayout";
import { RunLocationPage } from "./pages/run/RunLocationPage";
import { RunMapPage } from "./pages/run/RunMapPage";
import { RunResultPage } from "./pages/run/RunResultPage";
import { useGameSession } from "./state/GameSessionContext";

function RunMapRoute() {
  const { gameState } = useGameSession();

  if (gameState.status !== "running") {
    return <Navigate to="/run/result" replace />;
  }

  return <RunMapPage />;
}

function RunLocationRoute() {
  const { currentLocation, gameState, runPhase } = useGameSession();

  if (gameState.status !== "running") {
    return <Navigate to="/run/result" replace />;
  }

  if (!currentLocation) {
    return <Navigate to="/run" replace />;
  }

  if (runPhase === "result" || runPhase === "ended") {
    return <Navigate to="/run/result" replace />;
  }

  return <RunLocationPage />;
}

function RunResultRoute() {
  const { gameState, runResult } = useGameSession();

  if (gameState.status === "running" && !runResult) {
    return <Navigate to="/run" replace />;
  }

  return <RunResultPage />;
}

export default function App() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route path="/" element={<Navigate to="/meta" replace />} />
        <Route path="/meta" element={<LandingPage />} />
        <Route path="/run" element={<RunLayout />}>
          <Route index element={<RunMapRoute />} />
          <Route path="location" element={<RunLocationRoute />} />
          <Route path="result" element={<RunResultRoute />} />
          <Route path="character" element={<RunCharacterPage />} />
          <Route path="map" element={<Navigate to="/run" replace />} />
          <Route path="action" element={<Navigate to="/run/location" replace />} />
          <Route path="gamble" element={<Navigate to="/run/location" replace />} />
        </Route>
        <Route path="/character" element={<CharacterPage />} />
        <Route path="/map" element={<Navigate to="/run" replace />} />
        <Route path="/wheel" element={<Navigate to="/run/location" replace />} />
        <Route path="/interaction" element={<Navigate to="/run/location" replace />} />
        <Route path="*" element={<Navigate to="/meta" replace />} />
      </Route>
    </Routes>
  );
}
