import { describe, it, expect, vi, beforeEach, beforeAll } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { createMemoryHistory } from 'vue-router';
import TodoListsPage from '../src/views/TodoListsPage.vue';
import { createAppRouter } from '../src/router/index.js';
import { deleteList, getLists } from '../src/api/api.js';

vi.mock('../src/api/api.js', async (importOriginal) => ({
  ...(await importOriginal()),
  getLists: vi.fn(),
  deleteList: vi.fn(),
}));

// jsdom has no <dialog> support, so stand in for the two methods we use.
beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function showModal() {
    this.setAttribute('open', '');
  };
  HTMLDialogElement.prototype.close = function close() {
    this.removeAttribute('open');
  };
});

const lists = [
  { id: '1', name: 'Groceries', incompleteCount: 2, isCompleted: false },
  { id: '2', name: 'Work', incompleteCount: 0, isCompleted: true },
];

beforeEach(() => {
  getLists.mockResolvedValue(structuredClone(lists));
  deleteList.mockReset();
});

async function mountPage() {
  const wrapper = mount(TodoListsPage, {
    global: { plugins: [createAppRouter(createMemoryHistory())] },
    attachTo: document.body,
  });
  await flushPromises();
  return wrapper;
}

describe('TodoListsPage', () => {
  it('shows every list from the API', async () => {
    const wrapper = await mountPage();

    const names = wrapper.findAll('.list-row a').map((link) => link.text());
    expect(names).toEqual(['Groceries', 'Work']);
  });

  it('asks for confirmation before deleting, then removes the list', async () => {
    deleteList.mockResolvedValue(null);
    const wrapper = await mountPage();

    await wrapper.find('[aria-label="Delete list Groceries"]').trigger('click');
    const dialog = wrapper.find('dialog');
    expect(dialog.attributes('open')).toBeDefined();
    expect(dialog.text()).toContain('Delete "Groceries" and all of its tasks?');
    expect(deleteList).not.toHaveBeenCalled();

    await dialog.findAll('button').find((b) => b.text() === 'Delete').trigger('click');
    await flushPromises();

    expect(deleteList).toHaveBeenCalledWith('1');
    expect(wrapper.findAll('.list-row a').map((link) => link.text())).toEqual(['Work']);
    expect(dialog.attributes('open')).toBeUndefined();
    wrapper.unmount();
  });

  it('keeps the list when the delete is cancelled', async () => {
    const wrapper = await mountPage();

    await wrapper.find('[aria-label="Delete list Groceries"]').trigger('click');
    await wrapper.find('dialog').findAll('button').find((b) => b.text() === 'Cancel').trigger('click');

    expect(deleteList).not.toHaveBeenCalled();
    expect(wrapper.findAll('.list-row')).toHaveLength(2);
    expect(wrapper.find('dialog').attributes('open')).toBeUndefined();
    wrapper.unmount();
  });
});
