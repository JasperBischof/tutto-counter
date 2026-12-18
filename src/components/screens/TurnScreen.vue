<script lang="ts" setup>
import { computed, ref } from "vue";
import {
	CARDS,
	WINNING_SCORE,
	carriedAfter,
	dicePointsError,
	marginToLead,
	projectBank,
} from "../../gameLogic";
import { CARD_STYLES } from "../../cardStyles";
import { playerColor } from "../../playerColors";
import type { Action, CardId, GameView, Player, Subturn } from "../../types";
import Keypad from "../ui_elements/Keypad.vue";
import PlayerStrip from "../ui_elements/PlayerStrip.vue";
import Scoreboard from "./Scoreboard.vue";

const props = defineProps<{
	players: Player[];
	view: GameView;
	canUndo: boolean;
}>();
const emit = defineEmits<{ submit: [Subturn]; undo: []; quit: [] }>();

// Card picker layout: the five bonus cards share the first row,
// stop and cloverleaf sit side by side in the last.
const CARD_ROWS: CardId[][] = [
	["bonus-200", "bonus-300", "bonus-400", "bonus-500", "bonus-600"],
	["x2", "fireworks", "plus-minus", "straight"],
	["stop", "cloverleaf"],
];

// Opened by tapping the player strip, closed with the back button.
const showScoreboard = ref(false);
const card = ref<CardId | null>(null);
const points = ref(0);
const tutto = ref(false);

const info = computed(() => (card.value ? CARDS[card.value] : null));
const error = computed(() =>
	card.value ? dicePointsError(card.value, points.value, tutto.value) : null,
);
// Don't complain before the player has entered anything.
const visibleError = computed(() =>
	points.value > 0 || tutto.value ? error.value : null,
);

const active = computed(() => props.view.activePlayer);
const score = computed(() => props.view.scores[active.value.id] ?? 0);
const minus = (n: number) => String(n).replace("-", "−");

function build(action: Action, withTutto = tutto.value): Subturn {
	return {
		card: card.value!,
		dicePoints: info.value?.takesDice && action !== "bust" ? points.value : 0,
		tutto: withTutto,
		action,
	};
}

// The subturn that a bank would add right now, if it is complete. Cards
// without dice points are previewed as if the tutto succeeds.
const pending = computed<Subturn | undefined>(() => {
	if (!card.value || !info.value) return undefined;
	if (card.value === "plus-minus" || card.value === "straight")
		return build("bank", true);
	if (!info.value.takesDice || error.value) return undefined;
	return build("bank");
});

const total = computed(() =>
	pending.value
		? carriedAfter(pending.value, props.view.carried)
		: props.view.carried,
);
const projected = computed(() => projectBank(props.view, pending.value));
const after = computed(() => projected.value[active.value.id] ?? 0);
const showTurn = computed(() => !!card.value || props.view.carried > 0);

// Other players who would lose points to a plus/minus if this turn is banked.
const losses = computed(() => {
	const result: Record<string, string> = {};
	for (const { id } of props.players) {
		const delta = (projected.value[id] ?? 0) - (props.view.scores[id] ?? 0);
		if (id !== active.value.id && delta < 0) result[id] = minus(delta);
	}
	return result;
});
const victims = computed(() =>
	props.players.filter(({ id }) => losses.value[id]),
);

const projection = computed(() => {
	if (showTurn.value && total.value > 0) {
		const toGo = WINNING_SCORE - after.value;
		return [
			`after bank ${after.value}`,
			toGo > 0 ? `${toGo} to ${WINNING_SCORE}` : `${WINNING_SCORE} reached!`,
		];
	}
	const toGo = WINNING_SCORE - score.value;
	const margin = marginToLead(props.view.scores, active.value.id);
	return [
		toGo > 0 ? `${toGo} to ${WINNING_SCORE}` : `${WINNING_SCORE} reached`,
		margin > 0
			? "in the lead"
			: margin < 0
				? `${-margin} behind 1st`
				: score.value > 0
					? "tied for the lead"
					: "no points yet",
	];
});

const percent = (n: number) => `${Math.min(100, (n / WINNING_SCORE) * 100)}%`;

// "Final round · left: Jasper, Mia · high score 6150"
const finalRoundText = computed(() => {
	const seat = props.players.findIndex((p) => p.id === active.value.id);
	const left = props.players.slice(seat).map((p) => p.name);
	const highest = Math.max(...Object.values(props.view.scores));
	return `Final round · left: ${left.join(", ")} · high score ${highest}`;
});

