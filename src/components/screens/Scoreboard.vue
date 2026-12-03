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
const ranking = computed(() =>
  [...props.players].sort(
    (a, b) => (props.view.scores[b.id] ?? 0) - (props.view.scores[a.id] ?? 0),
  ),
);

function isLeader(id: string) {
  return highest.value > 0 && props.view.scores[id] === highest.value;
}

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
  <div>
    <ol class="mb-3 flex flex-col gap-1.5">
      <li
        v-for="player in ranking"
        :key="player.id"
        class="panel flex items-center justify-between gap-3 px-4 py-2"
        :class="{
          'ring-2 ring-violet-700':
            !view.winners.length && player.id === view.activePlayer.id,
        }"
      >
        <span class="truncate text-lg font-medium">{{ player.name }}</span>
        <strong
          class="text-3xl tabular-nums"
          :class="{ 'text-violet-700': isLeader(player.id) }"
        >
          {{ view.scores[player.id] }}
        </strong>
      </li>
    </ol>
    <p v-if="!rounds.length" class="p-4 text-center text-stone-600">
      No turns played yet
    </p>
    <div v-else class="panel overflow-x-auto p-2">
    <table class="w-full text-right tabular-nums">
      <thead class="border-b border-stone-200">
        <tr>
          <th class="p-1 text-left">#</th>
          <th
            v-for="player in players"
            :key="player.id"
            class="p-1"
            :class="{
              'text-violet-700':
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
          class="align-top even:bg-stone-50"
        >
          <td class="p-1 text-left">{{ index + 1 }}</td>
          <td v-for="(player, seat) in players" :key="player.id" class="p-1">
            <template v-if="round[seat]">
              <strong>{{ resultLabel(round[seat]) }}</strong>
              <div
                v-for="(subturn, n) in round[seat].subturns"
                :key="n"
                class="text-xs text-stone-500"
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
    </table>
    </div>
  </div>
</template>
