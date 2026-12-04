import { describe, it, expect } from 'vitest';
import { mount } from '@vue/test-utils';
import { createMemoryHistory } from 'vue-router';
import ListRow from '../src/components/ListRow.vue';
import { createAppRouter } from '../src/router/index.js';

function mountRow(overrides = {}) {
  const list = {
    id: 'abc',
    name: 'Groceries',
    taskCount: 10,
    incompleteCount: 2,
    isCompleted: false,
    ...overrides,
  };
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
    expect(mountRow({ incompleteCount: 5, taskCount: 10 }).text()).toContain('5 of 10 remaining');
  });

  it('says "All done" for a completed list instead of "0 of N remaining"', () => {
    const text = mountRow({ incompleteCount: 0, taskCount: 3, isCompleted: true }).text();

    expect(text).toContain('All done');
    expect(text).not.toContain('remaining');
  });

  it('says there are no tasks yet instead of "0 of 0 remaining"', () => {
    const text = mountRow({ incompleteCount: 0, taskCount: 0 }).text();

    expect(text).toContain('No tasks yet');
    expect(text).not.toContain('remaining');
  });

  it('uses strikethrough styling only when the list is completed', () => {
    expect(mountRow({ isCompleted: true }).classes()).toContain('completed');
    expect(mountRow({ isCompleted: false }).classes()).not.toContain('completed');
  });

  it('tells screen readers a list is completed, since strikethrough is not read out', () => {
    expect(mountRow({ isCompleted: true }).find('.sr-only').text()).toBe('(completed)');
    expect(mountRow({ isCompleted: false }).find('.sr-only').exists()).toBe(false);
  });

  it('emits delete with the list when Delete is clicked', async () => {
    const wrapper = mountRow();

    await wrapper.find('button').trigger('click');

    expect(wrapper.emitted('delete')[0][0]).toMatchObject({ id: 'abc', name: 'Groceries' });
  });
});
