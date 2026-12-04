<template>
  <header class="page-header">
    <div class="header-copy">
      <p v-if="kicker" class="header-kicker">
        <span class="kicker-dot" aria-hidden="true"></span>{{ kicker }}
      </p>
      <h1 class="page-title">{{ title }}</h1>
      <p v-if="desc || $slots.desc" class="page-desc">
        <slot name="desc">{{ desc }}</slot>
      </p>
      <slot name="meta" />
    </div>
    <div v-if="$slots.actions" class="header-actions">
      <slot name="actions" />
    </div>
  </header>
</template>

<script setup>
defineProps({
  title: { type: String, required: true },
  desc: { type: String, default: '' },
  kicker: { type: String, default: '' }
})
</script>

<style scoped>
.page-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 18px;
  margin-bottom: 18px;
}

.header-copy {
  min-width: 0;
}

.header-copy .page-title {
  margin-bottom: 6px;
}

.header-copy .page-desc {
  max-width: 62ch;
  margin-bottom: 0;
}

.header-kicker {
  display: flex;
  align-items: center;
  gap: 7px;
  margin: 0 0 9px;
  color: var(--mint);
  font-size: 11px;
  letter-spacing: 0.11em;
  text-transform: uppercase;
}

.kicker-dot {
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: currentColor;
  box-shadow: 0 0 0 3px rgba(113, 143, 123, 0.16);
}

.header-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex: none;
  padding-top: 4px;
}

@media (max-width: 700px) {
  .page-header {
    flex-direction: column;
    gap: 12px;
  }
  .header-actions {
    padding-top: 0;
  }
}
</style>
