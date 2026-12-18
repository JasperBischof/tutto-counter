# Design

Design files for the UX redesign of Tutto Counter. The app does not use them: Vite builds only `index.html` and `src/`.

## Screens

### Turn flow

<p>
	<img src="screenshots/Main.png" width="200" alt="Pick the drawn card">
	<img src="screenshots/Entry.png" width="200" alt="Dice points with tutto toggle and 50/00 keys">
	<img src="screenshots/PlusMinus.png" width="200" alt="Plus/minus card with a preview of who loses points">
	<img src="screenshots/Handover.png" width="200" alt="Handover to the next player with an undo snackbar">
</p>

### Other screens

<p>
	<img src="screenshots/Scoreboard.png" width="200" alt="Scoreboard with a back button">
	<img src="screenshots/Setup.png" width="200" alt="Player setup">
	<img src="screenshots/GameOver.png" width="200" alt="Game over with podium and stats">
</p>

The screenshots are phone screens at 390 × 844, at 2× resolution.

## `ideasforredesign.html`

The UX review with a clickable phone prototype of the new turn flow and mockups of the scoreboard, setup and game over screens. Open it directly in a browser. The Geist font is embedded, so the page loads nothing from other servers.

The prototype uses simplified rules. `src/gameLogic.ts` is the reference for the scoring.
