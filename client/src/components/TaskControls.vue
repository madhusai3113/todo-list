<script setup>
import { PRIORITY_FILTERS, TASK_FILTERS, TASK_SORTS } from '../utils/tasks.js';

// The page owns these values; v-model:filter, v-model:priority and
// v-model:sort keep them in sync.
const filter = defineModel('filter', { type: String, required: true });
const priority = defineModel('priority', { type: String, required: true });
const sort = defineModel('sort', { type: String, required: true });
</script>

<template>
  <div class="task-controls">
    <div
      class="filters"
      role="group"
      aria-label="Show tasks"
    >
      <button
        v-for="option in TASK_FILTERS"
        :key="option.value"
        type="button"
        :aria-pressed="filter === option.value"
        @click="filter = option.value"
      >
        {{ option.label }}
      </button>
    </div>

    <div class="selects">
      <label for="task-priority">Priority</label>
      <select
        id="task-priority"
        v-model="priority"
      >
        <option
          v-for="option in PRIORITY_FILTERS"
          :key="option.value"
          :value="option.value"
        >
          {{ option.label }}
        </option>
      </select>

      <label for="task-sort">Sort by</label>
      <select
        id="task-sort"
        v-model="sort"
      >
        <option
          v-for="option in TASK_SORTS"
          :key="option.value"
          :value="option.value"
        >
          {{ option.label }}
        </option>
      </select>
    </div>
  </div>
</template>

<style scoped>
.task-controls {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  margin-bottom: var(--space-3);
}

.filters {
  display: flex;
  gap: var(--space-1);
}

.filters button {
  padding: var(--space-1) var(--space-3);
}

/* The selected filter is filled, like the main action. */
.filters button[aria-pressed='true'] {
  background: var(--color-primary);
  border-color: var(--color-primary);
  color: #ffffff;
}

.selects {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2);
}

.selects label {
  margin: 0;
  white-space: nowrap;
}

.selects select {
  width: auto;
}
</style>
