export type CardId =
	| "bonus-200"
	| "bonus-300"
	| "bonus-400"
	| "bonus-500"
	| "bonus-600"
	| "x2"
	| "stop"
	| "fireworks"
	| "plus-minus"
	| "straight"
	| "cloverleaf";

export type Player = { id: string; name: string };

// "bank": stop and write the points down (for cloverleaf: claim the win)
// "continue": tutto reached, carry the points into another subturn
// "bust": null rolled or stop card drawn, the whole turn is lost
export type Action = "bank" | "continue" | "bust";

export type Subturn = {
	card: CardId;
	dicePoints: number;
	tutto: boolean;
	action: Action;
};

export type Game = { players: Player[]; subturns: Subturn[] };

export type ScoredSubturn = Subturn & {
	// Points of this subturn alone, before any bust or plus/minus reset.
	gain: number;
};

export type Turn = {
	playerId: string;
	subturns: ScoredSubturn[];
	carried: number;
	// "open" while the player is still continuing.
	result: "open" | "banked" | "bust";
	// Score changes of every affected player, set once the turn is banked.
	deltas: Record<string, number>;
};

export type GameView = {
	turns: Turn[];
	scores: Record<string, number>;
	activePlayer: Player;
	carried: number;
	subturnNumber: number;
	finalRound: boolean;
	winners: Player[];
	wonByCloverleaf: boolean;
};

type Highlight = { playerId: string; value: number } | null;

export type GameStats = {
	bestTurn: Highlight;
	mostTuttos: Highlight;
	mostNulls: Highlight;
	// Most cards drawn in one turn.
	longestChain: Highlight;
};
