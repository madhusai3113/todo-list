<script setup>
import { computed, ref } from 'vue';
import { createList } from '../api/api.js';

const emit = defineEmits(['created']);

const name = ref('');
const error = ref('');
const saving = ref(false);

// The server is the source of truth, this only stops an obviously empty submit.
const canSubmit = computed(() => name.value.trim() !== '' && !saving.value);

async function submit() {
  if (!canSubmit.value) {
    return;
  }

  saving.value = true;
  error.value = '';
  try {
    const list = await createList(name.value.trim());
    emit('created', list);
    name.value = '';
  } catch (err) {
    // A 409 or 400 carries a message for the name field; anything else has a general message.
    error.value = err.fields?.name ?? err.message;
  } finally {
    saving.value = false;
  }
}
</script>

<template>
  <form
    class="new-list-form card"
    @submit.prevent="submit"
  >
    <label for="new-list-name">New list</label>
    <div class="row">
      <input
        id="new-list-name"
        v-model="name"
        type="text"
        maxlength="100"
        autocomplete="off"
        placeholder="e.g. Groceries"
        :aria-invalid="error ? 'true' : undefined"
        :aria-describedby="error ? 'new-list-error' : undefined"
        @input="error = ''"
      >
      <button
        type="submit"
        :disabled="!canSubmit"
      >
        Create
      </button>
    </div>
    <p
      v-if="error"
      id="new-list-error"
      class="field-error"
      role="alert"
    >
      {{ error }}
    </p>
  </form>
</template>

<style scoped>
.new-list-form {
  margin-bottom: var(--space-6);
}

.row {
  display: flex;
  gap: var(--space-2);
}
</style>
