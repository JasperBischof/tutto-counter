<script setup lang="ts">
import { computed, ref, watch } from "vue";
import type { Game, Player, Subturn } from "./types";
import { viewGame } from "./gameLogic";
import { load, save } from "./storage";
import PlayerSetup from "./components/screens/PlayerSetup.vue";
import GameOver from "./components/screens/GameOver.vue";
import TurnScreen from "./components/screens/TurnScreen.vue";

const saved = load();
const players = ref<Player[]>(
  saved?.players ?? [
    { id: "1", name: "Franzi" },
    { id: "2", name: "Jasper" },
  ],
);
const game = ref<Game | null>(saved?.game ?? null);
const view = computed(() => (game.value ? viewGame(game.value) : null));

watch(
  [players, game],
  () => save({ players: players.value, game: game.value }),
  { deep: true },
);

function start() {
  game.value = {
    players: players.value.map((player, index) => ({
      ...player,
      name: player.name.trim() || `Player ${index + 1}`,
    })),
    subturns: [],
  };
}

function submit(subturn: Subturn) {
  game.value?.subturns.push(subturn);
}

function undo() {
  game.value?.subturns.pop();
}

function quit() {
  if (window.confirm("Quit this game? The scores will be lost.")) {
    game.value = null;
  }
}
</script>

<template>
  <main class="mx-auto flex min-h-dvh max-w-lg flex-col p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
    <PlayerSetup v-if="!game || !view" v-model="players" @start="start" />
    <GameOver
      v-else-if="view.winners.length"
      :players="game.players"
      :view="view"
      @undo="undo"
      @restart="game = null"
    />
    <TurnScreen
      v-else
      :key="game.subturns.length"
      :players="game.players"
      :view="view"
      :canUndo="game.subturns.length > 0"
      @submit="submit"
      @undo="undo"
      @quit="quit"
    />
  </main>
</template>
