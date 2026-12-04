<template>
  <section class="section-card" :class="[`tone-${tone}`, { 'is-flush': flush }]">
    <header v-if="title || $slots.title || $slots.extra" class="section-head">
      <div class="section-heading">
        <slot name="title">
          <h2 class="section-title">{{ title }}</h2>
        </slot>
        <p v-if="hint" class="section-hint">{{ hint }}</p>
      </div>
      <div v-if="$slots.extra" class="section-extra">
        <slot name="extra" />
      </div>
    </header>
    <div class="section-body">
      <slot />
    </div>
  </section>
</template>

<script setup>
defineProps({
  title: { type: String, default: '' },
  hint: { type: String, default: '' },
  tone: { type: String, default: 'soft' }, // soft | glass | raised
  flush: { type: Boolean, default: false }
})
</script>

<style scoped>
.section-card {
  border-radius: var(--radius-lg);
  padding: 20px 22px;
  overflow: hidden;
}

.tone-soft {
  background: #ffffff;
  border: 1px solid var(--line);
}

.tone-glass {
  background: #ffffff;
  border: 1px solid var(--line);
}

.tone-raised {
  background: #ffffff;
  border: 1px solid var(--line);
  box-shadow: var(--shadow-1);
}

.is-flush {
  padding: 0;
}
.is-flush .section-head {
  padding: 20px 22px 0;
}

.section-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 14px;
}

.section-heading {
  min-width: 0;
}

.section-head .section-title {
  margin: 0;
}

.section-hint {
  margin: 6px 0 0;
  color: var(--text-hint);
  font-size: 12px;
  line-height: 1.7;
}

.section-extra {
  display: flex;
  align-items: center;
  gap: 8px;
}

.section-body {
  min-width: 0;
}

@media (max-width: 760px) {
  .section-card {
    padding: 18px 16px;
    border-radius: var(--radius-md);
  }
  .is-flush .section-head {
    padding: 18px 16px 0;
  }
}
</style>
