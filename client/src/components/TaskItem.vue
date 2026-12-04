<script setup>
import { computed, nextTick, ref } from 'vue';
import { formatDueDate, isOverdue } from '../utils/dates.js';
import TaskForm from './TaskForm.vue';

// One task. Read-only by default; Edit swaps the details for a TaskForm.
// saveChanges(values) comes from the page and returns the updated task.
const props = defineProps({
  task: { type: Object, required: true },
  saveChanges: { type: Function, required: true },
});

const emit = defineEmits(['toggle', 'delete', 'updated']);

const editing = ref(false);
const overdue = computed(() => isOverdue(props.task));

const editForm = ref(null);
const editButton = ref(null);

// Focus follows the user: into the form on Edit, and back to the Edit
// button when the form closes, so keyboard users never lose their place.
async function startEditing() {
  editing.value = true;
  await nextTick();
  editForm.value.focus();
}

async function stopEditing() {
  editing.value = false;
  await nextTick();
  editButton.value.focus();
}

function onSaved(updated) {
  emit('updated', updated);
  stopEditing();
}

// Ticking the box while editing drops the unsaved edit, because a
// completed task can't be edited.
// The browser has already flipped the box. Put it back to the saved value,
// so it only changes once the server confirms, and stays right if it fails.
function onToggle(event) {
  const checked = event.target.checked;
  event.target.checked = props.task.completed;
  editing.value = false;
  emit('toggle', checked);
}
</script>

<template>
  <li
    class="task-item card"
    :class="{ completed: task.completed }"
  >
    <input
      type="checkbox"
      :checked="task.completed"
      :aria-label="`Mark ${task.name} as complete`"
      @change="onToggle"
    >

    <TaskForm
      v-if="editing"
      ref="editForm"
      class="body"
      :initial="task"
      :save="saveChanges"
      @saved="onSaved"
      @cancel="stopEditing"
    />

    <div
      v-else
      class="body"
    >
      <div class="top-row">
        <p class="task-name">
          {{ task.name }}
        </p>
        <div class="actions">
          <button
            ref="editButton"
            type="button"
            class="quiet"
            :disabled="task.completed"
            :aria-label="`Edit task ${task.name}`"
            @click="startEditing"
          >
            Edit
          </button>
          <button
            type="button"
            class="quiet danger"
            :aria-label="`Delete task ${task.name}`"
            @click="emit('delete', task)"
          >
            Delete
          </button>
        </div>
      </div>
      <!-- Strikethrough isn't read out, so screen readers get this instead. -->
      <span
        v-if="task.completed"
        class="sr-only"
      >(completed)</span>
      <p class="description">
        {{ task.description }}
      </p>
      <p class="meta">
        <span class="due">
          Due <time :datetime="task.dueDate">{{ formatDueDate(task.dueDate) }}</time>
          <template v-if="overdue">
            · <span class="overdue">Overdue</span>
          </template>
        </span>
        <span
          class="badge"
          :class="`priority-${task.priority.toLowerCase()}`"
        >{{ task.priority }} priority</span>
      </p>
    </div>
  </li>
</template>

<style scoped>
.task-item {
  display: flex;
  align-items: flex-start;
  gap: var(--space-3);
  margin-bottom: var(--space-2);
}

/* Lines the checkbox up with the first line of the name. */
.task-item > input[type='checkbox'] {
  margin-top: 0.15rem;
  flex-shrink: 0;
}

.body {
  flex: 1;
  min-width: 0;
}

.top-row {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--space-2);
}

.task-name {
  font-weight: 600;
  overflow-wrap: anywhere;
}

/* Pulled up so the small buttons sit level with the name. */
.actions {
  display: flex;
  flex-shrink: 0;
  margin-top: -0.2rem;
}

.description {
  color: var(--color-muted);
  margin: var(--space-1) 0 var(--space-2);
  overflow-wrap: anywhere;
}

.meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2) var(--space-3);
  font-size: 0.85rem;
}

.due {
  color: var(--color-muted);
}

.overdue {
  color: var(--color-danger);
  font-weight: 700;
}

.badge {
  padding: 0.1rem 0.5rem;
  border-radius: 999px;
  font-weight: 600;
}

/* Each badge says its priority in words, so colour is never the only signal. */
.priority-high {
  background: #fde2e1;
  color: #8a1c1c;
}

.priority-medium {
  background: #fff1c2;
  color: #6b4500;
}

.priority-low {
  background: #dcfce7;
  color: #14532d;
}

/* A completed task steps back so the remaining ones stand out. */
.completed .task-name {
  text-decoration: line-through;
  color: var(--color-muted);
}

.completed .badge {
  background: #eaeef2;
  color: var(--color-muted);
}
</style>
