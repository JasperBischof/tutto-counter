<script lang="ts" setup>
import { computed } from "vue";
import { leaderIds } from "../../gameLogic";
import { seatColor } from "../../playerColors";
import type { Player } from "../../types";

const props = defineProps<{
	players: Player[];
	scores: Record<string, number>;
	activeId: string;
	// Players who would lose points if the active player banked now.
	losses?: Record<string, string>;
}>();
const emit = defineEmits<{ open: [] }>();

const leaders = computed(() => leaderIds(props.scores));
</script>

<template>
	<button
		class="-mx-1 flex shrink-0 gap-1.5 overflow-x-auto px-1 py-0.5 text-left [scrollbar-width:none]"
		aria-label="Show scoreboard"
		@click="emit('open')"
	>
		<span
			v-for="(player, seat) in players"
			:key="player.id"
			class="flex flex-auto items-center gap-1 rounded-full py-1.5 pr-2 pl-2 text-[13px] shadow-sm"
			:class="[
				// Up to four chips share the width; more scroll sideways.
				players.length > 4 ? 'min-w-max' : 'min-w-0',
				losses?.[player.id] ? 'bg-red-100' : 'bg-white',
				{ 'ring-2 ring-violet-700': player.id === activeId },
			]"
		>
			<span
				class="size-2.5 shrink-0 rounded-full"
				:style="{ background: seatColor(seat) }"
				aria-hidden="true"
			></span>
			<span class="min-w-0 truncate" :class="{ 'max-w-24': players.length > 4 }">{{ player.name }}</span>
			<span v-if="losses?.[player.id]" class="text-xs font-bold text-red-700">
				{{ losses[player.id] }}
			</span>
			<span
				v-else-if="leaders.includes(player.id)"
				class="text-[10px] font-bold text-violet-700"
				aria-label="leading"
			>
				▲
			</span>
			<b class="ml-auto pl-1 tabular-nums">{{ scores[player.id] }}</b>
		</span>
	</button>
</template>
