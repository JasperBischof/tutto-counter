<script lang="ts" setup>
import { computed, ref } from "vue";
import {
  CARD_IDS,
  CARDS,
  allowedActions,
  dicePointsError,
  carriedAfter,
} from "../../gameLogic";
import { CARD_STYLES } from "../../cardStyles";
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

const score = computed(
  () => props.view.scores[props.view.activePlayer.id] ?? 0,
);
const turnLabel = computed(() =>
  props.view.subturnNumber > 1
    ? `This turn · subturn ${props.view.subturnNumber}`
    : "This turn",
);

function selectCard(id: CardId) {
  card.value = id;
  points.value = 0;
  tutto.value = false;
}

function appendDigit(digit: string) {
  const next = Number(`${points.value}${digit}`);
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
    <div class="flex rounded-full bg-stone-200 p-1">
      <button
        v-for="name in TABS"
        :key="name"
        class="h-10 flex-1 rounded-full font-semibold capitalize"
        :class="tab === name ? 'bg-white shadow-sm' : 'text-stone-600'"
        :aria-pressed="tab === name"
        @click="tab = name"
      >
        {{ name }}
      </button>
    </div>

    <p
      v-if="view.finalRound"
      class="rounded-full bg-orange-200 px-3 py-1 text-center text-sm font-semibold text-orange-950"
    >
      Final round – highest score wins
    </p>

    <Scoreboard
      v-if="tab === 'scoreboard'"
      class="flex-1"
      :players="players"
      :view="view"
    />

    <div v-else class="flex flex-1 flex-col gap-2">
      <header class="rounded-3xl bg-violet-700 px-5 py-3 text-white">
        <h1 class="truncate text-xl font-semibold">
          {{ view.activePlayer.name }}
        </h1>
        <div class="flex items-end justify-between gap-3">
          <p>
            <span class="block text-sm text-violet-200">Score</span>
            <strong class="text-5xl leading-none tabular-nums">{{ score }}</strong>
          </p>
          <p v-if="card || view.carried > 0" class="text-right">
            <span class="block text-sm text-violet-200">{{ turnLabel }}</span>
            <strong class="text-3xl leading-none tabular-nums">+{{ total }}</strong>
          </p>
        </div>
      </header>

      <template v-if="!card || !info">
        <h2 class="pt-1 text-center font-medium text-stone-600">
          Which card was drawn?
        </h2>
        <div
          class="grid flex-1 auto-rows-fr grid-cols-6 gap-2"
          role="group"
          aria-label="Drawn card"
        >
          <button
            v-for="(id, index) in CARD_IDS"
            :key="id"
            class="min-h-16 rounded-2xl text-lg font-bold transition active:scale-95"
            :class="[CARD_STYLES[id], index < 9 ? 'col-span-2' : 'col-span-3']"
            @click="selectCard(id)"
          >
            {{ CARDS[id].label }}
          </button>
        </div>
      </template>

      <template v-else>
        <button
          class="flex items-center gap-3 rounded-2xl px-4 py-2 text-left"
          :class="CARD_STYLES[card]"
          @click="card = null"
        >
          <span class="min-w-0 flex-1">
            <strong class="block text-xl">{{ info.label }}</strong>
            <span class="block text-sm leading-tight">{{ info.hint }}</span>
          </span>
          <span class="text-sm font-semibold underline">Change</span>
        </button>

        <label
          v-if="info.tuttoLabel"
          class="panel flex min-h-12 items-center gap-3 px-4 py-2 font-semibold"
        >
          <input v-model="tutto" type="checkbox" class="size-6 accent-violet-700" />
          {{ info.tuttoLabel }}
        </label>

        <template v-if="info.takesDice">
          <p class="flex items-center justify-between gap-3 px-4">
            <span v-if="visibleError" role="alert" class="text-sm leading-tight text-red-700">
              {{ visibleError }}
            </span>
            <span v-else class="text-stone-600">Dice points</span>
            <strong class="text-4xl tabular-nums">{{ points }}</strong>
          </p>
          <Keypad
            @digit="appendDigit"
            @backspace="points = Math.floor(points / 10)"
          />
        </template>

        <div class="flex gap-2" :class="{ 'mt-auto': !info.takesDice }">
          <button
            v-for="action in actions"
            :key="action"
            class="btn flex-1"
            :class="{
              'btn-primary': action === 'bank',
              'btn-secondary': action === 'continue',
              'btn-danger': action === 'bust',
            }"
            :disabled="action !== 'bust' && error !== null"
            @click="submit(action)"
          >
            {{ actionLabel(action) }}
          </button>
        </div>
      </template>
    </div>

    <footer class="flex justify-between text-sm font-medium">
      <button
        class="px-2 py-1.5 text-stone-600 disabled:opacity-35"
        :disabled="!canUndo"
        @click="emit('undo')"
      >
        Undo last entry
      </button>
      <button class="px-2 py-1.5 text-red-700" @click="emit('quit')">
        Quit game
      </button>
    </footer>
  </section>
</template>
