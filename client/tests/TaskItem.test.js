import { describe, it, expect } from 'vitest';
import { mount } from '@vue/test-utils';
import TaskItem from '../src/components/TaskItem.vue';

function mountItem(overrides = {}) {
  const task = {
    id: '1',
    name: 'Buy milk',
    description: 'Two litres',
    dueDate: '2999-12-31',
    priority: 'High',
    completed: false,
    ...overrides,
  };
  return mount(TaskItem, { props: { task } });
}

describe('TaskItem', () => {
  it('shows the name, description, due date and priority', () => {
    const text = mountItem().text();

    expect(text).toContain('Buy milk');
    expect(text).toContain('Two litres');
    expect(text).toContain('Due 2999-12-31');
    expect(text).toContain('High priority');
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
});
