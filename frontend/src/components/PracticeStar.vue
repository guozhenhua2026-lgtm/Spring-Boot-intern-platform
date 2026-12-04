<template>
  <span class="practice-star" :data-state="status" :title="status">
    <span class="glyph" aria-hidden="true">★</span>
    <span :class="{ 'visually-hidden': compact }">{{ status }}</span>
  </span>
</template>

<script setup>
defineProps({ status: { type: String, required: true }, compact: Boolean })
</script>

<style scoped>
.practice-star { display: inline-flex; align-items: center; gap: 5px; position: relative; white-space: nowrap; }
.glyph { font-size: 19px; line-height: 1; color: white; -webkit-text-stroke: 1px #657065; }
[data-state="已掌握"] .glyph { color: #2e9553; -webkit-text-stroke-color: #20673c; }
[data-state="待巩固"] .glyph { color: #ffce42; -webkit-text-stroke-color: #8b690e; }
.visually-hidden { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
</style>
