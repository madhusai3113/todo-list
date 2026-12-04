import js from '@eslint/js';
import pluginVue from 'eslint-plugin-vue';
import globals from 'globals';

export default [
  { ignores: ['**/node_modules/', '**/dist/', '**/coverage/'] },
  js.configs.recommended,
  ...pluginVue.configs['flat/recommended'],
  {
    files: ['**/*.{js,vue}'],
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
    },
    rules: {
      // A leading _ marks an argument that must exist but is not used,
      // such as next in an Express error handler.
      'no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
    },
  },
  {
    files: ['server/**/*.js', '*.js'],
    languageOptions: { globals: globals.node },
  },
  {
    files: ['client/**/*.{js,vue}'],
    languageOptions: { globals: globals.browser },
  },
  {
    // Client tests run in Node through Vitest, with a fake browser.
    files: ['client/tests/**/*.js'],
    languageOptions: { globals: { ...globals.browser, ...globals.node } },
  },
];
