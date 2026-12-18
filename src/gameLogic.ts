import type {
	Action,
	CardId,
	Game,
	GameStats,
	GameView,
	Player,
	Subturn,
	Turn,
} from "./types";

// Rules: Abacus "Tutto" 2024 edition.
export const WINNING_SCORE = 6000;
const PLUS_MINUS_POINTS = 1000;
const STRAIGHT_POINTS = 2000;
// Lowest tutto: six single 5s. Highest: two triplets of 1s.
const MIN_TUTTO = 300;
const MAX_TUTTO = 2000;
// Best five dice: a triplet of 1s plus two single 1s.
const MAX_WITHOUT_TUTTO = 1200;

type CardInfo = {
	label: string;
	// A few words shown on the card picker.
	shortHint: string;
	hint: string;
	takesDice: boolean;
	bonus: number;
};

const bonusCard = (bonus: number): CardInfo => ({
	label: `+${bonus}`,
	shortHint: `Tutto: +${bonus}`,
	hint: `Tutto: dice points + ${bonus}. You may stop without a tutto.`,
	takesDice: true,
	bonus,
});

export const CARDS: Record<CardId, CardInfo> = {
	"bonus-200": bonusCard(200),
	"bonus-300": bonusCard(300),
	"bonus-400": bonusCard(400),
	"bonus-500": bonusCard(500),
	"bonus-600": bonusCard(600),
	x2: {
		label: "×2",
		shortHint: "Tutto: ×2",
		hint: "Tutto: dice points × 2. You may stop without a tutto.",
		takesDice: true,
		bonus: 0,
	},
	stop: {
		label: "Stop",
		shortHint: "Turn lost",
		hint: "The turn ends. Carried points are lost.",
		takesDice: false,
		bonus: 0,
	},
	fireworks: {
		label: "Fireworks",
		shortHint: "Until a null",
		hint: "Roll until a null, then enter all points. Nothing is lost.",
		takesDice: true,
		bonus: 0,
	},
	"plus-minus": {
		label: "±1000",
		shortHint: "Leader −1000",
		hint: "Tutto: earlier points of this turn are replaced by 1000. A leader with 1000 or more loses 1000 once you bank.",
		takesDice: false,
		bonus: PLUS_MINUS_POINTS,
	},
	straight: {
		label: "Straight",
		shortHint: "1–6 = 2000",
		hint: "Complete 1 to 6 for 2000 points. A straight counts as a tutto.",
		takesDice: false,
		bonus: STRAIGHT_POINTS,
	},
	cloverleaf: {
		label: "Cloverleaf",
		shortHint: "2 tuttos = win",
		hint: "Two tuttos in a row win the game immediately.",
		takesDice: false,
		bonus: 0,
	},
};

export const CARD_IDS = Object.keys(CARDS) as CardId[];

export function allowedActions(card: CardId, tutto: boolean): Action[] {
	switch (card) {
		case "stop":
			return ["bust"];
		case "fireworks":
			return ["bank"];
		case "cloverleaf":
			return tutto ? ["bank"] : ["bust"];
		case "plus-minus":
		case "straight":
			return tutto ? ["bank", "continue"] : ["bust"];
		default:
			return tutto ? ["bank", "continue"] : ["bank", "bust"];
	}
}

// Explains why dice points can't be right, or null if they are fine.
export function dicePointsError(
	card: CardId,
	points: number,
	tutto: boolean,
): string | null {
	if (!CARDS[card].takesDice) return null;
	if (!Number.isInteger(points) || points < 0 || points % 50 !== 0)
		return "Dice points must be a multiple of 50.";
	// Fireworks has no tutto: the player rolls on until a null, so any total counts.
	if (card === "fireworks") return null;
	if (tutto && points < MIN_TUTTO)
		return `A tutto is worth at least ${MIN_TUTTO} dice points.`;
	if (!tutto && points > MAX_WITHOUT_TUTTO)
		return `More than ${MAX_WITHOUT_TUTTO} dice points requires a tutto.`;
	if (points > MAX_TUTTO)
		return `One tutto is worth at most ${MAX_TUTTO} dice points.`;
	if (points === 0) return "Enter the dice points.";
	return null;
}

export function subturnGain({
	card,
	dicePoints,
	tutto,
	action,
}: Subturn): number {
	if (action === "bust") return 0;
	const dice = CARDS[card].takesDice ? dicePoints : 0;
	if (!tutto) return dice;
	if (card === "x2") return 2 * dice;
	return dice + CARDS[card].bonus;
}

// A successful plus/minus replaces everything carried so far in the turn.
export function resetsTurn({ card, tutto }: Subturn): boolean {
	return card === "plus-minus" && tutto;
}

export function carriedAfter(subturn: Subturn, carried: number): number {
	return (resetsTurn(subturn) ? 0 : carried) + subturnGain(subturn);
}

export function isValidSubturn(subturn: Subturn): boolean {
	const { card, dicePoints, tutto, action } = subturn;
	return (
		Object.hasOwn(CARDS, card) &&
		allowedActions(card, tutto).includes(action) &&
		(action === "bust" || dicePointsError(card, dicePoints, tutto) === null)
	);
}

// Takes 1000 from everyone in the lead, but only from a lead of at least 1000:
// a smaller lead is left alone. If the active player leads, alone or tied,
// they never lose points themselves.
function deductLeaders(scores: Record<string, number>, activeId: string) {
	const highest = Math.max(...Object.values(scores));
	if (highest < PLUS_MINUS_POINTS) return;
	for (const id of Object.keys(scores)) {
		if (id !== activeId && scores[id] === highest) {
			scores[id] = highest - PLUS_MINUS_POINTS;
		}
	}
}

