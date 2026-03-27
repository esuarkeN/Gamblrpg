# GamblRPG Implementation Roadmap

This document defines the active implementation sequence and stop/go checkpoints.
The goal is to increase replayability and flavor without destabilizing core game logic.

## Scope For Current Cycle

1. Protect current game engine behavior with deterministic regression tests.
2. Add replay systems that stack with existing mechanics:
   - delayed event chains
   - run mutators
   - relic synergies
3. Increase narrative variety and humor through content and optional local narration.
4. Improve wheel feedback and run-to-run motivation (daily seed + leaderboard).

## Non-Goals For Current Cycle

1. Full Unity rewrite.
2. Replacing deterministic engine resolution with AI-driven logic.
3. Paid external LLM dependency for core loop text.

## Phase Plan

### Phase 1: Baseline Safety (Current)

Deliverables:
1. Engine deterministic test harness.
2. CI integration for engine tests.
3. Seed reproducibility checks for run initialization and action resolution.

Acceptance:
1. Same seed + same action path => identical events and resulting state.
2. Core run endings and relic modifiers are test-covered.
3. CI fails on engine regressions.

### Phase 2: Event Chains

Deliverables:
1. Event chain model in game state.
2. Delayed follow-up effects resolved after action turns.
3. UI surfacing for pending and resolved chain events.

Acceptance:
1. At least 3 chain archetypes implemented.
2. Chain execution is deterministic from seed/state.
3. Chain effects appear in logs and interaction details.

### Phase 3: Replay Systems

Deliverables:
1. Run mutator roll at run start.
2. Relic synergy activation rules.
3. Content hooks that react to mutators/synergies.

Acceptance:
1. Multiple viable build paths emerge.
2. No single relic combo dominates simulation samples.
3. Mutators are visible to player and affect outcomes.

### Phase 4: Content + Presentation

Deliverables:
1. Additional narrative variants and recurring NPC callbacks.
2. Wheel feel upgrades (anticipation/tick hooks/result flair).
3. Improved result readability and "why this happened" clarity.

Acceptance:
1. Repeated actions avoid repetitive text in short sessions.
2. Outcome feedback remains readable on desktop and mobile.

### Phase 5: Local Narrator + Daily Loop

Deliverables:
1. Local LLM narrator adapter behind optional toggle.
2. Prompt cache and deterministic fallback templates.
3. Daily seed mode + local leaderboard.

Acceptance:
1. Engine logic remains deterministic with narrator enabled/disabled.
2. Narrator failure never blocks gameplay flow.
3. Daily mode reproducible by date-derived seed.

## Intervention Gates

Stop for user intervention at:
1. End of Phase 1 (baseline tests + CI wiring).
2. End of initial Phase 2 vertical slice (first full chain flow).
3. End of Phase 3 after first balance report.
