import type { CardId } from "./types";

const BONUS = "bg-sky-100 text-sky-900";

export const CARD_STYLES: Record<CardId, string> = {
  "bonus-200": BONUS,
  "bonus-300": BONUS,
  "bonus-400": BONUS,
  "bonus-500": BONUS,
  "bonus-600": BONUS,
  x2: "bg-violet-200 text-violet-900",
  stop: "bg-red-200 text-red-900",
  fireworks: "bg-orange-200 text-orange-900",
  "plus-minus": "bg-amber-200 text-amber-900",
  straight: "bg-teal-200 text-teal-900",
  cloverleaf: "bg-green-300 text-green-950",
};
