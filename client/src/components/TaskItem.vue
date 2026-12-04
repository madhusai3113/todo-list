<script setup>
import { computed } from 'vue';
import { isOverdue } from '../utils/dates.js';

const props = defineProps({
  task: { type: Object, required: true },
});

const emit = defineEmits(['toggle', 'delete']);

const overdue = computed(() => isOverdue(props.task));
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
      @change="emit('toggle', $event.target.checked)"
    >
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
      :aria-label="`Delete task ${task.name}`"
      @click="emit('delete', task)"
    >
      Delete
    </button>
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
