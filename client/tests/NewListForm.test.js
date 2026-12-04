import { describe, it, expect, vi, beforeEach } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import NewListForm from '../src/components/NewListForm.vue';
import { ApiError, createList } from '../src/api/api.js';

// Keep the real ApiError, replace the network call.
vi.mock('../src/api/api.js', async (importOriginal) => ({
  ...(await importOriginal()),
  createList: vi.fn(),
}));

beforeEach(() => {
  createList.mockReset();
});

describe('NewListForm', () => {
  it('keeps Create disabled until the name has text', async () => {
    const wrapper = mount(NewListForm);
    const button = wrapper.find('button');

    expect(button.element.disabled).toBe(true);

    await wrapper.find('input').setValue('   ');
    expect(button.element.disabled).toBe(true);

    await wrapper.find('input').setValue('Groceries');
    expect(button.element.disabled).toBe(false);
  });

  it('creates the list, emits it and clears the input', async () => {
    const list = { id: '1', name: 'Groceries' };
    createList.mockResolvedValue(list);
    const wrapper = mount(NewListForm);

    await wrapper.find('input').setValue('  Groceries ');
    await wrapper.find('form').trigger('submit');
    await flushPromises();

    expect(createList).toHaveBeenCalledWith('Groceries');
    expect(wrapper.emitted('created')[0][0]).toEqual(list);
    expect(wrapper.find('input').element.value).toBe('');
  });

  it("shows the server's duplicate-name message next to the field", async () => {
    const message = 'A list with this name already exists';
    createList.mockRejectedValue(new ApiError(409, 'DUPLICATE_NAME', message, { name: message }));
    const wrapper = mount(NewListForm);

    await wrapper.find('input').setValue('Groceries');
    await wrapper.find('form').trigger('submit');
    await flushPromises();

    expect(wrapper.find('[role="alert"]').text()).toBe(message);
    expect(wrapper.find('input').attributes('aria-invalid')).toBe('true');
    expect(wrapper.emitted('created')).toBeUndefined();
    // The typed name stays, so the user can fix it.
    expect(wrapper.find('input').element.value).toBe('Groceries');
  });

  it('clears the error as soon as the user types', async () => {
    createList.mockRejectedValue(new ApiError(409, 'DUPLICATE_NAME', 'Taken', { name: 'Taken' }));
    const wrapper = mount(NewListForm);
    await wrapper.find('input').setValue('Groceries');
    await wrapper.find('form').trigger('submit');
    await flushPromises();

    await wrapper.find('input').setValue('Groceries 2');

    expect(wrapper.find('[role="alert"]').exists()).toBe(false);
  });

  it('shows a general message when the error is not about the name', async () => {
    createList.mockRejectedValue(new ApiError(0, 'NETWORK_ERROR', 'Could not reach the server.'));
    const wrapper = mount(NewListForm);

    await wrapper.find('input').setValue('Groceries');
    await wrapper.find('form').trigger('submit');
    await flushPromises();

    expect(wrapper.find('[role="alert"]').text()).toBe('Could not reach the server.');
  });
});
