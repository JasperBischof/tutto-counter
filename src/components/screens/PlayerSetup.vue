<script lang="ts" setup>
import { ref, watch } from "vue";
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

// The list is only reordered on drop. While dragging, rows are just shifted
// visually, so the pressed element stays in place in the DOM and keeps
// receiving pointer events.
type Drag = {
  pointerId: number;
  from: number;
  to: number;
  startY: number;
  offset: number;
  // Distance between the tops of two neighbouring rows.
  step: number;
};

const EDGE = 60;
const drag = ref<Drag | null>(null);

// Any other change to the list makes the dragged positions meaningless.
watch(players, () => (drag.value = null));

function startDrag(event: PointerEvent, index: number) {
  if (drag.value || event.button !== 0) return;
  const handle = event.currentTarget as HTMLElement;
  const rows = handle.closest("ul")!.querySelectorAll<HTMLElement>("li");
  event.preventDefault();
  handle.setPointerCapture(event.pointerId);
  drag.value = {
    pointerId: event.pointerId,
    from: index,
    to: index,
    startY: event.clientY + window.scrollY,
    offset: 0,
    step: rows[1]!.offsetTop - rows[0]!.offsetTop,
  };
}

function moveDrag(event: PointerEvent) {
  const current = drag.value;
  if (!current || event.pointerId !== current.pointerId) return;
  if (event.clientY < EDGE) window.scrollBy(0, -10);
  else if (event.clientY > window.innerHeight - EDGE) window.scrollBy(0, 10);

  const min = -current.from * current.step;
  const max = (players.value.length - 1 - current.from) * current.step;
  const offset = event.clientY + window.scrollY - current.startY;
  current.offset = Math.min(max, Math.max(min, offset));
  current.to = current.from + Math.round(current.offset / current.step);
}

function endDrag(event: PointerEvent) {
  const current = drag.value;
  if (!current || event.pointerId !== current.pointerId) return;
  drag.value = null;
  if (event.type === "pointerup" && current.to !== current.from) {
    move(current.from, current.to - current.from);
  }
}

function rowOffset(index: number) {
  if (!drag.value) return 0;
  const { from, to, offset, step } = drag.value;
  if (index === from) return offset;
  if (index > from && index <= to) return -step;
  if (index < from && index >= to) return step;
  return 0;
}
</script>

<template>
  <section class="flex flex-1 flex-col gap-2">
    <SectionTitle title="Tutto Counter" />
    <ul class="flex flex-1 flex-col gap-2">
      <li
        v-for="(player, index) in players"
        :key="player.id"
        class="panel flex items-center gap-1 p-2"
        :class="{
          'relative z-10 shadow-xl ring-2 ring-violet-700': drag?.from === index,
          'transition-transform': drag && drag.from !== index,
        }"
        :style="drag ? { transform: `translateY(${rowOffset(index)}px)` } : {}"
      >
        <!-- The arrows are the keyboard and screen reader alternative. -->
        <span
          class="flex h-11 w-8 shrink-0 cursor-grab items-center justify-center text-xl text-stone-500 select-none active:cursor-grabbing"
          style="touch-action: none; -webkit-touch-callout: none"
          aria-hidden="true"
          title="Drag to reorder"
          data-drag-handle
          @pointerdown="startDrag($event, index)"
          @pointermove="moveDrag"
          @pointerup="endDrag"
          @pointercancel="endDrag"
          @lostpointercapture="endDrag"
        >
          ⠿
        </span>
        <button
          class="size-11 shrink-0 rounded-xl bg-stone-100 text-lg active:bg-stone-200 disabled:opacity-30"
          aria-label="Move up"
          :disabled="index === 0"
          @click="move(index, -1)"
        >
          ↑
        </button>
        <button
          class="size-11 shrink-0 rounded-xl bg-stone-100 text-lg active:bg-stone-200 disabled:opacity-30"
          aria-label="Move down"
          :disabled="index === players.length - 1"
          @click="move(index, 1)"
        >
          ↓
        </button>
        <input
          class="h-11 min-w-0 flex-1 rounded-xl px-3 text-lg font-medium"
          type="text"
          :aria-label="`Name of player ${index + 1}`"
          :value="player.name"
          :placeholder="`Player ${index + 1}`"
          @input="rename(player.id, $event)"
        />
        <button
          class="size-11 shrink-0 rounded-xl bg-stone-100 text-lg active:bg-stone-200 disabled:opacity-30"
          aria-label="Remove player"
          :disabled="players.length <= MIN_PLAYERS"
          @click="remove(player.id)"
        >
          ×
        </button>
      </li>
      <li v-if="players.length < MAX_PLAYERS">
        <button class="btn btn-secondary w-full" @click="add">Add player</button>
      </li>
    </ul>
    <button class="btn btn-primary text-lg" @click="emit('start')">
      Start game
    </button>
  </section>
</template>
