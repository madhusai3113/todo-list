import { describe, it, expect } from 'vitest';
import { mount } from '@vue/test-utils';
import { createMemoryHistory } from 'vue-router';
import ListRow from '../src/components/ListRow.vue';
import { createAppRouter } from '../src/router/index.js';

function mountRow(overrides = {}) {
  const list = { id: 'abc', name: 'Groceries', incompleteCount: 2, isCompleted: false, ...overrides };
  return mount(ListRow, {
    props: { list },
    global: { plugins: [createAppRouter(createMemoryHistory())] },
  });
}

describe('ListRow', () => {
  it('links the list name to its Tasks page', () => {
    const link = mountRow().find('a');

    expect(link.text()).toBe('Groceries');
    expect(link.attributes('href')).toBe('/lists/abc');
  });

  it('shows how many tasks are not completed', () => {
    expect(mountRow({ incompleteCount: 3 }).text()).toContain('3 remaining');
  });

  it('uses strikethrough styling only when the list is completed', () => {
    expect(mountRow({ isCompleted: true }).classes()).toContain('completed');
    expect(mountRow({ isCompleted: false }).classes()).not.toContain('completed');
  });

  it('emits delete with the list when Delete is clicked', async () => {
    const wrapper = mountRow();

    await wrapper.find('button').trigger('click');

    expect(wrapper.emitted('delete')[0][0]).toMatchObject({ id: 'abc', name: 'Groceries' });
  });
});
