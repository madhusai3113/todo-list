import { describe, it, expect, vi, beforeEach, beforeAll } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { createMemoryHistory } from 'vue-router';
import TodoListsPage from '../src/views/TodoListsPage.vue';
import { createAppRouter } from '../src/router/index.js';
import { ApiError, deleteList, getLists } from '../src/api/api.js';

vi.mock('../src/api/api.js', async (importOriginal) => ({
  ...(await importOriginal()),
  getLists: vi.fn(),
  deleteList: vi.fn(),
}));

// jsdom has <dialog> but doesn't implement showModal() or close(), so stand in for them.
beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function showModal() {
    this.setAttribute('open', '');
  };
  HTMLDialogElement.prototype.close = function close() {
    this.removeAttribute('open');
  };
});

const lists = [
  { id: '1', name: 'Groceries', taskCount: 3, incompleteCount: 2, isCompleted: false },
  { id: '2', name: 'Work', taskCount: 1, incompleteCount: 0, isCompleted: true },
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

function deleteListNamed(wrapper, name) {
  return wrapper.find(`[aria-label="Delete list ${name}"]`).trigger('click');
}

function confirmButton(wrapper) {
  return wrapper.find('dialog').findAll('button').find((b) => b.text() === 'Delete');
}

describe('TodoListsPage', () => {
  it('shows a loading message until the lists arrive', async () => {
    getLists.mockReturnValue(new Promise(() => {}));

    const wrapper = mount(TodoListsPage, {
      global: { plugins: [createAppRouter(createMemoryHistory())] },
    });

    expect(wrapper.find('[role="status"]').text()).toBe('Loading your lists…');
  });

  it('shows an empty state when there are no lists', async () => {
    getLists.mockResolvedValue([]);

    const wrapper = await mountPage();

    expect(wrapper.find('.empty').text()).toContain('No lists yet');
    expect(wrapper.find('[role="status"]').exists()).toBe(false);
  });

  it('shows an error banner, not the empty state, when loading fails', async () => {
    getLists.mockRejectedValue(new ApiError(0, 'NETWORK_ERROR', 'Could not reach the server.'));

    const wrapper = await mountPage();

    expect(wrapper.find('.error-banner').text()).toContain(
      'Could not load your lists. Could not reach the server.',
    );
    expect(wrapper.find('.empty').exists()).toBe(false);
  });

  it('keeps the list and shows an error when deleting fails', async () => {
    deleteList.mockRejectedValue(new ApiError(500, 'INTERNAL_ERROR', 'Something went wrong'));
    const wrapper = await mountPage();

    await deleteListNamed(wrapper, 'Groceries');
    await confirmButton(wrapper).trigger('click');
    await flushPromises();

    expect(wrapper.find('.error-banner').text()).toContain('Could not delete "Groceries".');
    expect(wrapper.findAll('.list-row')).toHaveLength(2);
    expect(wrapper.find('dialog').attributes('open')).toBeUndefined();

    await wrapper.find('.error-banner button').trigger('click');
    expect(wrapper.find('.error-banner').exists()).toBe(false);
    wrapper.unmount();
  });

  it('removes the list without an error if it was already deleted', async () => {
    deleteList.mockRejectedValue(new ApiError(404, 'LIST_NOT_FOUND', 'List not found'));
    const wrapper = await mountPage();

    await deleteListNamed(wrapper, 'Groceries');
    await confirmButton(wrapper).trigger('click');
    await flushPromises();

    expect(wrapper.findAll('.list-row')).toHaveLength(1);
    expect(wrapper.find('.error-banner').exists()).toBe(false);
    wrapper.unmount();
  });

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
