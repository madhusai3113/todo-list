import { describe, it, expect, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import TaskItem from '../src/components/TaskItem.vue';
import { ApiError } from '../src/api/api.js';

const milk = {
  id: '1',
  name: 'Buy milk',
  description: 'Two litres',
  dueDate: '2999-12-31',
  priority: 'High',
  completed: false,
};

function mountItem(overrides = {}, saveChanges = vi.fn()) {
  return mount(TaskItem, { props: { task: { ...milk, ...overrides }, saveChanges } });
}

function editButton(wrapper) {
  return wrapper.find('[aria-label="Edit task Buy milk"]');
}

describe('TaskItem', () => {
  it('shows the name, description, due date and priority', () => {
    const text = mountItem().text();

    expect(text).toContain('Buy milk');
    expect(text).toContain('Two litres');
    expect(text).toContain('Due');
    expect(text).toContain('2999');
    expect(text).toContain('High priority');
  });

  it('keeps the exact due date in a machine-readable <time> element', () => {
    expect(mountItem().find('time').attributes('datetime')).toBe('2999-12-31');
  });

  it('emits toggle with true when the checkbox is ticked', async () => {
    const wrapper = mountItem();

    await wrapper.find('input[type="checkbox"]').setValue(true);

    expect(wrapper.emitted('toggle')[0]).toEqual([true]);
  });

  it('shows a completed task ticked and with strikethrough', () => {
    const wrapper = mountItem({ completed: true });

    expect(wrapper.find('input[type="checkbox"]').element.checked).toBe(true);
    expect(wrapper.classes()).toContain('completed');
  });

  it('tells screen readers a task is completed, since strikethrough is not read out', () => {
    expect(mountItem({ completed: true }).find('.sr-only').text()).toBe('(completed)');
    expect(mountItem({ completed: false }).find('.sr-only').exists()).toBe(false);
  });

  it('shows the priority as a labelled badge', () => {
    const badge = mountItem({ priority: 'Medium' }).find('.badge');

    expect(badge.text()).toBe('Medium priority');
    expect(badge.classes()).toContain('priority-medium');
  });

  it('flags an incomplete task that is past its due date', () => {
    expect(mountItem({ dueDate: '2000-01-01' }).find('.overdue').exists()).toBe(true);
  });

  it('does not flag a past-due task once it is completed', () => {
    expect(mountItem({ dueDate: '2000-01-01', completed: true }).find('.overdue').exists()).toBe(false);
  });

  it('emits delete with the task when Delete is clicked', async () => {
    const wrapper = mountItem();

    await wrapper.find('[aria-label="Delete task Buy milk"]').trigger('click');

    expect(wrapper.emitted('delete')[0][0]).toMatchObject({ id: '1' });
  });

  describe('editing', () => {
    it('Edit swaps the read-only view for a form holding the current values', async () => {
      const wrapper = mountItem();

      await editButton(wrapper).trigger('click');

      expect(wrapper.find('.task-name').exists()).toBe(false);
      expect(wrapper.find('input[type="text"]').element.value).toBe('Buy milk');
      expect(wrapper.find('textarea').element.value).toBe('Two litres');
      expect(wrapper.find('input[type="date"]').element.value).toBe('2999-12-31');
      expect(wrapper.find('select').element.value).toBe('High');
    });

    it('Cancel returns to the read-only view and throws away the changes', async () => {
      const saveChanges = vi.fn();
      const wrapper = mountItem({}, saveChanges);
      await editButton(wrapper).trigger('click');
      await wrapper.find('input[type="text"]').setValue('Buy oat milk');

      await wrapper.findAll('button').find((b) => b.text() === 'Cancel').trigger('click');

      expect(wrapper.find('.task-name').text()).toBe('Buy milk');
      expect(saveChanges).not.toHaveBeenCalled();

      // Opening Edit again starts from the saved values, not the abandoned ones.
      await editButton(wrapper).trigger('click');
      expect(wrapper.find('input[type="text"]').element.value).toBe('Buy milk');
    });

    it('Submit saves the changes, returns to read-only and emits the updated task', async () => {
      const updated = { ...milk, name: 'Buy oat milk' };
      const saveChanges = vi.fn().mockResolvedValue(updated);
      const wrapper = mountItem({}, saveChanges);
      await editButton(wrapper).trigger('click');
      await wrapper.find('input[type="text"]').setValue('Buy oat milk');

      await wrapper.find('form').trigger('submit');
      await flushPromises();

      expect(saveChanges).toHaveBeenCalledWith({
        name: 'Buy oat milk',
        description: 'Two litres',
        dueDate: '2999-12-31',
        priority: 'High',
      });
      expect(wrapper.emitted('updated')[0][0]).toEqual(updated);
      expect(wrapper.find('form').exists()).toBe(false);
    });

    it('keeps Submit disabled while a field is cleared during editing', async () => {
      const wrapper = mountItem();
      await editButton(wrapper).trigger('click');

      await wrapper.find('textarea').setValue('');

      expect(wrapper.find('button[type="submit"]').element.disabled).toBe(true);
    });

    it('shows a duplicate-name error next to the field and stays open', async () => {
      const message = 'A task with this name already exists in this list';
      const saveChanges = vi
        .fn()
        .mockRejectedValue(new ApiError(409, 'DUPLICATE_NAME', message, { name: message }));
      const wrapper = mountItem({}, saveChanges);
      await editButton(wrapper).trigger('click');
      await wrapper.find('input[type="text"]').setValue('Buy bread');

      await wrapper.find('form').trigger('submit');
      await flushPromises();

      expect(wrapper.find('[role="alert"]').text()).toBe(message);
      expect(wrapper.find('form').exists()).toBe(true);
      expect(wrapper.find('input[type="text"]').element.value).toBe('Buy bread');
      expect(wrapper.emitted('updated')).toBeUndefined();
    });

    it('disables Edit for a completed task', () => {
      expect(editButton(mountItem({ completed: true })).element.disabled).toBe(true);
    });

    it('moves focus into the form on Edit and back to Edit on Cancel', async () => {
      const wrapper = mount(TaskItem, {
        props: { task: milk, saveChanges: vi.fn() },
        attachTo: document.body,
      });

      await editButton(wrapper).trigger('click');
      await flushPromises();
      expect(document.activeElement).toBe(wrapper.find('input[type="text"]').element);

      await wrapper.findAll('button').find((b) => b.text() === 'Cancel').trigger('click');
      await flushPromises();
      expect(document.activeElement).toBe(editButton(wrapper).element);
      wrapper.unmount();
    });

    it('moves focus back to Edit after saving', async () => {
      const wrapper = mount(TaskItem, {
        props: { task: milk, saveChanges: vi.fn().mockResolvedValue(milk) },
        attachTo: document.body,
      });

      await editButton(wrapper).trigger('click');
      await wrapper.find('form').trigger('submit');
      await flushPromises();

      expect(document.activeElement).toBe(editButton(wrapper).element);
      wrapper.unmount();
    });

    it('ticking the checkbox while editing closes the form', async () => {
      const wrapper = mountItem();
      await editButton(wrapper).trigger('click');

      await wrapper.find('input[type="checkbox"]').setValue(true);

      expect(wrapper.find('form').exists()).toBe(false);
      expect(wrapper.emitted('toggle')[0]).toEqual([true]);
    });
  });
});
