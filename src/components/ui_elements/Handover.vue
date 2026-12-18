<script lang="ts" setup>
import { computed, onMounted, ref } from "vue";
import { marginToLead } from "../../gameLogic";
import { playerColor } from "../../playerColors";
import type { GameView, Player } from "../../types";
import Snackbar from "./Snackbar.vue";

// Shown after every finished turn, so the phone can be passed on and the
// next player sees clearly that it's their turn.
const props = defineProps<{
	players: Player[];
	view: GameView;
	// What was just entered, e.g. "Franzi banked 1950".
	lastEntry: string;
}>();
const emit = defineEmits<{ dismiss: []; undo: [] }>();

const player = computed(() => props.view.activePlayer);
const score = computed(() => props.view.scores[player.value.id] ?? 0);
const standing = computed(() => {
	const margin = marginToLead(props.view.scores, player.value.id);
	if (margin > 0) return "in the lead";
	if (margin < 0) return `${-margin} behind 1st`;
	return score.value > 0 ? "tied for the lead" : "no points yet";
});

const button = ref<HTMLButtonElement | null>(null);
onMounted(() => button.value?.focus());
</script>

<template>
	<div class="fixed inset-0 z-20 bg-violet-700 text-white">
		<div class="mx-auto flex h-full max-w-lg flex-col gap-3 p-3 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1.25rem,env(safe-area-inset-bottom))]">
			<div class="flex shrink-0 gap-1.5 overflow-x-auto opacity-90 [scrollbar-width:none]" aria-label="Standings">
				<span
					v-for="p in players"
					:key="p.id"
					class="flex min-w-max flex-1 items-center gap-1.5 rounded-full py-1.5 pr-2.5 pl-2 text-sm"
					:class="p.id === player.id ? 'bg-white text-stone-900' : 'bg-white/15'"
				>
					<span class="size-2.5 rounded-full ring-1 ring-white" :style="{ background: playerColor(players, p.id) }"></span>
					<span class="max-w-24 truncate">{{ p.name }}</span>
					<b class="ml-auto pl-1 tabular-nums">{{ view.scores[p.id] }}</b>
				</span>
			</div>
			<button
				ref="button"
				class="flex flex-1 flex-col items-center justify-center gap-3 text-center"
				:aria-label="`Start ${player.name}'s turn`"
				@click="emit('dismiss')"
			>
				<span
					class="grid size-20 place-items-center rounded-full bg-white text-4xl font-extrabold"
					:style="{ color: playerColor(players, player.id) }"
					aria-hidden="true"
				>
					{{ player.name[0]?.toUpperCase() }}
				</span>
				<span class="text-5xl leading-tight font-extrabold tracking-tight wrap-anywhere">
					{{ player.name }}'s turn
				</span>
				<span class="text-lg text-violet-200 tabular-nums">{{ score }} points · {{ standing }}</span>
				<span class="mt-8 text-sm text-violet-200">Tap to start</span>
			</button>
			<Snackbar :message="lastEntry" @undo="emit('undo')" />
		</div>
	</div>
</template>