const calculation = computed(() => {
	if (!card.value || !info.value || visibleError.value) return null;
	if (!tutto.value || !points.value || card.value === "fireworks") return null;
	const gain = carriedAfter(build("bank"), 0);
	return card.value === "x2"
		? `${points.value} × 2 = ${gain}`
		: `${points.value} + ${info.value.bonus} = ${gain}`;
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

function submit(action: Action, withTutto = tutto.value) {
	const subturn = build(action, withTutto);
	if (action !== "bust" && dicePointsError(subturn.card, subturn.dicePoints, subturn.tutto)) return;
	emit("submit", subturn);
}

const lostNote = computed(() =>
	props.view.carried > 0 ? `${props.view.carried} lost` : "",
);
</script>

<template>
	<section class="flex flex-1 flex-col gap-2">
		<div v-if="showScoreboard" class="flex shrink-0 items-center gap-2">
			<button
				class="flex h-11 items-center gap-1.5 rounded-full bg-white pr-4 pl-3 font-semibold shadow-sm active:bg-stone-200"
				@click="showScoreboard = false"
			>
				<span aria-hidden="true">←</span> Back to turn
			</button>
			<h2 class="ml-auto pr-2 text-lg font-bold">Scoreboard</h2>
		</div>
		<PlayerStrip
			v-else
			:players="players"
			:scores="view.scores"
			:activeId="active.id"
			:losses="losses"
			@open="showScoreboard = true"
		/>

		<p
			v-if="view.finalRound"
			class="shrink-0 rounded-2xl bg-orange-200 px-3 py-1.5 text-center text-sm font-semibold text-orange-950"
		>
			{{ finalRoundText }}
		</p>

		<Scoreboard
			v-if="showScoreboard"
			class="flex-1"
			:players="players"
			:view="view"
		/>

		<div v-else class="flex flex-1 flex-col gap-2">
			<header class="shrink-0 rounded-3xl bg-violet-700 px-4.5 pt-3 pb-3.5 text-white">
				<div class="flex items-center justify-between gap-2">
					<h1 class="min-w-0 truncate text-xl font-bold">{{ active.name }}</h1>
					<span v-if="view.subturnNumber > 1" class="shrink-0 text-sm text-violet-200">
						Card {{ view.subturnNumber }}
					</span>
				</div>
				<div class="mt-1 flex items-end justify-between gap-3">
					<p>
						<span class="block text-xs text-violet-200">Score</span>
						<strong class="text-[44px] leading-none font-extrabold tracking-tight tabular-nums">
							{{ score }}
						</strong>
					</p>
					<p v-if="showTurn" class="text-right">
						<span class="block text-xs text-violet-200">This turn</span>
						<strong class="text-3xl leading-none font-extrabold tabular-nums">+{{ total }}</strong>
					</p>
				</div>
				<div class="relative mt-2.5 h-1 overflow-hidden rounded bg-white/25" aria-hidden="true">
					<span class="absolute inset-y-0 left-0 rounded bg-white/50" :style="{ width: percent(after) }"></span>
					<span class="absolute inset-y-0 left-0 rounded bg-white" :style="{ width: percent(score) }"></span>
				</div>
				<p class="mt-2 flex justify-between gap-2 border-t border-white/25 pt-1.5 text-sm tabular-nums">
					<span>{{ projection[0] }}</span><span>{{ projection[1] }}</span>
				</p>
			</header>

			<template v-if="!card || !info">
				<h2 class="pt-1 text-center font-medium text-stone-600">
					Which card was drawn?
				</h2>
				<div
					class="flex flex-1 flex-col gap-2"
					role="group"
					aria-label="Drawn card"
				>
					<div
						v-for="(row, index) in CARD_ROWS"
						:key="index"
						class="flex flex-1 gap-2"
					>
						<button
							v-for="id in row"
							:key="id"
							class="flex min-h-16 min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-2xl px-1 font-bold transition active:scale-95"
							:class="[CARD_STYLES[id], row.length === 4 ? 'text-[15px]' : 'text-lg']"
							@click="selectCard(id)"
						>
							{{ CARDS[id].label }}
							<small
								v-if="row.length < 5"
								class="text-center text-[11px] leading-tight font-medium"
							>
								{{ CARDS[id].shortHint }}
							</small>
						</button>
					</div>
				</div>
			</template>

			<template v-else>
				<button
					class="flex shrink-0 items-center gap-2.5 rounded-2xl px-3 py-2 text-left"
					:class="CARD_STYLES[card]"
					@click="card = null"
				>
					<span class="min-w-0 flex-1">
						<strong class="block text-xl">{{ info.label }}</strong>
						<span class="block text-xs leading-snug">{{ info.hint }}</span>
					</span>
					<span class="text-sm font-semibold underline">Change</span>
				</button>

				<template v-if="info.takesDice">
					<div
						v-if="card !== 'fireworks'"
						class="grid shrink-0 grid-cols-2 gap-1 rounded-2xl bg-stone-200 p-1"
						role="group"
						aria-label="Tutto"
					>
						<button
							class="h-11 rounded-xl font-semibold"
							:class="!tutto ? 'bg-white shadow-sm' : 'text-stone-600'"
							:aria-pressed="!tutto"
							@click="tutto = false"
						>
							No tutto
						</button>
						<button
							class="h-11 rounded-xl font-semibold"
							:class="tutto ? 'bg-violet-700 text-white shadow-sm' : 'text-stone-600'"
							:aria-pressed="tutto"
							@click="tutto = true"
						>
							Tutto!
						</button>
					</div>

					<p class="flex shrink-0 items-baseline justify-between gap-3 px-1.5">
						<span v-if="visibleError" role="alert" class="text-sm leading-tight text-red-700">
							{{ visibleError }}
						</span>
						<span v-else class="text-sm text-stone-600 tabular-nums">
							{{ calculation ?? "Dice points" }}
						</span>
						<strong class="text-[38px] leading-none font-extrabold tabular-nums">{{ points }}</strong>
					</p>
					<Keypad
						@digits="appendDigits"
						@backspace="points = Math.floor(points / 10)"
					/>

					<div class="flex shrink-0 gap-2">
						<template v-if="card !== 'fireworks'">
							<button
								v-if="tutto"
								class="btn btn-secondary flex-1 leading-tight"
								:disabled="error !== null"
								@click="submit('continue')"
							>
								Draw next card
								<small class="block text-xs font-medium">with {{ total }}</small>
							</button>
							<button
								v-else
								class="btn btn-danger min-w-22"
								@click="submit('bust')"
							>
								Null
							</button>
						</template>
						<button
							class="btn btn-primary flex-1"
							:disabled="error !== null"
							@click="submit('bank')"
						>
							Bank {{ total }}
						</button>
					</div>
				</template>

				<template v-else>
					<section
						v-if="card === 'plus-minus'"
						class="panel flex shrink-0 flex-col gap-1.5 px-3.5 py-3"
						aria-label="When you bank"
					>
						<h3 class="text-xs font-semibold tracking-wider text-stone-600 uppercase">
							When you bank
						</h3>
						<p class="flex justify-between text-[15px]">
							<span class="flex items-center gap-2">
								<span class="size-2.5 rounded-full" :style="{ background: playerColor(players, active.id) }"></span>
								{{ active.name }}
							</span>
							<span class="font-semibold tabular-nums">{{ score }} → {{ after }}</span>
						</p>
						<p v-for="player in victims" :key="player.id" class="flex justify-between text-[15px]">
							<span class="flex items-center gap-2">
								<span class="size-2.5 rounded-full" :style="{ background: playerColor(players, player.id) }"></span>
								{{ player.name }}
							</span>
							<span class="font-semibold text-red-700 tabular-nums">
								{{ view.scores[player.id] }} → {{ projected[player.id] }}
							</span>
						</p>
						<p v-if="!victims.length" class="text-sm text-stone-600">
							Nobody else loses points.
						</p>
					</section>

					<div class="flex-1"></div>

					<h2 class="shrink-0 text-center font-medium text-stone-600">
						{{
							card === "stop"
								? "Your turn is over."
								: card === "straight"
									? "Did you complete the straight?"
									: "How did the roll go?"
						}}
					</h2>
					<div class="flex shrink-0 flex-col gap-2">
						<template v-if="card === 'stop'">
							<button class="btn btn-danger min-h-16 leading-tight" @click="submit('bust')">
								End turn
								<small v-if="lostNote" class="block text-xs font-medium">{{ lostNote }}</small>
							</button>
						</template>
						<template v-else-if="card === 'cloverleaf'">
							<button class="btn btn-primary min-h-16" @click="submit('bank', true)">
								Two tuttos – win the game!
							</button>
							<button class="btn btn-danger min-h-16 leading-tight" @click="submit('bust', false)">
								Null
								<small v-if="lostNote" class="block text-xs font-medium">{{ lostNote }}</small>
							</button>
						</template>
						<template v-else>
							<button class="btn btn-primary min-h-16 leading-tight" @click="submit('bank', true)">
								{{ card === "straight" ? "Straight" : "Tutto" }} – Bank {{ total }}
								<small v-if="card === 'plus-minus'" class="block text-xs font-medium text-violet-200">
									{{
										victims.length
											? victims.map((p) => `${p.name} −1000`).join(" · ")
											: "nobody loses points"
									}}
								</small>
							</button>
							<button class="btn btn-secondary min-h-16 leading-tight" @click="submit('continue', true)">
								{{ card === "straight" ? "Straight" : "Tutto" }} – Draw next card
								<small class="block text-xs font-medium">with {{ total }}</small>
							</button>
							<button class="btn btn-danger min-h-16 leading-tight" @click="submit('bust', false)">
								Null
								<small v-if="lostNote" class="block text-xs font-medium">{{ lostNote }}</small>
							</button>
						</template>
					</div>
				</template>
			</template>
		</div>

		<footer class="flex shrink-0 justify-between text-sm font-medium">
			<button
				class="px-2 py-1.5 text-stone-600 disabled:opacity-35"
				:disabled="!canUndo"
				@click="emit('undo')"
			>
				↶ Undo last entry
			</button>
			<button class="px-2 py-1.5 text-red-700" @click="emit('quit')">
				Quit game
			</button>
		</footer>
	</section>
</template>
