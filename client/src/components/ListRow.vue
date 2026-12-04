<script setup>
import { computed } from 'vue';

const props = defineProps({
  list: { type: Object, required: true },
});

const summary = computed(() => {
  const { taskCount, incompleteCount, isCompleted } = props.list;
  if (taskCount === 0) {
    return 'No tasks yet';
  }
  if (isCompleted) {
    return 'All done';
  }
  return `${incompleteCount} of ${taskCount} remaining`;
});

const emit = defineEmits(['delete']);
</script>

<template>
  <li
    class="list-row card"
    :class="{ completed: list.isCompleted }"
  >
    <RouterLink
      class="list-name"
      :to="{ name: 'task-list', params: { listId: list.id } }"
    >
      {{ list.name }}
    </RouterLink>
    <!-- Strikethrough isn't read out, so screen readers get this instead. -->
    <span
      v-if="list.isCompleted"
      class="sr-only"
    >(completed)</span>
    <span class="remaining">{{ summary }}</span>
    <button
      type="button"
      class="quiet danger"
      :aria-label="`Delete list ${list.name}`"
      @click="emit('delete', list)"
    >
      Delete
    </button>
  </li>
</template>

<style scoped>
.list-row {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  margin-bottom: var(--space-2);
}

.list-name {
  flex: 1;
  font-weight: 600;
  font-size: 1.05rem;
  text-decoration: none;
  overflow-wrap: anywhere;
}

.list-name:hover {
  text-decoration: underline;
}

.remaining {
  color: var(--color-muted);
  font-size: 0.9rem;
  white-space: nowrap;
}

/* A list is completed when it has tasks and every one is done. */
.completed .list-name {
  text-decoration: line-through;
  color: var(--color-muted);
}
</style>
