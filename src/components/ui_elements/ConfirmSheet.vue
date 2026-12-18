<script lang="ts" setup>
import { ref, watch } from "vue";

// A bottom sheet in place of window.confirm, built on <dialog> so focus,
// Escape and the backdrop behave natively.
const props = defineProps<{
	open: boolean;
	title: string;
	message: string;
	confirmLabel: string;
}>();
const emit = defineEmits<{ confirm: []; cancel: [] }>();

const dialog = ref<HTMLDialogElement | null>(null);

watch(
	() => props.open,
	(open) => {
		if (open && !dialog.value?.open) dialog.value?.showModal();
		if (!open && dialog.value?.open) dialog.value.close();
	},
);

function onBackdrop(event: MouseEvent) {
	if (event.target === dialog.value) emit("cancel");
}
</script>

<template>
	<dialog
		ref="dialog"
		class="mx-auto mt-auto mb-0 w-full max-w-lg rounded-t-3xl bg-white p-0 text-stone-900 backdrop:bg-stone-900/40"
		:aria-label="title"
		@cancel.prevent="emit('cancel')"
		@click="onBackdrop"
	>
		<div class="flex flex-col gap-3 p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
			<h2 class="text-xl font-bold">{{ title }}</h2>
			<p class="text-stone-600">{{ message }}</p>
			<div class="flex gap-2 pt-1">
				<button class="btn flex-1 bg-stone-100" @click="emit('cancel')">Cancel</button>
				<button class="btn flex-1 bg-red-700 text-white" @click="emit('confirm')">
					{{ confirmLabel }}
				</button>
			</div>
		</div>
	</dialog>
</template>
