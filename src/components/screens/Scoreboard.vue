<script lang="ts" setup>
import { computed } from "vue";
import { CARDS, WINNING_SCORE, resetsTurn } from "../../gameLogic";
import { CARD_STYLES } from "../../cardStyles";
import { playerColor } from "../../playerColors";
import type { GameView, Player, ScoredSubturn, Turn } from "../../types";

const props = defineProps<{ players: Player[]; view: GameView }>();

const score = (id: string) => props.view.scores[id] ?? 0;
const nameOf = (id: string) => props.players.find((p) => p.id === id)?.name ?? "";
const playing = (id: string) =>
	!props.view.winners.length && id === props.view.activePlayer.id;

// Every player has exactly one turn per round, in seat order. Newest first.
const rounds = computed(() => {
	const size = props.players.length;
	const { turns } = props.view;
	return Array.from({ length: Math.ceil(turns.length / size) }, (_, round) => ({
		number: round + 1,
		turns: turns.slice(round * size, (round + 1) * size),
	})).reverse();
});

const ranking = computed(() => {
	const sorted = [...props.players].sort((a, b) => score(b.id) - score(a.id));
	// Tied players share a rank.
	return sorted.map((player) => ({
		player,
		rank: sorted.findIndex((p) => score(p.id) === score(player.id)) + 1,
	}));
});

function note(player: Player) {
	const leader = ranking.value[0]!.player;
	const gap = score(leader.id) - score(player.id);
	const toGo = WINNING_SCORE - score(player.id);
	const parts = [
		gap > 0
			? `${gap} behind ${leader.name}`
			: toGo > 0
				? `${toGo} to ${WINNING_SCORE}`
				: `${WINNING_SCORE} reached`,
	];
	if (playing(player.id)) parts.push("playing");
	return parts.join(" · ");
}

function chipLabel(subturn: ScoredSubturn) {
	const { label } = CARDS[subturn.card];
	if (subturn.card === "stop") return label;
	if (subturn.action === "bust") return `${label} · null`;
	if (subturn.card === "cloverleaf") return `${label} · win`;
	if (subturn.card === "plus-minus") return `${label} · tutto`;
	return `${label} · ${subturn.tutto ? "tutto " : ""}${subturn.gain}`;
}

// Lost to a bust or replaced by a later plus/minus card.
function isLost(turn: Turn, index: number) {
	return turn.result === "bust"
		? turn.subturns[index]?.action !== "bust"
		: turn.subturns.slice(index + 1).some(resetsTurn);
}

function result(turn: Turn) {
	if (turn.result === "open") return `open +${turn.carried}`;
	if (turn.result === "bust") return "Null";
	const last = turn.subturns.at(-1);
	if (last?.card === "cloverleaf") return "Win";
	const delta = turn.deltas[turn.playerId] ?? 0;
	return delta > 0 ? `+${delta}` : String(delta);
}

// Points other players lost to this turn's plus/minus cards.
function losses(turn: Turn) {
	return Object.entries(turn.deltas).filter(
		([id, delta]) => id !== turn.playerId && delta < 0,
	);
}
</script>

<template>
	<div class="flex flex-col gap-2">
		<ol class="flex flex-col gap-1.5" aria-label="Ranking">
			<li
				v-for="{ player, rank } in ranking"
				:key="player.id"
				class="panel grid grid-cols-[22px_minmax(0,1fr)_auto] items-center gap-x-2.5 gap-y-1 px-3.5 py-2.5"
				:class="{ 'ring-2 ring-violet-700': playing(player.id) }"
			>
				<span class="font-bold text-stone-500 tabular-nums">{{ rank }}</span>
				<span class="flex min-w-0 items-center gap-2 font-semibold">
					<span class="size-2.5 shrink-0 rounded-full" :style="{ background: playerColor(players, player.id) }"></span>
					<span class="truncate">{{ player.name }}</span>
				</span>
				<strong class="text-[26px] leading-tight font-extrabold tabular-nums">{{ score(player.id) }}</strong>
				<span class="relative col-span-2 col-start-2 h-1.5 overflow-hidden rounded-full bg-stone-200" aria-hidden="true">
					<span
						class="absolute inset-y-0 left-0 rounded-full"
						:style="{
							width: `${Math.min(100, (score(player.id) / WINNING_SCORE) * 100)}%`,
							background: playerColor(players, player.id),
						}"
					></span>
				</span>
				<span class="col-span-2 col-start-2 text-xs text-stone-600">{{ note(player) }}</span>
			</li>
		</ol>

		<p v-if="!rounds.length" class="p-4 text-center text-stone-600">
			No turns played yet
		</p>
		<section
			v-for="round in rounds"
			:key="round.number"
			class="panel flex flex-col gap-1.5 px-3 py-2.5"
		>
			<h2 class="text-xs font-semibold tracking-wider text-stone-600 uppercase">
				Round {{ round.number }}<template v-if="round.turns.some((t) => t.result === 'open') || (round.number === rounds.length && !view.winners.length && round.turns.length < players.length)"> · in progress</template>
			</h2>
			<div
				v-for="(turn, index) in round.turns"
				:key="index"
				class="flex flex-col gap-1"
				:class="{ 'border-t border-stone-200 pt-1.5': index > 0 }"
			>
				<div class="flex items-center justify-between gap-2">
					<span class="flex min-w-0 items-center gap-1.5 text-[15px] font-semibold">
						<span class="size-2 shrink-0 rounded-full" :style="{ background: playerColor(players, turn.playerId) }"></span>
						<span class="truncate">{{ nameOf(turn.playerId) }}</span>
					</span>
					<span
						class="font-bold tabular-nums"
						:class="{
							'text-red-700': turn.result === 'bust',
							'text-stone-600': turn.result === 'open',
						}"
					>
						{{ result(turn) }}
					</span>
				</div>
				<div class="flex flex-wrap gap-1">
					<span
						v-for="(subturn, n) in turn.subturns"
						:key="n"
						class="rounded-full px-2 py-px text-xs tabular-nums"
						:class="[CARD_STYLES[subturn.card], { 'line-through opacity-60': isLost(turn, n) }]"
					>
						{{ chipLabel(subturn) }}
					</span>
					<span
						v-for="[id, delta] in losses(turn)"
						:key="id"
						class="rounded-full bg-red-100 px-2 py-px text-xs text-red-800 tabular-nums"
					>
						{{ nameOf(id) }} {{ String(delta).replace("-", "−") }}
					</span>
				</div>
			</div>
		</section>
	</div>
</template>
