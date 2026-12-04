<script setup>
import { computed, ref } from 'vue';
import { isOverdue } from '../utils/dates.js';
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

function onSaved(updated) {
  editing.value = false;
  emit('updated', updated);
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
    class="task-item"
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
      :initial="task"
      :save="saveChanges"
      @saved="onSaved"
      @cancel="editing = false"
    />

    <template v-else>
      <div class="details">
        <p class="task-name">
          {{ task.name }}
        </p>
        <p class="description">
          {{ task.description }}
        </p>
        <p class="meta">
          <span>Due {{ task.dueDate }}</span>
          <span
            v-if="overdue"
            class="overdue"
          >Overdue</span>
          <span class="priority">{{ task.priority }} priority</span>
        </p>
      </div>
      <button
        type="button"
        :disabled="task.completed"
        :aria-label="`Edit task ${task.name}`"
        @click="editing = true"
      >
        Edit
      </button>
      <button
        type="button"
        :aria-label="`Delete task ${task.name}`"
        @click="emit('delete', task)"
      >
        Delete
      </button>
    </template>
  </li>
</template>

<style scoped>
.completed .task-name {
  text-decoration: line-through;
}

.overdue {
  color: #b00020;
  font-weight: bold;
}
</style>
