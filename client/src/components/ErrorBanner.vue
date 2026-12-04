<script setup>
// A page-level error, for things that aren't about one form field:
// a page that couldn't load, or a tick or delete that failed.
defineProps({
  message: { type: String, required: true },
});

const emit = defineEmits(['dismiss']);
</script>

<template>
  <div
    class="error-banner"
    role="alert"
  >
    <p>{{ message }}</p>
    <button
      type="button"
      @click="emit('dismiss')"
    >
      Dismiss
    </button>
  </div>
</template>

<style scoped>
.error-banner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  margin: var(--space-4) 0;
  padding: var(--space-3) var(--space-4);
  border: 1px solid var(--color-danger);
  border-radius: var(--radius);
  background: var(--color-danger-bg);
  color: var(--color-danger);
}
</style>
