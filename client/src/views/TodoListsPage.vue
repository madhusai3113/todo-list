<script setup>
import { computed, onMounted, ref } from 'vue';
import { deleteList, getLists } from '../api/api.js';
import ConfirmDialog from '../components/ConfirmDialog.vue';
import ListRow from '../components/ListRow.vue';
import NewListForm from '../components/NewListForm.vue';

const lists = ref([]);
const listToDelete = ref(null);

const deleteMessage = computed(() =>
  listToDelete.value
    ? `Delete "${listToDelete.value.name}" and all of its tasks? This can't be undone.`
    : '',
);

onMounted(async () => {
  lists.value = await getLists();
});

function addList(list) {
  lists.value.push(list);
}

async function confirmDelete() {
  const { id } = listToDelete.value;
  await deleteList(id);
  lists.value = lists.value.filter((list) => list.id !== id);
  listToDelete.value = null;
}
</script>

<template>
  <h1>To-Do Lists</h1>

  <NewListForm @created="addList" />

  <ul class="lists">
    <ListRow
      v-for="list in lists"
      :key="list.id"
      :list="list"
      @delete="listToDelete = list"
    />
  </ul>

  <ConfirmDialog
    :open="listToDelete !== null"
    title="Delete list?"
    :message="deleteMessage"
    confirm-label="Delete"
    @confirm="confirmDelete"
    @cancel="listToDelete = null"
  />
</template>
