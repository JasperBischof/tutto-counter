<script lang="ts" setup>
import { computed, ref } from "vue";
import { gameStats } from "../../gameLogic";
import { playerColor } from "../../playerColors";
import type { GameView, Player } from "../../types";
import Scoreboard from "./Scoreboard.vue";

const props = defineProps<{ players: Player[]; view: GameView }>();
const emit = defineEmits<{ undo: []; rematch: []; restart: [] }>();

const showScoreboard = ref(false);
const score = (id: string) => props.view.scores[id] ?? 0;
const nameOf = (id: string) => props.players.find((p) => p.id === id)?.name ?? "";
const rounds = computed(() => Math.ceil(props.view.turns.length / props.players.length));

// Second place on the left, winner in the middle, third on the right.
// Winners come first, which also covers a cloverleaf win with fewer points.
const podium = computed(() => {
	const won = (p: Player) => (props.view.winners.some((w) => w.id === p.id) ? 1 : 0);
	const top = [...props.players]
		.sort((a, b) => won(b) - won(a) || score(b.id) - score(a.id))
		.slice(0, 3);
	const places = top.map((player) => {
		const place = won(player)
			? 1
			: top.findIndex((p) => !won(p) && score(p.id) === score(player.id)) + 1;
		return { player, place, height: [96, 70, 48][place - 1]! };
	});
	const [first, second, third] = places;
	return [second, first, third].filter((p) => p !== undefined);
});

const stats = computed(() => {
	const s = gameStats(props.players, props.view);
	return [
		{ label: "Best turn", value: s.bestTurn, unit: "" },
		{ label: "Most tuttos", value: s.mostTuttos, unit: "" },
		{ label: "Most nulls", value: s.mostNulls, unit: "" },
		{ label: "Longest chain", value: s.longestChain, unit: " cards" },
	].filter((stat) => stat.value);
});
</script>

<template>
	<section class="flex flex-1 flex-col gap-3">
		<div class="rounded-3xl bg-violet-700 p-5 text-center text-white">
			<p class="text-sm text-violet-200">
				{{ view.winners.length > 1 ? "Shared win" : "Winner" }}
			</p>
			<p class="text-[38px] leading-tight font-extrabold tracking-tight wrap-break-word">
				{{ view.winners.map((p) => p.name).join(" & ") }}
			</p>
			<p v-if="view.wonByCloverleaf" class="mt-1 text-violet-200">
				Two tuttos with the cloverleaf
			</p>
			<template v-else>
				<p class="text-3xl font-extrabold tabular-nums">
					{{ score(view.winners[0]!.id) }}
				</p>
				<p class="text-sm text-violet-200">in {{ rounds }} {{ rounds === 1 ? "round" : "rounds" }}</p>
			</template>
		</div>

		<ol class="grid items-end gap-2 text-center" :class="podium.length === 3 ? 'grid-cols-[1fr_1.15fr_1fr]' : 'grid-cols-2'" aria-label="Podium">
			<li v-for="entry in podium" :key="entry.player.id" class="flex min-w-0 flex-col items-center gap-1">
				<span class="w-full truncate text-sm font-semibold">{{ entry.player.name }}</span>
				<span class="text-sm text-stone-600 tabular-nums">{{ score(entry.player.id) }}</span>
				<span
					class="grid w-full place-items-center rounded-t-2xl rounded-b-md text-2xl font-extrabold text-white"
					:style="{ height: `${entry.height}px`, background: playerColor(players, entry.player.id) }"
					:aria-label="`Place ${entry.place}`"
				>
					{{ entry.place }}
				</span>
			</li>
		</ol>

		<dl v-if="stats.length" class="grid grid-cols-2 gap-1.5">
			<div v-for="stat in stats" :key="stat.label" class="panel px-3 py-2.5">
				<dt class="text-xs text-stone-600">{{ stat.label }}</dt>
				<dd class="font-bold">{{ nameOf(stat.value!.playerId) }} · {{ stat.value!.value }}{{ stat.unit }}</dd>
			</div>
		</dl>

		<Scoreboard v-if="showScoreboard" :players="players" :view="view" />

		<div class="mt-auto flex gap-2">
			<button
				class="btn flex-1 bg-white shadow-sm"
				:aria-expanded="showScoreboard"
				@click="showScoreboard = !showScoreboard"
			>
				{{ showScoreboard ? "Hide scoreboard" : "Scoreboard" }}
			</button>
			<button class="btn btn-primary flex-1" @click="emit('rematch')">
				Rematch
			</button>
		</div>
		<div class="flex justify-between text-sm font-medium">
			<button class="px-2 py-1.5 text-stone-600" @click="emit('undo')">
				↶ Undo last entry
			</button>
			<button class="px-2 py-1.5 text-stone-600" @click="emit('restart')">
				New players
			</button>
		</div>
	</section>
</template>
