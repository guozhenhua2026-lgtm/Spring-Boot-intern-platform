<template>
  <component :is="as" class="spotlight-card" :style="{ '--spotlight-color': spotlightColor }" @pointermove="follow" @focusin="focus">
    <span class="spotlight-fill" aria-hidden="true"></span>
    <slot />
  </component>
</template>

<script setup>
// Vue adaptation of React Bits' SpotlightCard, with local pointer and keyboard tracking.
// https://github.com/DavidHDev/react-bits/tree/8252a568/src/content/Components/SpotlightCard
defineProps({
  as: { type: String, default: 'div' },
  spotlightColor: { type: String, default: 'rgba(200, 219, 158, .42)' }
})

function placeLight(root, x, y) {
  root.style.setProperty('--light-x', x + 'px')
  root.style.setProperty('--light-y', y + 'px')
}

function follow(event) {
  if (event.pointerType === 'touch' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const rect = event.currentTarget.getBoundingClientRect()
  placeLight(event.currentTarget, event.clientX - rect.left, event.clientY - rect.top)
}

function focus(event) {
  const rect = event.currentTarget.getBoundingClientRect()
  const target = event.target.getBoundingClientRect()
  placeLight(event.currentTarget, target.left - rect.left + target.width / 2, target.top - rect.top + target.height / 2)
}
</script>

<style scoped>
.spotlight-card { position: relative; isolation: isolate; }
.spotlight-fill {
  position: absolute;
  inset: 0;
  border-radius: inherit;
  z-index: -1;
  pointer-events: none;
  opacity: 0;
  background: radial-gradient(circle 210px at var(--light-x, 50%) var(--light-y, 50%), var(--spotlight-color), transparent 100%);
  transition: opacity .2s ease;
}
@media (hover: hover) {
  .spotlight-card:hover > .spotlight-fill { opacity: 1; }
}
.spotlight-card:focus-within > .spotlight-fill { opacity: 1; }
@media (prefers-reduced-motion: reduce) {
  .spotlight-fill { background-position: center; background: var(--spotlight-color); transition: none; }
  .spotlight-card:is(:hover, :focus-within) > .spotlight-fill { opacity: .28; }
}
</style>
