import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    // Creates and migrates the test database once, before any test file runs.
    globalSetup: './tests/globalSetup.js',
    // The API test files share one test database, so they run one at a time.
    fileParallelism: false,
  },
});
