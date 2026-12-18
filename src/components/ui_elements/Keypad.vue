<script lang="ts" setup>
// Dice points are always multiples of 50, so "50" and "00" save a tap:
// 450 is 4 + 50, 1200 is 12 + 00.
const emit = defineEmits<{ digits: [string]; backspace: [] }>();
const KEYS = ["7", "8", "9", "⌫", "4", "5", "6", "50", "1", "2", "3", "00"];
</script>

<template>
	<div class="grid min-h-44 flex-1 grid-cols-4 grid-rows-4 gap-1.5">
		<template v-for="key in KEYS" :key="key">
			<button
				v-if="key === '⌫'"
				class="rounded-xl bg-white text-xl font-medium shadow-sm active:bg-stone-200"
				aria-label="Delete digit"
				@click="emit('backspace')"
			>
				⌫
			</button>
			<button
				v-else
				class="rounded-xl text-xl shadow-sm"
				:class="
					key.length > 1
						? 'bg-violet-100 font-bold text-violet-900 active:bg-violet-200'
						: 'bg-white font-medium active:bg-stone-200'
				"
				@click="emit('digits', key)"
			>
				{{ key }}
			</button>
		</template>
		<button
			class="col-span-4 rounded-xl bg-white text-xl font-medium shadow-sm active:bg-stone-200"
			@click="emit('digits', '0')"
		>
			0
		</button>
	</div>
</template>
