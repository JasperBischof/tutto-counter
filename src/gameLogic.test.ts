import { describe, expect, it } from "vitest";
import {
	allowedActions,
	dicePointsError,
	gameStats,
	leaderIds,
	marginToLead,
	projectBank,
	rematchOrder,
	viewGame,
} from "./gameLogic";
import type { Action, CardId, Subturn } from "./types";

const players = ["a", "b", "c"].map((id) => ({ id, name: id }));
const sub = (
	card: CardId,
	dicePoints: number,
	tutto: boolean,
	action: Action,
): Subturn => ({ card, dicePoints, tutto, action });
const stop = sub("stop", 0, false, "bust");
const straight = (action: Action) => sub("straight", 0, true, action);
const swap = (action: Action) => sub("plus-minus", 0, true, action);
const play = (...subturns: Subturn[]) => viewGame({ players, subturns });

describe("cards", () => {
	it("adds the bonus only with a tutto", () => {
		expect(play(sub("bonus-600", 800, true, "bank")).scores.a).toBe(1400);
		expect(play(sub("bonus-600", 350, false, "bank")).scores.a).toBe(350);
	});
	it("x2 doubles only its own subturn, and only with a tutto", () => {
		const first = sub("bonus-200", 400, true, "continue");
		expect(play(first, sub("x2", 500, true, "bank")).scores.a).toBe(1600);
		expect(play(first, sub("x2", 100, false, "bank")).scores.a).toBe(700);
	});
	it("busts and stop cards lose carried points and pass the turn", () => {
		for (const end of [stop, sub("x2", 0, false, "bust"), sub("straight", 0, false, "bust")]) {
			const view = play(straight("continue"), end);
			expect(view.scores.a).toBe(0);
			expect(view.activePlayer.id).toBe("b");
		}
	});
	it("keeps the same player and carries points after a tutto", () => {
		const view = play(straight("continue"));
		expect(view).toMatchObject({ carried: 2000, subturnNumber: 2, activePlayer: { id: "a" } });
		expect(view.scores.a).toBe(0);
	});
	it("fireworks keeps carried points and has no tutto limits", () => {
		expect(play(straight("continue"), sub("fireworks", 2600, false, "bank")).scores.a).toBe(4600);
		expect(play(straight("continue"), sub("fireworks", 0, false, "bank")).scores.a).toBe(2000);
	});
	it("cloverleaf wins immediately regardless of score", () => {
		const view = play(straight("bank"), sub("cloverleaf", 0, true, "bank"));
		expect(view.winners.map((p) => p.id)).toEqual(["b"]);
		expect(() => play(sub("cloverleaf", 0, true, "bank"), stop)).toThrow();
	});
});

describe("plus/minus", () => {
	it("takes 1000 from the leader and ignores dice points", () => {
		const view = play(straight("bank"), { ...swap("bank"), dicePoints: 700 });
		expect(view.scores).toEqual({ a: 1000, b: 1000, c: 0 });
	});
	it("replaces earlier points of the turn", () => {
		expect(play(straight("continue"), swap("bank")).scores.a).toBe(1000);
		expect(play(straight("continue"), swap("continue"), straight("bank")).scores.a).toBe(3000);
	});
	it("leader keeps their points", () => {
		expect(play(straight("bank"), stop, stop, swap("bank")).scores.a).toBe(3000);
	});
	it("deducts every tied leader", () => {
		expect(play(straight("bank"), straight("bank"), swap("bank")).scores).toEqual({ a: 1000, b: 1000, c: 1000 });
	});
	it("leaves a leader with less than 1000 alone, but still pays the 1000", () => {
		expect(play(sub("x2", 800, false, "bank"), swap("bank")).scores).toEqual({ a: 800, b: 1000, c: 0 });
		expect(play(sub("x2", 950, false, "bank"), swap("bank")).scores).toEqual({ a: 950, b: 1000, c: 0 });
	});
	it("takes a lead of exactly 1000 down to zero", () => {
		const thousand = sub("bonus-500", 500, true, "bank");
		expect(play(thousand, swap("bank")).scores).toEqual({ a: 0, b: 1000, c: 0 });
	});
	it("leaves the leader alone until banked and after a bust", () => {
		expect(play(straight("bank"), swap("continue")).scores.a).toBe(2000);
		expect(play(straight("bank"), swap("continue"), stop).scores).toEqual({ a: 2000, b: 0, c: 0 });
		expect(play(straight("bank"), swap("continue"), straight("bank")).scores).toEqual({ a: 1000, b: 3000, c: 0 });
	});
});

