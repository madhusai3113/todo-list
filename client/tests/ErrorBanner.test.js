import { describe, it, expect } from 'vitest';
import { mount } from '@vue/test-utils';
import ErrorBanner from '../src/components/ErrorBanner.vue';

describe('ErrorBanner', () => {
  it('shows the message as an alert', () => {
    const wrapper = mount(ErrorBanner, { props: { message: 'Could not load your lists.' } });

    expect(wrapper.attributes('role')).toBe('alert');
    expect(wrapper.text()).toContain('Could not load your lists.');
  });

  it('emits dismiss when Dismiss is clicked', async () => {
    const wrapper = mount(ErrorBanner, { props: { message: 'Oops' } });

    await wrapper.find('button').trigger('click');

    expect(wrapper.emitted('dismiss')).toHaveLength(1);
  });
});
