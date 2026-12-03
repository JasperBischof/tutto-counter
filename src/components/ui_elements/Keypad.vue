<script lang="ts" setup>
const emit = defineEmits<{ digits: [string]; backspace: [] }>();
const KEYS = ["7", "8", "9", "4", "5", "6", "1", "2", "3", "00", "0"];
</script>

<template>
  <div class="grid h-48 grid-cols-3 gap-1">
    <button
      v-for="key in KEYS"
      :key="key"
      class="rounded border active:bg-slate-200"
      @click="emit('digits', key)"
    >
      {{ key }}
    </button>
    <button
      class="rounded border active:bg-slate-200"
      aria-label="Delete digit"
      @click="emit('backspace')"
    >
      ⌫
    </button>
  </div>
</template>
