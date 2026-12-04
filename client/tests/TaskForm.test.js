import { describe, it, expect, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import TaskForm from '../src/components/TaskForm.vue';
import { ApiError } from '../src/api/api.js';

const filled = {
  name: 'Buy milk',
  description: 'Two litres',
  dueDate: '2026-12-31',
  priority: 'High',
};

async function fill(wrapper, values) {
  const fields = { ...filled, ...values };
  await wrapper.find('input[type="text"]').setValue(fields.name);
  await wrapper.find('textarea').setValue(fields.description);
  await wrapper.find('input[type="date"]').setValue(fields.dueDate);
  await wrapper.find('select').setValue(fields.priority);
}

function submitButton(wrapper) {
  return wrapper.find('button[type="submit"]');
}

describe('TaskForm', () => {
  it('starts with Submit disabled', () => {
    const wrapper = mount(TaskForm, { props: { save: vi.fn() } });

    expect(submitButton(wrapper).element.disabled).toBe(true);
  });

  it('enables Submit only once every field is filled in', async () => {
    const wrapper = mount(TaskForm, { props: { save: vi.fn() } });

    await fill(wrapper);

    expect(submitButton(wrapper).element.disabled).toBe(false);
  });

  it.each(['name', 'description', 'dueDate', 'priority'])(
    'keeps Submit disabled while %s is empty',
    async (field) => {
      const wrapper = mount(TaskForm, { props: { save: vi.fn() } });

      await fill(wrapper, { [field]: '' });

      expect(submitButton(wrapper).element.disabled).toBe(true);
    },
  );

  it('treats a name of only spaces as empty', async () => {
    const wrapper = mount(TaskForm, { props: { save: vi.fn() } });

    await fill(wrapper, { name: '   ' });

    expect(submitButton(wrapper).element.disabled).toBe(true);
  });

  it('saves trimmed values, emits the result and clears the form', async () => {
    const saved = { id: '1', ...filled };
    const save = vi.fn().mockResolvedValue(saved);
    const wrapper = mount(TaskForm, { props: { save } });

    await fill(wrapper, { name: '  Buy milk  ', description: ' Two litres ' });
    await wrapper.find('form').trigger('submit');
    await flushPromises();

    expect(save).toHaveBeenCalledWith(filled);
    expect(wrapper.emitted('saved')[0][0]).toEqual(saved);
    expect(wrapper.find('input[type="text"]').element.value).toBe('');
    expect(submitButton(wrapper).element.disabled).toBe(true);
  });

  it('shows a server error next to its field and keeps the values', async () => {
    const message = 'A task with this name already exists in this list';
    const save = vi.fn().mockRejectedValue(
      new ApiError(409, 'DUPLICATE_NAME', message, { name: message }),
    );
    const wrapper = mount(TaskForm, { props: { save } });

    await fill(wrapper);
    await wrapper.find('form').trigger('submit');
    await flushPromises();

    const nameInput = wrapper.find('input[type="text"]');
    const error = wrapper.find(`#${nameInput.attributes('aria-describedby')}`);
    expect(error.text()).toBe(message);
    expect(nameInput.attributes('aria-invalid')).toBe('true');
    expect(nameInput.element.value).toBe('Buy milk');
    expect(wrapper.emitted('saved')).toBeUndefined();
  });

  it('clears a field error when that field is changed', async () => {
    const save = vi.fn().mockRejectedValue(
      new ApiError(409, 'DUPLICATE_NAME', 'Taken', { name: 'Taken' }),
    );
    const wrapper = mount(TaskForm, { props: { save } });
    await fill(wrapper);
    await wrapper.find('form').trigger('submit');
    await flushPromises();

    await wrapper.find('input[type="text"]').setValue('Buy oat milk');

    expect(wrapper.find('[role="alert"]').exists()).toBe(false);
  });

  describe('in edit mode', () => {
    const initial = { id: '1', ...filled, completed: false };

    it('starts with the values of the task being edited', () => {
      const wrapper = mount(TaskForm, { props: { save: vi.fn(), initial } });

      expect(wrapper.find('input[type="text"]').element.value).toBe('Buy milk');
      expect(wrapper.find('select').element.value).toBe('High');
      expect(submitButton(wrapper).element.disabled).toBe(false);
    });

    it('labels the button Save and offers Cancel', async () => {
      const wrapper = mount(TaskForm, { props: { save: vi.fn(), initial } });

      expect(submitButton(wrapper).text()).toBe('Save');
      await wrapper.findAll('button').find((b) => b.text() === 'Cancel').trigger('click');
      expect(wrapper.emitted('cancel')).toHaveLength(1);
    });

    it('keeps the edited values instead of resetting after saving', async () => {
      const save = vi.fn().mockResolvedValue({ ...initial, name: 'Buy oat milk' });
      const wrapper = mount(TaskForm, { props: { save, initial } });

      await wrapper.find('input[type="text"]').setValue('Buy oat milk');
      await wrapper.find('form').trigger('submit');
      await flushPromises();

      expect(wrapper.find('input[type="text"]').element.value).toBe('Buy oat milk');
    });
  });

  it('labels the button Add task when creating, and Cancel tells the parent', async () => {
    const wrapper = mount(TaskForm, { props: { save: vi.fn() } });

    expect(submitButton(wrapper).text()).toBe('Add task');
    await wrapper.findAll('button').find((b) => b.text() === 'Cancel').trigger('click');
    expect(wrapper.emitted('cancel')).toHaveLength(1);
  });

  it('puts focus back on Name after adding, ready for the next task', async () => {
    const save = vi.fn().mockResolvedValue({ id: '1', ...filled });
    const wrapper = mount(TaskForm, { props: { save }, attachTo: document.body });

    await fill(wrapper);
    await wrapper.find('form').trigger('submit');
    await flushPromises();

    expect(document.activeElement).toBe(wrapper.find('input[type="text"]').element);
    wrapper.unmount();
  });

  it('shows a general message when the error is not about a field', async () => {
    const save = vi.fn().mockRejectedValue(new ApiError(0, 'NETWORK_ERROR', 'Could not reach the server.'));
    const wrapper = mount(TaskForm, { props: { save } });

    await fill(wrapper);
    await wrapper.find('form').trigger('submit');
    await flushPromises();

    expect(wrapper.find('[role="alert"]').text()).toBe('Could not reach the server.');
  });
});
