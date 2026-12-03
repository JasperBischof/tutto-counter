import { describe, expect, it } from "vitest";
import { allowedActions, dicePointsError, viewGame } from "./gameLogic";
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
  it("fireworks keeps carried points and can score several tuttos", () => {
    expect(play(straight("continue"), sub("fireworks", 2600, true, "bank")).scores.a).toBe(4600);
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
  it("never goes below zero", () => {
    expect(play(sub("x2", 300, false, "bank"), swap("bank")).scores).toEqual({ a: 0, b: 1000, c: 0 });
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
