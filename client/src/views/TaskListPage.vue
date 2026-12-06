<script setup>
import { computed, nextTick, ref, watch } from 'vue';
import { createTask, deleteTask, getList, getTasks, updateTask } from '../api/api.js';
import ConfirmDialog from '../components/ConfirmDialog.vue';
import ErrorBanner from '../components/ErrorBanner.vue';
import TaskControls from '../components/TaskControls.vue';
import TaskForm from '../components/TaskForm.vue';
import TaskItem from '../components/TaskItem.vue';
import { filterTasks, sortTasks } from '../utils/tasks.js';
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

// The new-task form is closed by default so the tasks are visible first.
const showForm = ref(false);
const newTaskForm = ref(null);
const addButton = ref(null);

const deleteMessage = computed(() =>
  taskToDelete.value ? `Delete "${taskToDelete.value.name}"? This can't be undone.` : '',
);

const filter = ref('all');
const priority = ref('all');
const sortBy = ref('added');

const visibleTasks = computed(() =>
  sortTasks(filterTasks(tasks.value, filter.value, priority.value), sortBy.value),
);

const remaining = computed(() => {
  const incomplete = tasks.value.filter((task) => !task.completed).length;
  return `${incomplete} of ${tasks.value.length} remaining`;
});

// Load again if the URL changes to another list while this page is open.
watch(
  () => props.listId,
  async (listId) => {
    status.value = 'loading';
    error.value = '';
    try {
      [list.value, tasks.value] = await Promise.all([getList(listId), getTasks(listId)]);
      // An empty list has nothing else to show, so start with the form open.
      showForm.value = tasks.value.length === 0;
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

async function openForm() {
  showForm.value = true;
  await nextTick();
  newTaskForm.value.focus();
}

async function closeForm() {
  showForm.value = false;
  await nextTick();
  addButton.value.focus();
}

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
      <div class="page-header">
        <div>
          <h1>{{ list.name }}</h1>
          <p
            v-if="tasks.length > 0"
            class="remaining"
          >
            {{ remaining }}
          </p>
        </div>
        <button
          v-if="!showForm"
          ref="addButton"
          type="button"
          class="primary"
          @click="openForm"
        >
          + Add task
        </button>
      </div>

      <section
        v-if="showForm"
        class="card new-task"
        aria-labelledby="new-task-heading"
      >
        <h2 id="new-task-heading">
          New task
        </h2>
        <TaskForm
          ref="newTaskForm"
          :save="saveNewTask"
          @saved="addTask"
          @cancel="closeForm"
        />
      </section>

      <h2 class="sr-only">
        Tasks
      </h2>
      <p
        v-if="tasks.length === 0"
        class="empty"
      >
        No tasks yet. Add your first one above.
      </p>
      <template v-else>
        <TaskControls
          v-model:filter="filter"
          v-model:priority="priority"
          v-model:sort="sortBy"
        />
        <p
          v-if="visibleTasks.length === 0"
          class="empty"
        >
          No tasks match these filters.
        </p>
        <ul
          v-else
          class="tasks"
        >
          <TaskItem
            v-for="task in visibleTasks"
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

<style scoped>
.page-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--space-3);
  margin: var(--space-4) 0;
}

.page-header h1 {
  margin: 0;
  overflow-wrap: anywhere;
}

.remaining {
  color: var(--color-muted);
}

.page-header button {
  flex-shrink: 0;
}

.new-task {
  margin-bottom: var(--space-4);
}

.new-task h2 {
  margin-top: 0;
}
</style>
