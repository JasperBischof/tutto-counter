<script setup lang="ts">
import { computed, ref, watch } from "vue";
import type { Game, Player, Subturn } from "./types";
import { rematchOrder, viewGame } from "./gameLogic";
import { load, save } from "./storage";
import { useWakeLock } from "./composables/wakeLock";
import { vibrate } from "./composables/haptics";
import PlayerSetup from "./components/screens/PlayerSetup.vue";
import GameOver from "./components/screens/GameOver.vue";
import TurnScreen from "./components/screens/TurnScreen.vue";
import Handover from "./components/ui_elements/Handover.vue";
import ConfirmSheet from "./components/ui_elements/ConfirmSheet.vue";

const saved = load();
const players = ref<Player[]>(
	saved?.players ?? [
		{ id: "1", name: "Franzi" },
		{ id: "2", name: "Jasper" },
	],
);
const game = ref<Game | null>(saved?.game ?? null);
const view = computed(() => (game.value ? viewGame(game.value) : null));
const playing = computed(() => !!view.value && !view.value.winners.length);

watch(
	[players, game],
	() => save({ players: players.value, game: game.value }),
	{ deep: true },
);

useWakeLock(playing);

// After a finished turn: a screen for passing the phone on, with a note on
// what was just entered and a way to take it back.
const handover = ref<string | null>(null);

function start(order = players.value) {
	game.value = {
		players: order.map((player, index) => ({
			...player,
			name: player.name.trim() || `Player ${index + 1}`,
		})),
		subturns: [],
	};
	handover.value = null;
}

function rematch() {
	if (!game.value) return;
	players.value = rematchOrder(game.value.players);
	start();
}

function submit(subturn: Subturn) {
	if (!game.value || !view.value) return;
	const name = view.value.activePlayer.name;
	const carried = view.value.carried;
	game.value.subturns.push(subturn);
	const next = view.value;

	if (subturn.action === "bust") vibrate([60, 40, 60]);
	else if (subturn.tutto) vibrate(30);

	if (next.winners.length || subturn.action === "continue") return;
	if (subturn.action === "bust") {
		handover.value = carried ? `${name}: null, ${carried} lost` : `${name}: null`;
	} else {
		const turn = next.turns.at(-1)!;
		handover.value = `${name} banked ${turn.deltas[turn.playerId] ?? 0}`;
	}
}

function undo() {
	game.value?.subturns.pop();
	handover.value = null;
}

const confirmingQuit = ref(false);

function quit() {
	confirmingQuit.value = false;
	game.value = null;
	handover.value = null;
}
</script>

<template>
	<main class="mx-auto flex min-h-dvh max-w-lg flex-col p-3 pt-[max(0.75rem,env(safe-area-inset-top))] pb-[max(0.75rem,env(safe-area-inset-bottom))]">
		<PlayerSetup v-if="!game || !view" v-model="players" @start="start()" />
		<GameOver
			v-else-if="view.winners.length"
			:players="game.players"
			:view="view"
			@undo="undo"
			@rematch="rematch"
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
			@quit="confirmingQuit = true"
		/>
	</main>
	<Handover
		v-if="handover && game && view && playing"
		:players="game.players"
		:view="view"
		:lastEntry="handover"
		@dismiss="handover = null"
		@undo="undo"
	/>
	<ConfirmSheet
		:open="confirmingQuit"
		title="Quit this game?"
		message="The scores will be lost."
		confirmLabel="Quit game"
		@confirm="quit"
		@cancel="confirmingQuit = false"
	/>
</template>
