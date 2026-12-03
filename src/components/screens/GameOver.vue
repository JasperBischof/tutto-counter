<script lang="ts" setup>
import type { GameView, Player } from "../../types";
import Scoreboard from "./Scoreboard.vue";
import SectionTitle from "../ui_elements/SectionTitle.vue";

defineProps<{ players: Player[]; view: GameView }>();
const emit = defineEmits<{ undo: []; restart: [] }>();
</script>

<template>
  <section class="flex flex-1 flex-col gap-2">
    <SectionTitle title="Game over" />
    <p class="text-center text-xl">
      <strong>{{ view.winners.map((p) => p.name).join(" & ") }}</strong>
      {{ view.winners.length > 1 ? "share the win!" : "wins!" }}
    </p>
    <p v-if="view.wonByCloverleaf" class="text-center text-slate-500">
      Two tuttos with the cloverleaf
    </p>
    <Scoreboard class="flex-1" :players="players" :view="view" />
    <div class="flex gap-2">
      <button class="flex-1 rounded border p-3" @click="emit('undo')">Undo</button>
      <button
        class="flex-1 rounded bg-purple-700 p-3 text-white"
        @click="emit('restart')"
      >
        New game
      </button>
    </div>
  </section>
</template>
