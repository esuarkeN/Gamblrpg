# GamblRPG MVP

MVP web game prototype for a gambling-heavy RPG loop:

- Player chooses `where to go` and `what to risk`
- Engine resolves outcomes with weighted RNG
- Wheel visualizer shows probabilities and spin animation
- RPG progression via HP, gold, luck, floor, XP/level, corruption, relics

## Repo structure

```text
frontend/                # Vite + React + TypeScript game client
backend/                 # Go + Gin API scaffold
k8s/base/                # Kustomize base manifests (frontend, backend, ingress)
.github/workflows/       # CI workflow
```

## Frontend run

```bash
cd frontend
npm install
npm run dev
```

Default URL: `http://localhost:5173`

## Frontend architecture

```text
frontend/src/
  components/
    layout/        # app layout, nav, stat bar
    map/           # map route selection UI
    wheel/         # action cards + outcome wheel
    character/     # relic + log panels
  pages/
    MapPage.tsx
    WheelPage.tsx
    InteractionPage.tsx
    CharacterPage.tsx
  state/
    GameSessionContext.tsx   # shared run/session state
  domain/
    game/
      GameEngine.ts          # class-based deterministic game logic
      content.ts             # content tables
      types/                 # domain-split type files
    session/                 # log/event formatting
  lib/
    WheelAnimator.ts         # wheel spin animation class
```

## Backend run

```bash
cd backend
go run .
```

Health endpoint: `GET http://localhost:8080/api/health`

## Current API scaffold

- `GET /api/maps/travel?seed=:seed`
- `POST /api/runs`
- `POST /api/runs/:id/actions`

`/api/maps/travel` returns seeded `ground[]` and `props[]` layers for frontend autotiling.
The run endpoints are still placeholders to prepare the server-authoritative split.

## Map art pipeline

The travel map now renders from three derived sheets in `frontend/public/assets/`:

- `map-ground-sheet.png`
- `map-transition-sheet.png`
- `map-prop-sheet.png`

Rebuild them from the source atlas with:

```powershell
powershell -ExecutionPolicy Bypass -File tools/build-map-sheets.ps1
```

## Current gameplay loop

1. Choose one of the offered locations
2. Choose one action and pay its cost if affordable
3. Spin the wheel and resolve weighted RNG outcome
4. Apply state changes and continue or cash out

Run ends when:

- HP reaches `0`
- Corruption reaches `100`
- Vault floor threshold is reached
- Player cashes out

## Kubernetes

`k8s/base` contains:

- namespace
- frontend deployment/service
- backend deployment/service
- ingress (`/` -> frontend, `/api` -> backend)

Update image references in:

- `k8s/base/frontend-deployment.yaml`
- `k8s/base/backend-deployment.yaml`
