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
