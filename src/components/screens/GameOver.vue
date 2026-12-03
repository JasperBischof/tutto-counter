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
    <div class="rounded-3xl bg-violet-700 p-6 text-center text-white">
      <p class="text-4xl font-bold wrap-break-word">
        {{ view.winners.map((p) => p.name).join(" & ") }}
      </p>
      <p class="mt-1 text-lg">
        {{ view.winners.length > 1 ? "share the win!" : "wins!" }}
      </p>
      <p v-if="view.wonByCloverleaf" class="mt-2 text-violet-200">
        Two tuttos with the cloverleaf
      </p>
      <p v-else class="mt-2 text-5xl font-bold tabular-nums">
        {{ view.scores[view.winners[0]!.id] }}
      </p>
    </div>
    <Scoreboard class="flex-1" :players="players" :view="view" />
    <div class="flex gap-2">
      <button class="btn flex-1 bg-white" @click="emit('undo')">Undo</button>
      <button
        class="btn btn-primary flex-1"
        @click="emit('restart')"
      >
        New game
      </button>
    </div>
  </section>
</template>
