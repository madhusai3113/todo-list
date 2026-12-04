<script setup>
import { ref, useId, watch } from 'vue';

const props = defineProps({
  open: { type: Boolean, required: true },
  title: { type: String, required: true },
  message: { type: String, required: true },
  confirmLabel: { type: String, default: 'Confirm' },
});

const emit = defineEmits(['confirm', 'cancel']);

const dialog = ref(null);
const titleId = useId();

// The parent owns the open state; this keeps the <dialog> in step with it.
watch(
  () => props.open,
  (open) => {
    if (open) {
      dialog.value.showModal();
    } else if (dialog.value.open) {
      dialog.value.close();
    }
  },
);
</script>

<template>
  <!-- Escape fires "cancel". preventDefault leaves closing to the parent. -->
  <dialog
    ref="dialog"
    class="confirm-dialog"
    :aria-labelledby="titleId"
    @cancel.prevent="emit('cancel')"
  >
    <h2 :id="titleId">
      {{ title }}
    </h2>
    <p>{{ message }}</p>
    <div class="actions">
      <button
        type="button"
        @click="emit('cancel')"
      >
        Cancel
      </button>
      <button
        type="button"
        class="danger"
        @click="emit('confirm')"
      >
        {{ confirmLabel }}
      </button>
    </div>
  </dialog>
</template>

<style scoped>
.confirm-dialog {
  max-width: 420px;
  width: calc(100% - 2rem);
  padding: var(--space-6);
  border: none;
  border-radius: var(--radius);
  color: var(--color-text);
}

.confirm-dialog::backdrop {
  background: rgb(0 0 0 / 40%);
}

.confirm-dialog h2 {
  margin-top: 0;
}

.actions {
  display: flex;
  justify-content: flex-end;
  gap: var(--space-2);
  margin-top: var(--space-6);
}
</style>
