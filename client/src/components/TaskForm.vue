<script setup>
import { computed, reactive, ref, useId } from 'vue';

// The form for a task, used both to create and to edit one. The parent
// passes save(values), which returns a promise, so the parent decides what
// saving means (createTask or updateTask). The form handles the saving
// state and shows any error next to its field.
// Passing initial (the task) switches it to edit mode: the fields start
// with the task's values and the button says Save. Cancel always just
// tells the parent, which decides what closing means.
const props = defineProps({
  save: { type: Function, required: true },
  initial: { type: Object, default: null },
});

const emit = defineEmits(['saved', 'cancel']);

const PRIORITIES = ['High', 'Medium', 'Low'];

const editing = props.initial !== null;

function startingValues() {
  return {
    name: props.initial?.name ?? '',
    description: props.initial?.description ?? '',
    dueDate: props.initial?.dueDate ?? '',
    priority: props.initial?.priority ?? '',
  };
}

const values = reactive(startingValues());
const fieldErrors = ref({});
const generalError = ref('');
const saving = ref(false);
const id = useId();
const nameInput = ref(null);

function focus() {
  nameInput.value.focus();
}

// Lets the parent move focus into the form when it opens.
defineExpose({ focus });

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
    // A create form clears and is ready for the next task. An edit form is
    // closed by its parent.
    if (!editing) {
      Object.assign(values, startingValues());
      focus();
    }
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
    <div class="field wide">
      <label :for="`${id}-name`">Name</label>
      <input
        :id="`${id}-name`"
        ref="nameInput"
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

    <div class="field wide">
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

    <div class="actions">
      <button
        type="submit"
        :disabled="!canSubmit"
      >
        {{ editing ? 'Save' : 'Add task' }}
      </button>
      <button
        type="button"
        @click="emit('cancel')"
      >
        Cancel
      </button>
    </div>
  </form>
</template>

<style scoped>
/* Name and description use the full width; due date and priority sit side by side. */
.task-form {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: var(--space-3);
}

.wide,
.task-form > .field-error,
.actions {
  grid-column: 1 / -1;
}

.actions {
  display: flex;
  gap: var(--space-2);
}

@media (max-width: 520px) {
  .task-form {
    grid-template-columns: 1fr;
  }
}
</style>
