<script setup>
defineProps({
  listId: { type: String, required: true },
});
</script>

<template>
  <h1>Tasks for list {{ listId }}</h1>
</template>
