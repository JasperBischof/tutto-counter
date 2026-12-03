<script lang="ts" setup>
import { computed } from "vue";
import { CARDS, resetsTurn } from "../../gameLogic";
import type { GameView, Player, ScoredSubturn, Turn } from "../../types";

const props = defineProps<{ players: Player[]; view: GameView }>();

// Every player has exactly one turn per round, in seat order.
const rounds = computed(() => {
  const size = props.players.length;
  const { turns } = props.view;
  return Array.from({ length: Math.ceil(turns.length / size) }, (_, round) =>
    turns.slice(round * size, (round + 1) * size),
  );
});
const highest = computed(() => Math.max(...Object.values(props.view.scores)));

function gainLabel(subturn: ScoredSubturn) {
  if (subturn.card === "cloverleaf" && subturn.tutto) return "win";
  return subturn.action === "bust" ? "bust" : `+${subturn.gain}`;
}

// Lost to a bust or replaced by a later plus/minus card.
function isLost(turn: Turn, index: number) {
  return turn.result === "bust"
    ? turn.subturns[index]?.action !== "bust"
    : turn.subturns.slice(index + 1).some(resetsTurn);
}

function resultLabel(turn: Turn) {
  if (turn.result === "open") return `(${turn.carried})`;
  return String(turn.deltas[turn.playerId] ?? 0);
}

// Points a player lost to other players' plus/minus cards in this round.
function losses(round: Turn[], playerId: string) {
  return round.reduce(
    (sum, turn) =>
      turn.playerId === playerId ? sum : sum + (turn.deltas[playerId] ?? 0),
    0,
  );
}
</script>

<template>
  <div class="overflow-x-auto">
    <table class="w-full text-right text-sm">
      <thead class="border-b">
        <tr>
          <th class="p-1 text-left">#</th>
          <th
            v-for="player in players"
            :key="player.id"
            class="p-1"
            :class="{
              'text-purple-700':
                !view.winners.length && player.id === view.activePlayer.id,
            }"
          >
            {{ player.name }}
          </th>
        </tr>
      </thead>
      <tbody>
        <tr
          v-for="(round, index) in rounds"
          :key="index"
          class="align-top even:bg-slate-100"
        >
          <td class="p-1 text-left">{{ index + 1 }}</td>
          <td v-for="(player, seat) in players" :key="player.id" class="p-1">
            <template v-if="round[seat]">
              <strong>{{ resultLabel(round[seat]) }}</strong>
              <div
                v-for="(subturn, n) in round[seat].subturns"
                :key="n"
                class="text-xs text-slate-500"
                :class="{ 'line-through': isLost(round[seat], n) }"
              >
                {{ CARDS[subturn.card].label }}<span v-if="subturn.tutto"> · tutto</span>: {{ gainLabel(subturn) }}
              </div>
            </template>
            <div v-if="losses(round, player.id)" class="text-xs text-red-700">
              ±1000: {{ losses(round, player.id) }}
            </div>
          </td>
        </tr>
      </tbody>
      <tfoot class="border-t font-bold">
        <tr>
          <td class="p-1 text-left">Total</td>
          <td
            v-for="player in players"
            :key="player.id"
            class="p-1"
            :class="{ 'text-orange-600': view.scores[player.id] === highest }"
          >
            {{ view.scores[player.id] }}
          </td>
        </tr>
      </tfoot>
    </table>
  </div>
</template>
