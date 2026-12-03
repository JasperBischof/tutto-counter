import { viewGame } from "./gameLogic";
import type { Game, Player } from "./types";

const KEY = "tutto-counter";
type Saved = { players: Player[]; game: Game | null };

export function load(): Saved | null {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? "null") as Saved | null;
    if (!saved || saved.players.length < 2) return null;
    // Throws if the saved game is unusable.
    if (saved.game) viewGame(saved.game);
    return saved;
  } catch {
    return null;
  }
}

export function save(state: Saved) {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    // Storage may be unavailable; the game still works without it.
  }
}
