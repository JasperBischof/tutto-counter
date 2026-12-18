# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

Tutto Counter is a mobile-first, browser-only score keeper for the dice/card game **Tutto** (rules of the 2024 Abacus edition). Players use the physical cards and dice; the app records each drawn card and the dice points, and computes the scores. Vue 3 (`<script setup>`) + TypeScript + Tailwind CSS v4, built with Vite. No backend, no accounts.

## Commands

- `npm run dev` — Vite dev server
- `npm run build` — type-check (`vue-tsc --build`) and production build in parallel
- `npm run type-check` — type-check only
- `npm test` — run Vitest once (`vitest run`)
- Single test: `npx vitest run src/gameLogic.test.ts -t "plus/minus"` (`-t` matches `describe`/`it` names)

Node `^22.18.0 || >=24.12.0`. Pushes to `main` deploy to GitHub Pages via `.github/workflows/main.yml`; Vite `base` is `/tutto-counter/`, so asset paths must stay relative to that base.

## Code style

- Indent with tabs, not spaces, in every file. The only exception is YAML (`.github/workflows/`), which does not allow tabs.

## Architecture

**Event-sourced game state.** The only stored game state is `Game = { players, subturns }` (`src/types.ts`). Everything shown (scores, turns, active player, carried points, final round, winners) is derived by `viewGame()` in `src/gameLogic.ts`, which replays the subturn list from the start. As a result:
- Undo means popping the last subturn (`App.vue`).
- `viewGame()` throws on an invalid subturn, or on any subturn after the game is over. `storage.ts` relies on that to throw away corrupt saved games.
- New rules belong in `gameLogic.ts` as pure functions, not in components. Add tests for them in `src/gameLogic.test.ts`.

**Turns and subturns.** A turn is one or more subturns by the same player. Each subturn has a `card`, `dicePoints`, `tutto` flag, and `action`:
- `"continue"`: tutto reached, keep the points and draw another card
- `"bank"`: write the points down (for the cloverleaf, claim the win)
- `"bust"`: the whole turn is lost

`allowedActions(card, tutto)` and `dicePointsError()` define which inputs are legal. The UI and `isValidSubturn` both rely on them.

**Rule subtleties in `gameLogic.ts`:**
- Points, and the plus/minus deductions from leaders, are applied only when the turn is banked (`bankTurn`). A later bust in the same turn cancels both.
- A successful plus/minus replaces the points carried so far with 1000. The active player never loses points to their own plus/minus, and a leader with less than 1000 points loses nothing (the active player still gets the 1000).
- The final round starts once someone reaches `WINNING_SCORE` (6000). It ends when play returns to seat 0, and the flag stays set even if the score later drops. A banked cloverleaf ends the game immediately.

**UI flow.** `App.vue` owns `players` and `game` and persists both to `localStorage` (key `tutto-counter`) through a deep watcher. It switches between three screens in `src/components/screens/`: `PlayerSetup` (drag-and-drop seat order; the drag handle also moves rows with the arrow keys) → `TurnScreen` (re-mounted with `:key="game.subturns.length"` so its form state resets after every subturn; tapping the player strip shows the embedded `Scoreboard`, and a back button returns to the turn) → `GameOver` (podium, `gameStats()` highlights, rematch). After every finished turn `App.vue` shows `Handover` (whose turn it is, plus an undo snackbar for the last entry). Quitting asks through `ConfirmSheet`, not `window.confirm`. While a game runs, `useWakeLock` keeps the screen on.

Previews on the turn screen (points after banking, who loses 1000 to a plus/minus) come from `projectBank()`, which runs the same `bankTurn` as a real bank. Card labels and hints come from `CARDS` in `gameLogic.ts`, card colors from `src/cardStyles.ts`, and player colors (by seat) from `src/playerColors.ts`. `CARDS` and `CARD_STYLES` are keyed by `CardId`, so adding a card means updating `types.ts`, `CARDS`, `allowedActions`, `CARD_STYLES`, and the outcome buttons in `TurnScreen` if the card takes no dice points.
