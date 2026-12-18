import type { Player } from "./types";

// One color per seat, used for dots, avatars and progress bars. All of them
// keep white text readable.
const PLAYER_COLORS = [
	"#7008e7", // violet
	"#0e7490", // cyan
	"#c2410c", // orange
	"#15803d", // green
	"#be185d", // pink
	"#1d4ed8", // blue
	"#a16207", // amber
	"#0f766e", // teal
	"#b91c1c", // red
	"#57534e", // stone
];

export function seatColor(seat: number): string {
	return PLAYER_COLORS[seat % PLAYER_COLORS.length]!;
}

export function playerColor(players: Player[], id: string): string {
	return seatColor(Math.max(0, players.findIndex((p) => p.id === id)));
}
