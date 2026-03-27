import type { ActionEvent } from "./events";
import type { GameState } from "./state";

export interface ResolveError {
  ok: false;
  error: string;
}

export interface ResolveSuccess {
  ok: true;
  state: GameState;
  event: ActionEvent;
}

export type ResolveResult = ResolveError | ResolveSuccess;
