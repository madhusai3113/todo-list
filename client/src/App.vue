<template>
  <header class="app-header">
    <RouterLink
      to="/"
      class="app-title"
    >
      Todo
    </RouterLink>
  </header>
  <main class="app-main">
    <RouterView />
  </main>
</template>

<style scoped>
.app-header {
  background: var(--color-primary);
  padding: var(--space-3) var(--space-4);
}

.app-title {
  color: #ffffff;
  font-weight: 700;
  font-size: 1.1rem;
  text-decoration: none;
}

.app-main {
  max-width: 720px;
  margin: 0 auto;
  padding: var(--space-4);
}
</style>
