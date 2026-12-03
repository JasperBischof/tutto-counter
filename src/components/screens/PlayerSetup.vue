<script lang="ts" setup>
import type { Player } from "../../types";
import SectionTitle from "../ui_elements/SectionTitle.vue";

const MIN_PLAYERS = 2;
const MAX_PLAYERS = 10;

const players = defineModel<Player[]>({ required: true });
const emit = defineEmits<{ start: [] }>();

function add() {
  const id = String(Math.max(...players.value.map((p) => Number(p.id))) + 1);
  players.value = [...players.value, { id, name: "" }];
}

function remove(id: string) {
  players.value = players.value.filter((player) => player.id !== id);
}

function rename(id: string, event: Event) {
  const name = (event.target as HTMLInputElement).value;
  players.value = players.value.map((player) =>
    player.id === id ? { ...player, name } : player,
  );
}

function move(index: number, offset: number) {
  const next = [...players.value];
  const [player] = next.splice(index, 1);
  if (player) next.splice(index + offset, 0, player);
  players.value = next;
}
</script>

<template>
  <section class="flex flex-1 flex-col gap-2">
    <SectionTitle title="Tutto Counter" />
    <ul class="flex flex-1 flex-col gap-2">
      <li v-for="(player, index) in players" :key="player.id" class="flex gap-1">
        <button
          class="w-10 rounded border disabled:opacity-30"
          aria-label="Move up"
          :disabled="index === 0"
          @click="move(index, -1)"
        >
          ↑
        </button>
        <button
          class="w-10 rounded border disabled:opacity-30"
          aria-label="Move down"
          :disabled="index === players.length - 1"
          @click="move(index, 1)"
        >
          ↓
        </button>
        <input
          class="min-w-0 flex-1 rounded border p-2"
          type="text"
          :value="player.name"
          :placeholder="`Player ${index + 1}`"
          @input="rename(player.id, $event)"
        />
        <button
          class="w-10 rounded border disabled:opacity-30"
          aria-label="Remove player"
          :disabled="players.length <= MIN_PLAYERS"
          @click="remove(player.id)"
        >
          ×
        </button>
      </li>
      <li v-if="players.length < MAX_PLAYERS">
        <button class="w-full rounded border p-2" @click="add">Add player</button>
      </li>
    </ul>
    <button class="rounded bg-purple-700 p-3 text-white" @click="emit('start')">
      Start game
    </button>
  </section>
</template>
