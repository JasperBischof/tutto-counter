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

The screenshots in `screenshots/` are renders of the files in `canvas/` at 390 × 844, at 2× resolution.

## `prototype.html`

The UX review with a clickable phone prototype of the new turn flow and mockups of the scoreboard, setup and game over screens. Open it directly in a browser. It loads the Geist font from Google Fonts and needs nothing else.

Published copy: https://claude.ai/artifact/8AuJMitNRFkJzpofAJRrHo

The prototype uses simplified rules. `src/gameLogic.ts` is the reference for the scoring.

## `canvas/`

The seven phone screens (390 × 844) of the design canvas:

| File | Screen |
| --- | --- |
| `Main.dc.html` | Pick the drawn card |
| `Entry.dc.html` | Dice points with tutto toggle and 50/00 keys |
| `PlusMinus.dc.html` | ±1000 with a preview of who loses points |
| `Handover.dc.html` | Handover to the next player, with undo |
| `Scoreboard.dc.html` | Scoreboard with a back button |
| `Setup.dc.html` | Player setup |
| `GameOver.dc.html` | Podium and stats |

`canvas.json` holds their positions and titles on the canvas. The `.dc.html` files are in the Claude Design format: they load `./support.js` from the canvas, so they do not render on their own in a browser.

Published canvas: https://claude.ai/artifact/M8f7foeUWfBdg333GVbxrF

These files are a snapshot. Changes on the canvas do not come back here by themselves.
