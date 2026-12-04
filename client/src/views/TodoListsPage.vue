<script setup>
import { computed, onMounted, ref } from 'vue';
import { deleteList, getLists } from '../api/api.js';
import ConfirmDialog from '../components/ConfirmDialog.vue';
import ErrorBanner from '../components/ErrorBanner.vue';
import ListRow from '../components/ListRow.vue';
import NewListForm from '../components/NewListForm.vue';

const lists = ref([]);
// 'loading' | 'ready' | 'failed', so only one of the loading, empty and
// error states can show at a time.
const status = ref('loading');
const error = ref('');
const listToDelete = ref(null);

const deleteMessage = computed(() =>
  listToDelete.value
    ? `Delete "${listToDelete.value.name}" and all of its tasks? This can't be undone.`
    : '',
);

onMounted(async () => {
  try {
    lists.value = await getLists();
    status.value = 'ready';
  } catch (err) {
    status.value = 'failed';
    error.value = `Could not load your lists. ${err.message}`;
  }
});

function addList(list) {
  lists.value.push(list);
}

function removeList(id) {
  lists.value = lists.value.filter((list) => list.id !== id);
}

async function confirmDelete() {
  const list = listToDelete.value;
  listToDelete.value = null;
  error.value = '';
  try {
    await deleteList(list.id);
    removeList(list.id);
  } catch (err) {
    // A 404 means it was already deleted (in another tab, say), which is what the user wanted.
    if (err.status === 404) {
      removeList(list.id);
    } else {
      error.value = `Could not delete "${list.name}". ${err.message}`;
    }
  }
}
</script>

<template>
  <h1>To-Do Lists</h1>

  <ErrorBanner
    v-if="error"
    :message="error"
    @dismiss="error = ''"
  />

  <NewListForm @created="addList" />

  <p
    v-if="status === 'loading'"
    role="status"
  >
    Loading your lists…
  </p>
  <template v-else-if="status === 'ready'">
    <p
      v-if="lists.length === 0"
      class="empty"
    >
      No lists yet. Create your first one above.
    </p>
    <ul
      v-else
      class="lists"
    >
      <ListRow
        v-for="list in lists"
        :key="list.id"
        :list="list"
        @delete="listToDelete = list"
      />
    </ul>
  </template>

  <ConfirmDialog
    :open="listToDelete !== null"
    title="Delete list?"
    :message="deleteMessage"
    confirm-label="Delete"
    @confirm="confirmDelete"
    @cancel="listToDelete = null"
  />
</template>
