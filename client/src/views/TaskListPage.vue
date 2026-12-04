<script setup>
import { computed, ref, watch } from 'vue';
import { createTask, deleteTask, getList, getTasks, updateTask } from '../api/api.js';
import ConfirmDialog from '../components/ConfirmDialog.vue';
import ErrorBanner from '../components/ErrorBanner.vue';
import TaskForm from '../components/TaskForm.vue';
import TaskItem from '../components/TaskItem.vue';
import NotFound from './NotFound.vue';

const props = defineProps({
  listId: { type: String, required: true },
});

const list = ref(null);
const tasks = ref([]);
// 'loading' | 'ready' | 'not-found' | 'failed'
const status = ref('loading');
const error = ref('');
const taskToDelete = ref(null);

const deleteMessage = computed(() =>
  taskToDelete.value ? `Delete "${taskToDelete.value.name}"? This can't be undone.` : '',
);

// Load again if the URL changes to another list while this page is open.
watch(
  () => props.listId,
  async (listId) => {
    status.value = 'loading';
    error.value = '';
    try {
      [list.value, tasks.value] = await Promise.all([getList(listId), getTasks(listId)]);
      status.value = 'ready';
    } catch (err) {
      // An unknown or deleted list ID shows the not-found page.
      if (err.status === 404) {
        status.value = 'not-found';
      } else {
        status.value = 'failed';
        error.value = `Could not load this list. ${err.message}`;
      }
    }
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

function removeTask(id) {
  tasks.value = tasks.value.filter((task) => task.id !== id);
}

async function setCompleted(task, completed) {
  error.value = '';
  try {
    replaceTask(await updateTask(props.listId, task.id, { completed }));
  } catch (err) {
    error.value = `Could not update "${task.name}". ${err.message}`;
  }
}

async function confirmDelete() {
  const task = taskToDelete.value;
  taskToDelete.value = null;
  error.value = '';
  try {
    await deleteTask(props.listId, task.id);
    removeTask(task.id);
  } catch (err) {
    // A 404 means it was already deleted, which is what the user wanted.
    if (err.status === 404) {
      removeTask(task.id);
    } else {
      error.value = `Could not delete "${task.name}". ${err.message}`;
    }
  }
}
</script>

<template>
  <NotFound v-if="status === 'not-found'" />

  <template v-else>
    <RouterLink to="/">
      ← All lists
    </RouterLink>

    <ErrorBanner
      v-if="error"
      :message="error"
      @dismiss="error = ''"
    />

    <p
      v-if="status === 'loading'"
      role="status"
    >
      Loading tasks…
    </p>

    <template v-else-if="status === 'ready'">
      <h1>{{ list.name }}</h1>

      <h2>New task</h2>
      <TaskForm
        :save="saveNewTask"
        @saved="addTask"
      />

      <h2>Tasks</h2>
      <p
        v-if="tasks.length === 0"
        class="empty"
      >
        No tasks yet. Add your first one above.
      </p>
      <ul
        v-else
        class="tasks"
      >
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