describe("end of game", () => {
	const six = [straight("continue"), straight("continue"), straight("bank")];
	it("finishes the round, then the highest score wins", () => {
		const view = play(...six, stop);
		expect(view).toMatchObject({ finalRound: true, winners: [] });
		expect(play(...six, stop, stop).winners.map((p) => p.id)).toEqual(["a"]);
	});
	it("shares the win on a tie", () => {
		expect(play(...six, ...six, stop).winners.map((p) => p.id)).toEqual(["a", "b"]);
	});
	it("ends at once when the last seat triggers it", () => {
		expect(play(stop, stop, ...six).winners.map((p) => p.id)).toEqual(["c"]);
	});
});

describe("input validation", () => {
	it("offers another turn only after a tutto on cards that allow it", () => {
		for (const card of ["bonus-200", "x2", "plus-minus", "straight"] as const) {
			expect(allowedActions(card, true)).toContain("continue");
			expect(allowedActions(card, false)).not.toContain("continue");
		}
		for (const card of ["stop", "fireworks", "cloverleaf"] as const)
			expect(allowedActions(card, true)).not.toContain("continue");
	});
	it("rejects impossible dice points", () => {
		expect(dicePointsError("x2", 75, false)).not.toBeNull();
		expect(dicePointsError("x2", 250, true)).not.toBeNull();
		expect(dicePointsError("x2", 1250, false)).not.toBeNull();
		expect(dicePointsError("x2", 2050, true)).not.toBeNull();
		expect(dicePointsError("x2", 0, false)).not.toBeNull();
		expect(dicePointsError("x2", 350, true)).toBeNull();
	});
});

describe("projections", () => {
	it("adds the carried points and the pending subturn", () => {
		const view = play(straight("continue"));
		expect(projectBank(view).a).toBe(2000);
		expect(projectBank(view, sub("bonus-300", 450, true, "bank")).a).toBe(2750);
	});
	it("shows who would lose 1000 to a plus/minus", () => {
		const view = play(straight("bank"), stop, straight("bank"));
		expect(projectBank(play(straight("bank"), stop), swap("bank"))).toEqual({ a: 1000, b: 0, c: 1000 });
		expect(projectBank(view, swap("bank"))).toEqual({ a: 3000, b: 0, c: 1000 });
	});
	it("keeps a plus/minus from an earlier subturn of the open turn", () => {
		const view = play(straight("bank"), swap("continue"));
		expect(projectBank(view)).toEqual({ a: 1000, b: 1000, c: 0 });
	});
	it("finds leaders and margins", () => {
		const view = play(straight("bank"), straight("bank"));
		expect(leaderIds(view.scores)).toEqual(["a", "b"]);
		expect(leaderIds(play().scores)).toEqual([]);
		expect(marginToLead(view.scores, "c")).toBe(-2000);
		expect(marginToLead(view.scores, "a")).toBe(0);
	});
});

describe("after the game", () => {
	it("lets the second seat start the rematch", () => {
		expect(rematchOrder([1, 2, 3])).toEqual([2, 3, 1]);
	});
	it("collects highlights", () => {
		const view = play(straight("continue"), straight("bank"), stop, sub("x2", 300, false, "bank"));
		expect(gameStats(players, view)).toEqual({
			bestTurn: { playerId: "a", value: 4000 },
			mostTuttos: { playerId: "a", value: 2 },
			mostNulls: { playerId: "b", value: 1 },
			longestChain: { playerId: "a", value: 2 },
		});
	});
});
