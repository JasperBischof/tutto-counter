<script lang="ts" setup>
import { computed, ref } from "vue";
import {
  CARD_IDS,
  CARDS,
  allowedActions,
  dicePointsError,
  carriedAfter,
} from "../../gameLogic";
import type { Action, CardId, GameView, Player, Subturn } from "../../types";
import Keypad from "../ui_elements/Keypad.vue";
import Scoreboard from "./Scoreboard.vue";

const props = defineProps<{
  players: Player[];
  view: GameView;
  canUndo: boolean;
}>();
const emit = defineEmits<{ submit: [Subturn]; undo: []; quit: [] }>();

const TABS = ["turn", "scoreboard"] as const;
const tab = ref<(typeof TABS)[number]>("turn");
const card = ref<CardId | null>(null);
const points = ref(0);
const tutto = ref(false);

const info = computed(() => (card.value ? CARDS[card.value] : null));
const actions = computed(() =>
  card.value ? allowedActions(card.value, tutto.value) : [],
);
const error = computed(() =>
  card.value ? dicePointsError(card.value, points.value, tutto.value) : null,
);
// Don't complain before the player has entered anything.
const visibleError = computed(() =>
  points.value > 0 || tutto.value ? error.value : null,
);

function build(action: Action): Subturn {
  return {
    card: card.value!,
    dicePoints: info.value?.takesDice && action !== "bust" ? points.value : 0,
    tutto: tutto.value,
    action,
  };
}

const total = computed(() => {
  const { carried } = props.view;
  if (!card.value || !actions.value.includes("bank")) return carried;
  return carriedAfter(build("bank"), carried);
});

function selectCard(id: CardId) {
  card.value = id;
  points.value = 0;
  tutto.value = false;
}

function appendDigits(digits: string) {
  const next = Number(`${points.value}${digits}`);
  if (next < 100000) points.value = next;
}

function actionLabel(action: Action) {
  if (action === "continue") return "Play another turn";
  if (action === "bank") {
    return card.value === "cloverleaf" ? "Win the game" : `Bank ${total.value}`;
  }
  return card.value === "stop" ? "End turn" : "Null – lose this turn";
}

function submit(action: Action) {
  if (action !== "bust" && error.value) return;
  emit("submit", build(action));
}
</script>

<template>
  <section class="flex flex-1 flex-col gap-2">
    <div class="flex rounded-full bg-slate-200">
      <button
        v-for="name in TABS"
        :key="name"
        class="h-11 flex-1 rounded-full capitalize"
        :class="{ 'bg-slate-400': tab === name }"
        @click="tab = name"
      >
        {{ name }}
      </button>
    </div>

    <p v-if="view.finalRound" class="rounded bg-orange-100 p-1 text-center">
      Final round – highest score wins
    </p>

    <Scoreboard
      v-if="tab === 'scoreboard'"
      class="flex-1"
      :players="players"
      :view="view"
    />

    <div v-else class="flex flex-1 flex-col gap-2">
      <header class="text-center">
        <h1 class="text-3xl font-bold">{{ view.activePlayer.name }}'s turn</h1>
        <p class="text-slate-500">
          Score {{ view.scores[view.activePlayer.id] }}
          <template v-if="view.subturnNumber > 1">
            · subturn {{ view.subturnNumber }} ·
            <strong class="text-purple-700">{{ view.carried }} at risk</strong>
          </template>
        </p>
      </header>

      <div class="grid grid-cols-5 gap-1" role="group" aria-label="Drawn card">
        <button
          v-for="id in CARD_IDS"
          :key="id"
          class="h-10 rounded-full text-sm"
          :class="[
            card === id ? 'bg-purple-700 text-white' : 'bg-slate-100',
            CARDS[id].label.length > 6 ? 'col-span-2' : '',
          ]"
          :aria-pressed="card === id"
          @click="selectCard(id)"
        >
          {{ CARDS[id].label }}
        </button>
      </div>

      <p v-if="!card || !info" class="p-4 text-center text-slate-500">
        Choose the drawn card
      </p>
      <template v-else>
        <p class="text-center text-sm text-slate-500">{{ info.hint }}</p>

        <label
          v-if="info.tuttoLabel"
          class="flex items-center gap-3 rounded border p-3"
        >
          <input v-model="tutto" type="checkbox" class="size-6" />
          {{ info.tuttoLabel }}
        </label>

        <template v-if="info.takesDice">
          <p class="text-center">
            <span class="text-sm text-slate-500">Dice points </span>
            <strong class="text-3xl">{{ points }}</strong>
          </p>
          <Keypad
            @digits="appendDigits"
            @backspace="points = Math.floor(points / 10)"
          />
        </template>
        <p v-if="visibleError" role="alert" class="text-center text-sm text-red-700">
          {{ visibleError }}
        </p>

        <div class="flex gap-2">
          <button
            v-for="action in actions"
            :key="action"
            class="min-h-12 flex-1 rounded p-2 disabled:opacity-30"
            :class="
              action === 'bust' ? 'border border-red-700 text-red-700' : 'bg-purple-700 text-white'
            "
            :disabled="action !== 'bust' && error !== null"
            @click="submit(action)"
          >
            {{ actionLabel(action) }}
          </button>
        </div>
      </template>
    </div>

    <footer class="mt-auto flex justify-between text-sm">
      <button class="p-2 disabled:opacity-30" :disabled="!canUndo" @click="emit('undo')">
        Undo last entry
      </button>
      <button class="p-2 text-red-700" @click="emit('quit')">Quit game</button>
    </footer>
  </section>
</template>
