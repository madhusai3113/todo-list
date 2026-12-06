import { describe, it, expect, vi, beforeEach, beforeAll } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { createMemoryHistory } from 'vue-router';
import TaskListPage from '../src/views/TaskListPage.vue';
import { createAppRouter } from '../src/router/index.js';
import { ApiError, createTask, deleteTask, getList, getTasks, updateTask } from '../src/api/api.js';

vi.mock('../src/api/api.js', async (importOriginal) => ({
  ...(await importOriginal()),
  getList: vi.fn(),
  getTasks: vi.fn(),
  createTask: vi.fn(),
  updateTask: vi.fn(),
  deleteTask: vi.fn(),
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

function addTaskButton(wrapper) {
  return wrapper.findAll('button').find((b) => b.text() === '+ Add task');
}

describe('TaskListPage new-task form', () => {
  it('starts closed when the list has tasks, so the tasks show first', async () => {
    const wrapper = await mountPage();

    expect(wrapper.find('.new-task').exists()).toBe(false);
    expect(addTaskButton(wrapper).exists()).toBe(true);
    expect(wrapper.find('.remaining').text()).toBe('1 of 1 remaining');
    wrapper.unmount();
  });

  it('opens with focus on Name, and Cancel closes it with focus back on the button', async () => {
    const wrapper = await mountPage();

    await addTaskButton(wrapper).trigger('click');
    await flushPromises();
    expect(document.activeElement).toBe(wrapper.find('.new-task input[type="text"]').element);

    await wrapper.find('.new-task').findAll('button').find((b) => b.text() === 'Cancel').trigger('click');
    await flushPromises();
    expect(wrapper.find('.new-task').exists()).toBe(false);
    expect(document.activeElement).toBe(addTaskButton(wrapper).element);
    wrapper.unmount();
  });

  it('starts open when the list is empty, since there is nothing else to show', async () => {
    getTasks.mockResolvedValue([]);

    const wrapper = await mountPage();

    expect(wrapper.find('.new-task form').exists()).toBe(true);
    expect(addTaskButton(wrapper)).toBeUndefined();
    wrapper.unmount();
  });
});

describe('TaskListPage loading and errors', () => {
  it('shows a loading message until the list arrives', () => {
    getList.mockReturnValue(new Promise(() => {}));

    const wrapper = mount(TaskListPage, {
      props: { listId: 'L1' },
      global: { plugins: [createAppRouter(createMemoryHistory())] },
    });

    expect(wrapper.find('[role="status"]').text()).toBe('Loading tasks…');
  });

  it('shows the not-found page for an unknown list ID', async () => {
    getList.mockRejectedValue(new ApiError(404, 'LIST_NOT_FOUND', 'List not found'));
    getTasks.mockRejectedValue(new ApiError(404, 'LIST_NOT_FOUND', 'List not found'));

    const wrapper = await mountPage();

    expect(wrapper.find('h1').text()).toBe('Page not found');
    expect(wrapper.find('form').exists()).toBe(false);
    wrapper.unmount();
  });

  it('shows an error banner when the list fails to load for another reason', async () => {
    getList.mockRejectedValue(new ApiError(0, 'NETWORK_ERROR', 'Could not reach the server.'));

    const wrapper = await mountPage();

    expect(wrapper.find('.error-banner').text()).toContain('Could not load this list.');
    expect(wrapper.find('form').exists()).toBe(false);
    wrapper.unmount();
  });

  it('shows an empty state when the list has no tasks', async () => {
    getTasks.mockResolvedValue([]);

    const wrapper = await mountPage();

    expect(wrapper.find('.empty').text()).toContain('No tasks yet');
    wrapper.unmount();
  });

  it('shows an error and leaves the box unticked when completing fails', async () => {
    updateTask.mockRejectedValue(new ApiError(500, 'INTERNAL_ERROR', 'Something went wrong'));
    const wrapper = await mountPage();

    await wrapper.find('input[type="checkbox"]').setValue(true);
    await flushPromises();

    expect(wrapper.find('.error-banner').text()).toContain('Could not update "Buy milk".');
    expect(wrapper.find('input[type="checkbox"]').element.checked).toBe(false);
    expect(wrapper.find('.task-item').classes()).not.toContain('completed');
    wrapper.unmount();
  });

  it('keeps the task and shows an error when deleting fails', async () => {
    deleteTask.mockRejectedValue(new ApiError(500, 'INTERNAL_ERROR', 'Something went wrong'));
    const wrapper = await mountPage();

    await wrapper.find('[aria-label="Delete task Buy milk"]').trigger('click');
    await wrapper.find('dialog').findAll('button').find((b) => b.text() === 'Delete').trigger('click');
    await flushPromises();

    expect(wrapper.find('.error-banner').text()).toContain('Could not delete "Buy milk".');
    expect(taskNames(wrapper)).toEqual(['Buy milk']);
    wrapper.unmount();
  });
});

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

    await addTaskButton(wrapper).trigger('click');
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
    // The form stays open for the next task.
    expect(wrapper.find('.new-task form').exists()).toBe(true);
    wrapper.unmount();
  });

  it('marks a task complete through the API and shows the result', async () => {
    updateTask.mockResolvedValue({ ...milk, completed: true });
    const wrapper = await mountPage();

    await wrapper.find('input[type="checkbox"]').setValue(true);
    await flushPromises();

    expect(updateTask).toHaveBeenCalledWith('L1', 't1', { completed: true });
    expect(wrapper.find('.task-item').classes()).toContain('completed');
    expect(wrapper.find('input[type="checkbox"]').element.checked).toBe(true);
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

  it('moves a task below the others when it is completed', async () => {
    const bread = { ...milk, id: 't2', name: 'Buy bread' };
    getTasks.mockResolvedValue([{ ...milk }, bread]);
    updateTask.mockResolvedValue({ ...milk, completed: true });
    const wrapper = await mountPage();
    expect(taskNames(wrapper)).toEqual(['Buy milk', 'Buy bread']);

    await wrapper.find('input[type="checkbox"]').setValue(true);
    await flushPromises();

    expect(taskNames(wrapper)).toEqual(['Buy bread', 'Buy milk']);
    wrapper.unmount();
  });

  it('shows only active or only completed tasks when a filter is chosen', async () => {
    const bread = { ...milk, id: 't2', name: 'Buy bread', completed: true };
    getTasks.mockResolvedValue([{ ...milk }, bread]);
    const wrapper = await mountPage();
    const filterButton = (label) => wrapper.find('.filters').findAll('button').find((b) => b.text() === label);

    await filterButton('Active').trigger('click');
    expect(taskNames(wrapper)).toEqual(['Buy milk']);
    expect(filterButton('Active').attributes('aria-pressed')).toBe('true');

    await filterButton('Completed').trigger('click');
    expect(taskNames(wrapper)).toEqual(['Buy bread']);

    await filterButton('All').trigger('click');
    expect(taskNames(wrapper)).toEqual(['Buy milk', 'Buy bread']);
    // The count always covers every task, whatever the filter.
    expect(wrapper.find('.remaining').text()).toBe('1 of 2 remaining');
    wrapper.unmount();
  });

  it('says so when a filter matches no tasks', async () => {
    const wrapper = await mountPage();

    await wrapper.find('.filters').findAll('button').find((b) => b.text() === 'Completed').trigger('click');

    expect(taskNames(wrapper)).toEqual([]);
    expect(wrapper.find('.empty').text()).toBe('No tasks match these filters.');
    wrapper.unmount();
  });

  it('shows only tasks with the chosen priority', async () => {
    const tea = { ...milk, id: 't2', name: 'Buy tea', priority: 'Low' };
    getTasks.mockResolvedValue([{ ...milk }, tea]);
    const wrapper = await mountPage();

    await wrapper.find('#task-priority').setValue('Low');
    expect(taskNames(wrapper)).toEqual(['Buy tea']);

    await wrapper.find('#task-priority').setValue('all');
    expect(taskNames(wrapper)).toEqual(['Buy milk', 'Buy tea']);
    wrapper.unmount();
  });

  it('sorts tasks by due date or priority when chosen', async () => {
    const tea = { ...milk, id: 't2', name: 'Buy tea', dueDate: '2999-01-01', priority: 'Low' };
    const eggs = { ...milk, id: 't3', name: 'Buy eggs', dueDate: '2999-06-01', priority: 'Medium' };
    getTasks.mockResolvedValue([{ ...milk }, tea, eggs]);
    const wrapper = await mountPage();

    await wrapper.find('#task-sort').setValue('dueDate');
    expect(taskNames(wrapper)).toEqual(['Buy tea', 'Buy eggs', 'Buy milk']);

    await wrapper.find('#task-sort').setValue('priority');
    expect(taskNames(wrapper)).toEqual(['Buy milk', 'Buy eggs', 'Buy tea']);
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
