<script lang="ts" setup>
defineProps<{
  title: string;
}>();
</script>

<template>
  <section class="flex justify-center items-center px-4 py-6">
    <h1 class="text-4xl font-bold tracking-tight">{{ title }}</h1>
  </section>
</template>
