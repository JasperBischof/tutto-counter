<script lang="ts" setup>
const emit = defineEmits<{ digit: [string]; backspace: [] }>();
const KEYS = ["7", "8", "9", "4", "5", "6", "1", "2", "3", "0"];
</script>

<template>
  <div class="grid min-h-38 flex-1 grid-cols-3 gap-1.5">
    <button
      v-for="key in KEYS"
      :key="key"
      class="rounded-xl bg-white text-xl font-medium shadow-sm active:bg-stone-200"
      :class="{ 'col-span-2': key === '0' }"
      @click="emit('digit', key)"
    >
      {{ key }}
    </button>
    <button
      class="rounded-xl bg-white text-xl font-medium shadow-sm active:bg-stone-200"
      aria-label="Delete digit"
      @click="emit('backspace')"
    >
      ⌫
    </button>
  </div>
</template>
