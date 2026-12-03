import type { Action, CardId, Game, GameView, Subturn, Turn } from "./types";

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
  hint: string;
  tuttoLabel: string;
  takesDice: boolean;
  bonus: number;
};

const TUTTO = "Tutto reached?";
const bonusCard = (bonus: number): CardInfo => ({
  label: `+${bonus}`,
  hint: `Tutto: dice points + ${bonus}. You may stop without a tutto.`,
  tuttoLabel: TUTTO,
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
    label: "x2",
    hint: "Tutto: the dice points of this card are doubled. You may stop without a tutto.",
    tuttoLabel: TUTTO,
    takesDice: true,
    bonus: 0,
  },
  stop: {
    label: "Stop",
    hint: "The turn ends. Carried points are lost.",
    tuttoLabel: "",
    takesDice: false,
    bonus: 0,
  },
  fireworks: {
    label: "Fireworks",
    hint: "Roll until you roll a null, then enter all dice points. Nothing is lost.",
    tuttoLabel: TUTTO,
    takesDice: true,
    bonus: 0,
  },
  "plus-minus": {
    label: "±1000",
    hint: "Tutto: earlier points of this turn are replaced by 1000. The leader loses 1000 once you bank.",
    tuttoLabel: TUTTO,
    takesDice: false,
    bonus: PLUS_MINUS_POINTS,
  },
  straight: {
    label: "Straight",
    hint: "Complete 1 to 6 for 2000 points. A straight counts as a tutto.",
    tuttoLabel: "Straight completed (tutto)?",
    takesDice: false,
    bonus: STRAIGHT_POINTS,
  },
  cloverleaf: {
    label: "Cloverleaf",
    hint: "Two tuttos in a row win the game immediately.",
    tuttoLabel: "Tutto reached twice in a row?",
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
  if (tutto && points < MIN_TUTTO)
    return `A tutto is worth at least ${MIN_TUTTO} dice points.`;
  if (!tutto && points > MAX_WITHOUT_TUTTO)
    return `More than ${MAX_WITHOUT_TUTTO} dice points requires a tutto.`;
  if (card === "fireworks") return null;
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

// Takes 1000 from everyone in the lead. If the active player leads, alone or
// tied, they never lose points themselves.
function deductLeaders(scores: Record<string, number>, activeId: string) {
  const highest = Math.max(...Object.values(scores));
  for (const id of Object.keys(scores)) {
    if (id !== activeId && scores[id] === highest) {
      scores[id] = Math.max(0, highest - PLUS_MINUS_POINTS);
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
