import { describe, it, expect, vi, beforeEach, beforeAll } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { createMemoryHistory } from 'vue-router';
import TaskListPage from '../src/views/TaskListPage.vue';
import { createAppRouter } from '../src/router/index.js';
import { createTask, deleteTask, getList, getTasks, updateTask } from '../src/api/api.js';

vi.mock('../src/api/api.js', async (importOriginal) => ({
  ...(await importOriginal()),
  getList: vi.fn(),
  getTasks: vi.fn(),
  createTask: vi.fn(),
  updateTask: vi.fn(),
  deleteTask: vi.fn(),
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

const milk = {
  id: 't1',
  listId: 'L1',
  name: 'Buy milk',
  description: 'Two litres',
  dueDate: '2999-12-31',
  priority: 'High',
  completed: false,
};

beforeEach(() => {
  vi.clearAllMocks();
  getList.mockResolvedValue({ id: 'L1', name: 'Groceries' });
  getTasks.mockResolvedValue([{ ...milk }]);
});

async function mountPage() {
  const wrapper = mount(TaskListPage, {
    props: { listId: 'L1' },
    global: { plugins: [createAppRouter(createMemoryHistory())] },
    attachTo: document.body,
  });
  await flushPromises();
  return wrapper;
}

function taskNames(wrapper) {
  return wrapper.findAll('.task-name').map((name) => name.text());
}

describe('TaskListPage', () => {
  it("shows the list's name and its tasks", async () => {
    const wrapper = await mountPage();

    expect(getList).toHaveBeenCalledWith('L1');
    expect(getTasks).toHaveBeenCalledWith('L1');
    expect(wrapper.find('h1').text()).toBe('Groceries');
    expect(taskNames(wrapper)).toEqual(['Buy milk']);
    wrapper.unmount();
  });

  it('adds a new task to the list after it is created', async () => {
    const bread = { ...milk, id: 't2', name: 'Buy bread' };
    createTask.mockResolvedValue(bread);
    const wrapper = await mountPage();

    await wrapper.find('form input[type="text"]').setValue('Buy bread');
    await wrapper.find('form textarea').setValue('Wholemeal');
    await wrapper.find('form input[type="date"]').setValue('2999-12-31');
    await wrapper.find('form select').setValue('Low');
    await wrapper.find('form').trigger('submit');
    await flushPromises();

    expect(createTask).toHaveBeenCalledWith('L1', {
      name: 'Buy bread',
      description: 'Wholemeal',
      dueDate: '2999-12-31',
      priority: 'Low',
    });
    expect(taskNames(wrapper)).toEqual(['Buy milk', 'Buy bread']);
    wrapper.unmount();
  });

  it('marks a task complete through the API and shows the result', async () => {
    updateTask.mockResolvedValue({ ...milk, completed: true });
    const wrapper = await mountPage();

    await wrapper.find('input[type="checkbox"]').setValue(true);
    await flushPromises();

    expect(updateTask).toHaveBeenCalledWith('L1', 't1', { completed: true });
    expect(wrapper.find('.task-item').classes()).toContain('completed');
    wrapper.unmount();
  });

  it('saves an edit through the API and shows the updated task', async () => {
    updateTask.mockResolvedValue({ ...milk, name: 'Buy oat milk' });
    const wrapper = await mountPage();

    await wrapper.find('[aria-label="Edit task Buy milk"]').trigger('click');
    const editForm = wrapper.find('.task-item form');
    await editForm.find('input[type="text"]').setValue('Buy oat milk');
    await editForm.trigger('submit');
    await flushPromises();

    expect(updateTask).toHaveBeenCalledWith('L1', 't1', {
      name: 'Buy oat milk',
      description: 'Two litres',
      dueDate: '2999-12-31',
      priority: 'High',
    });
    expect(taskNames(wrapper)).toEqual(['Buy oat milk']);
    wrapper.unmount();
  });

  it('asks for confirmation before deleting a task', async () => {
    deleteTask.mockResolvedValue(null);
    const wrapper = await mountPage();

    await wrapper.find('[aria-label="Delete task Buy milk"]').trigger('click');
    expect(wrapper.find('dialog').text()).toContain('Delete "Buy milk"?');
    expect(deleteTask).not.toHaveBeenCalled();

    await wrapper.find('dialog').findAll('button').find((b) => b.text() === 'Delete').trigger('click');
    await flushPromises();

    expect(deleteTask).toHaveBeenCalledWith('L1', 't1');
    expect(taskNames(wrapper)).toEqual([]);
    wrapper.unmount();
  });
});
