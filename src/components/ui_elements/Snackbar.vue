<script lang="ts" setup>
defineProps<{ message: string }>();
const emit = defineEmits<{ undo: [] }>();
</script>

<template>
	<div
		class="flex shrink-0 items-center gap-2.5 rounded-2xl bg-stone-900 py-2 pr-2 pl-3.5 text-sm text-stone-100 shadow-lg motion-safe:animate-[snack-in_0.2s_ease-out]"
		role="status"
	>
		<span class="min-w-0 flex-1">{{ message }}</span>
		<button class="min-h-11 rounded-lg px-3 font-bold text-violet-300" @click="emit('undo')">
			Undo
		</button>
	</div>
</template>
