import { describe, it, expect } from 'vitest';
import { mount } from '@vue/test-utils';
import { createMemoryHistory } from 'vue-router';
import App from '../src/App.vue';
import { createAppRouter } from '../src/router/index.js';

async function routerAt(path) {
  const router = createAppRouter(createMemoryHistory());
  await router.push(path);
  return router;
}

describe('router', () => {
  it('shows the ToDo page at /', async () => {
    const router = await routerAt('/');

    expect(router.currentRoute.value.name).toBe('todo-lists');
  });

  it('redirects /todos to the ToDo page', async () => {
    const router = await routerAt('/todos');

    expect(router.currentRoute.value.path).toBe('/');
    expect(router.currentRoute.value.name).toBe('todo-lists');
  });

  it('shows the Tasks page with the list ID from the URL', async () => {
    const router = await routerAt('/lists/abc-123');

    expect(router.currentRoute.value.name).toBe('task-list');
    expect(router.currentRoute.value.params.listId).toBe('abc-123');
  });

  it.each(['/nope', '/lists', '/lists/abc/extra'])('shows the not-found page for %s', async (path) => {
    const router = await routerAt(path);

    expect(router.currentRoute.value.name).toBe('not-found');
  });

  it('renders the not-found page inside the app', async () => {
    const router = await routerAt('/nope');

    const wrapper = mount(App, { global: { plugins: [router] } });

    expect(wrapper.text()).toContain('Page not found');
  });
});
