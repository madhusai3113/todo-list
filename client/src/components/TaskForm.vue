<script setup>
import { computed, reactive, ref, useId } from 'vue';

// The form for a task. The parent passes save(values), which returns a
// promise, so the parent decides what saving means (such as createTask).
// The form handles the saving state and shows any error next to its field.
const props = defineProps({
  save: { type: Function, required: true },
});

const emit = defineEmits(['saved']);

const PRIORITIES = ['High', 'Medium', 'Low'];

function emptyValues() {
  return { name: '', description: '', dueDate: '', priority: '' };
}

const values = reactive(emptyValues());
const fieldErrors = ref({});
const generalError = ref('');
const saving = ref(false);
const id = useId();

// Submit stays disabled until every field has a value.
const canSubmit = computed(
  () => Object.values(values).every((value) => value.trim() !== '') && !saving.value,
);

function clearError(field) {
  fieldErrors.value = { ...fieldErrors.value, [field]: undefined };
  generalError.value = '';
}

async function submit() {
  if (!canSubmit.value) {
    return;
  }

  saving.value = true;
  fieldErrors.value = {};
  generalError.value = '';
  try {
    const saved = await props.save({
      name: values.name.trim(),
      description: values.description.trim(),
      dueDate: values.dueDate,
      priority: values.priority,
    });
    emit('saved', saved);
    Object.assign(values, emptyValues());
  } catch (err) {
    if (err.fields) {
      fieldErrors.value = err.fields;
    } else {
      generalError.value = err.message;
    }
  } finally {
    saving.value = false;
  }
}
</script>

<template>
  <form
    class="task-form"
    @submit.prevent="submit"
  >
    <div class="field">
      <label :for="`${id}-name`">Name</label>
      <input
        :id="`${id}-name`"
        v-model="values.name"
        type="text"
        maxlength="100"
        autocomplete="off"
        :aria-invalid="fieldErrors.name ? 'true' : undefined"
        :aria-describedby="fieldErrors.name ? `${id}-name-error` : undefined"
        @input="clearError('name')"
      >
      <p
        v-if="fieldErrors.name"
        :id="`${id}-name-error`"
        class="field-error"
        role="alert"
      >
        {{ fieldErrors.name }}
      </p>
    </div>

    <div class="field">
      <label :for="`${id}-description`">Description</label>
      <textarea
        :id="`${id}-description`"
        v-model="values.description"
        maxlength="500"
        rows="2"
        :aria-invalid="fieldErrors.description ? 'true' : undefined"
        :aria-describedby="fieldErrors.description ? `${id}-description-error` : undefined"
        @input="clearError('description')"
      />
      <p
        v-if="fieldErrors.description"
        :id="`${id}-description-error`"
        class="field-error"
        role="alert"
      >
        {{ fieldErrors.description }}
      </p>
    </div>

    <div class="field">
      <label :for="`${id}-due`">Due date</label>
      <input
        :id="`${id}-due`"
        v-model="values.dueDate"
        type="date"
        :aria-invalid="fieldErrors.dueDate ? 'true' : undefined"
        :aria-describedby="fieldErrors.dueDate ? `${id}-due-error` : undefined"
        @input="clearError('dueDate')"
      >
      <p
        v-if="fieldErrors.dueDate"
        :id="`${id}-due-error`"
        class="field-error"
        role="alert"
      >
        {{ fieldErrors.dueDate }}
      </p>
    </div>

    <div class="field">
      <label :for="`${id}-priority`">Priority</label>
      <select
        :id="`${id}-priority`"
        v-model="values.priority"
        :aria-invalid="fieldErrors.priority ? 'true' : undefined"
        :aria-describedby="fieldErrors.priority ? `${id}-priority-error` : undefined"
        @change="clearError('priority')"
      >
        <option
          value=""
          disabled
        >
          Choose…
        </option>
        <option
          v-for="priority in PRIORITIES"
          :key="priority"
          :value="priority"
        >
          {{ priority }}
        </option>
      </select>
      <p
        v-if="fieldErrors.priority"
        :id="`${id}-priority-error`"
        class="field-error"
        role="alert"
      >
        {{ fieldErrors.priority }}
      </p>
    </div>

    <p
      v-if="generalError"
      class="field-error"
      role="alert"
    >
      {{ generalError }}
    </p>

    <button
      type="submit"
      :disabled="!canSubmit"
    >
      Add task
    </button>
  </form>
</template>
