<script setup>
defineProps({
  list: { type: Object, required: true },
});

const emit = defineEmits(['delete']);
</script>

<template>
  <li
    class="list-row"
    :class="{ completed: list.isCompleted }"
  >
    <RouterLink
      class="list-name"
      :to="{ name: 'task-list', params: { listId: list.id } }"
    >
      {{ list.name }}
    </RouterLink>
    <span class="remaining">{{ list.incompleteCount }} remaining</span>
    <button
      type="button"
      :aria-label="`Delete list ${list.name}`"
      @click="emit('delete', list)"
    >
      Delete
    </button>
  </li>
</template>

<style scoped>
/* A list is completed when it has tasks and every one is done. */
.completed .list-name {
  text-decoration: line-through;
}
</style>