// Banked points are written down only now, so a later bust in the same turn
// also cancels the deductions of its plus/minus cards.
function bankTurn(turn: Turn, scores: Record<string, number>) {
	const before = { ...scores };
	for (const subturn of turn.subturns) {
		if (resetsTurn(subturn)) deductLeaders(scores, turn.playerId);
	}
	scores[turn.playerId] = scores[turn.playerId]! + turn.carried;
	for (const id of Object.keys(scores)) {
		const delta = scores[id]! - before[id]!;
		if (delta !== 0 || id === turn.playerId) turn.deltas[id] = delta;
	}
}

// Everything shown is derived by replaying the subturns, so undo is simply
// removing the last one.
export function viewGame({ players, subturns }: Game): GameView {
	const scores = Object.fromEntries(players.map(({ id }) => [id, 0]));
	const turns: Turn[] = [];
	let seat = 0;
	let open: Turn | null = null;
	let finalRound = false;
	let over = false;
	let wonByCloverleaf = false;

	for (const subturn of subturns) {
		if (over || !isValidSubturn(subturn)) throw new Error("Invalid subturn");
		const player = players[seat]!;
		if (!open) {
			open = {
				playerId: player.id,
				subturns: [],
				carried: 0,
				result: "open",
				deltas: {},
			};
			turns.push(open);
		}
		open.subturns.push({ ...subturn, gain: subturnGain(subturn) });
		open.carried = carriedAfter(subturn, open.carried);
		if (subturn.action === "continue") continue;

		if (subturn.action === "bust") {
			open.result = "bust";
		} else {
			open.result = "banked";
			if (subturn.card === "cloverleaf") {
				over = wonByCloverleaf = true;
				open = null;
				continue;
			}
			bankTurn(open, scores);
		}
		open = null;
		// Stays set even if a later plus/minus pulls the player below the target.
		if (scores[player.id]! >= WINNING_SCORE) finalRound = true;
		seat = (seat + 1) % players.length;
		if (finalRound && seat === 0) over = true;
	}

	const highest = Math.max(...Object.values(scores));
	const winners = !over
		? []
		: wonByCloverleaf
			? [players[seat]!]
			: players.filter(({ id }) => scores[id] === highest);

	return {
		turns,
		scores,
		activePlayer: players[seat]!,
		carried: open?.carried ?? 0,
		subturnNumber: (open?.subturns.length ?? 0) + 1,
		finalRound,
		winners,
		wonByCloverleaf,
	};
}

// The open turn of the active player, if they have continued at least once.
function openTurn(view: GameView): Turn | null {
	const last = view.turns.at(-1);
	return last?.result === "open" ? last : null;
}

// Scores as they would be if the active player banked now, after the pending
// subturn if there is one. Includes the plus/minus deductions.
export function projectBank(
	view: GameView,
	pending?: Subturn,
): Record<string, number> {
	const earlier = openTurn(view)?.subturns ?? [];
	const scored = pending
		? [{ ...pending, action: "bank" as const }].map((s) => ({
				...s,
				gain: subturnGain(s),
			}))
		: [];
	const turn: Turn = {
		playerId: view.activePlayer.id,
		subturns: [...earlier, ...scored],
		carried: scored[0] ? carriedAfter(scored[0], view.carried) : view.carried,
		result: "banked",
		deltas: {},
	};
	const scores = { ...view.scores };
	bankTurn(turn, scores);
	return scores;
}

// Everyone with the highest score, or nobody while all are at zero.
export function leaderIds(scores: Record<string, number>): string[] {
	const highest = Math.max(...Object.values(scores));
	if (highest <= 0) return [];
	return Object.keys(scores).filter((id) => scores[id] === highest);
}

// Points to the best other player: positive when ahead, negative when behind.
export function marginToLead(
	scores: Record<string, number>,
	playerId: string,
): number {
	const others = Object.entries(scores)
		.filter(([id]) => id !== playerId)
		.map(([, score]) => score);
	return (scores[playerId] ?? 0) - Math.max(0, ...others);
}

// Next game with the same people: the second seat starts.
export function rematchOrder<T>(players: T[]): T[] {
	return [...players.slice(1), ...players.slice(0, 1)];
}

type Best = { playerId: string; value: number } | null;

function best(values: Record<string, number>): Best {
	let top: Best = null;
	for (const [playerId, value] of Object.entries(values)) {
		if (value > 0 && (!top || value > top.value)) top = { playerId, value };
	}
	return top;
}

// A few highlights for the game over screen, derived from the turns.
export function gameStats(players: Player[], view: GameView): GameStats {
	const zero = () => Object.fromEntries(players.map(({ id }) => [id, 0]));
	const bestTurn = zero();
	const tuttos = zero();
	const nulls = zero();
	const chain = zero();
	for (const turn of view.turns) {
		const id = turn.playerId;
		if (turn.result === "banked") {
			bestTurn[id] = Math.max(bestTurn[id]!, turn.deltas[id] ?? 0);
		}
		if (turn.result === "bust") nulls[id]! += 1;
		tuttos[id]! += turn.subturns.filter((s) => s.tutto).length;
		chain[id] = Math.max(chain[id]!, turn.subturns.length);
	}
	return {
		bestTurn: best(bestTurn),
		mostTuttos: best(tuttos),
		mostNulls: best(nulls),
		longestChain: best(chain),
	};
}
