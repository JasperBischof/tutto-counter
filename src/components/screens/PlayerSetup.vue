<script lang="ts" setup>
import { nextTick, ref, watch } from "vue";
import { seatColor } from "../../playerColors";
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

function shuffle() {
	const next = [...players.value];
	for (let i = next.length - 1; i > 0; i--) {
		const j = Math.floor(Math.random() * (i + 1));
		[next[i], next[j]] = [next[j]!, next[i]!];
	}
	players.value = next;
}

// The drag handle doubles as the keyboard control: arrow keys move the row,
// and focus follows it.
const handles = ref<HTMLElement[]>([]);

async function moveByKey(event: KeyboardEvent, index: number) {
	const offset = event.key === "ArrowUp" ? -1 : event.key === "ArrowDown" ? 1 : 0;
	const target = index + offset;
	if (!offset || target < 0 || target >= players.value.length) return;
	event.preventDefault();
	const id = players.value[index]!.id;
	move(index, offset);
	await nextTick();
	handles.value.find((el) => el.dataset.id === id)?.focus();
}

const initial = (player: Player, index: number) =>
	(player.name.trim() || `Player ${index + 1}`)[0]!.toUpperCase();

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
		<div class="flex items-center justify-between px-1.5">
			<h2 class="text-sm font-semibold text-stone-600">Seating order</h2>
			<button
				class="min-h-11 px-2 text-sm font-semibold text-violet-700"
				@click="shuffle"
			>
				⤮ Shuffle
			</button>
		</div>
		<ul class="flex flex-1 flex-col gap-1.5">
			<li
				v-for="(player, index) in players"
				:key="player.id"
				class="panel flex items-center gap-2 py-1.5 pr-1.5 pl-1"
				:class="{
					'relative z-10 shadow-xl ring-2 ring-violet-700': drag?.from === index,
					'transition-transform': drag && drag.from !== index,
				}"
				:style="drag ? { transform: `translateY(${rowOffset(index)}px)` } : {}"
			>
				<button
					ref="handles"
					class="flex h-11 w-8 shrink-0 cursor-grab items-center justify-center rounded-lg text-xl text-stone-500 select-none active:cursor-grabbing"
					style="touch-action: none; -webkit-touch-callout: none"
					:aria-label="`Move ${player.name.trim() || `player ${index + 1}`}, seat ${index + 1} of ${players.length}. Use the arrow keys.`"
					title="Drag to reorder"
					:data-id="player.id"
					data-drag-handle
					@pointerdown="startDrag($event, index)"
					@pointermove="moveDrag"
					@pointerup="endDrag"
					@pointercancel="endDrag"
					@lostpointercapture="endDrag"
					@keydown="moveByKey($event, index)"
				>
					⠿
				</button>
				<span
					class="grid size-8.5 shrink-0 place-items-center rounded-full text-[15px] font-extrabold text-white"
					:style="{ background: seatColor(index) }"
					aria-hidden="true"
				>
					{{ initial(player, index) }}
				</span>
				<input
					class="h-11 min-w-0 flex-1 rounded-xl px-2 text-lg font-medium"
					type="text"
					:aria-label="`Name of player ${index + 1}`"
					:value="player.name"
					:placeholder="`Player ${index + 1}`"
					@input="rename(player.id, $event)"
				/>
				<span v-if="index === 0" class="shrink-0 text-xs font-semibold text-stone-600">starts</span>
				<button
					class="size-11 shrink-0 rounded-xl text-lg text-stone-600 active:bg-stone-100 disabled:opacity-30"
					:aria-label="`Remove ${player.name.trim() || `player ${index + 1}`}`"
					:disabled="players.length <= MIN_PLAYERS"
					@click="remove(player.id)"
				>
					×
				</button>
			</li>
			<li v-if="players.length < MAX_PLAYERS">
				<button class="btn btn-secondary w-full" @click="add">+ Add player</button>
			</li>
		</ul>
		<button class="btn btn-primary text-lg" @click="emit('start')">
			Start game
		</button>
	</section>
</template>
