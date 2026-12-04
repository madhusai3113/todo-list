<script setup>
import { computed, ref, watch } from 'vue';
import { createTask, deleteTask, getList, getTasks, updateTask } from '../api/api.js';
import ConfirmDialog from '../components/ConfirmDialog.vue';
import TaskForm from '../components/TaskForm.vue';
import TaskItem from '../components/TaskItem.vue';

const props = defineProps({
  listId: { type: String, required: true },
});

const list = ref(null);
const tasks = ref([]);
const taskToDelete = ref(null);

const deleteMessage = computed(() =>
  taskToDelete.value ? `Delete "${taskToDelete.value.name}"? This can't be undone.` : '',
);

// Load again if the URL changes to another list while this page is open.
watch(
  () => props.listId,
  async (listId) => {
    [list.value, tasks.value] = await Promise.all([getList(listId), getTasks(listId)]);
  },
  { immediate: true },
);

function saveNewTask(values) {
  return createTask(props.listId, values);
}

function addTask(task) {
  tasks.value.push(task);
}

function saveTaskChanges(task, changes) {
  return updateTask(props.listId, task.id, changes);
}

function replaceTask(updated) {
  tasks.value = tasks.value.map((task) => (task.id === updated.id ? updated : task));
}

async function setCompleted(task, completed) {
  replaceTask(await updateTask(props.listId, task.id, { completed }));
}

async function confirmDelete() {
  const { id } = taskToDelete.value;
  await deleteTask(props.listId, id);
  tasks.value = tasks.value.filter((task) => task.id !== id);
  taskToDelete.value = null;
}
</script>

<template>
  <RouterLink to="/">
    ← All lists
  </RouterLink>

  <template v-if="list">
    <h1>{{ list.name }}</h1>

    <h2>New task</h2>
    <TaskForm
      :save="saveNewTask"
      @saved="addTask"
    />

    <h2>Tasks</h2>
    <ul class="tasks">
      <TaskItem
        v-for="task in tasks"
        :key="task.id"
        :task="task"
        :save-changes="(changes) => saveTaskChanges(task, changes)"
        @updated="replaceTask"
        @toggle="(completed) => setCompleted(task, completed)"
        @delete="taskToDelete = task"
      />
    </ul>
  </template>

  <ConfirmDialog
    :open="taskToDelete !== null"
    title="Delete task?"
    :message="deleteMessage"
    confirm-label="Delete"
    @confirm="confirmDelete"
    @cancel="taskToDelete = null"
  />
</template>
