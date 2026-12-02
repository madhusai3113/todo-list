import js from '@eslint/js';
import globals from 'globals';

export default [
  { ignores: ['**/node_modules/', '**/dist/', '**/coverage/'] },
  js.configs.recommended,
  {
    files: ['**/*.js'],
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
      globals: globals.node,
    },
    rules: {
      // A leading _ marks an argument that must exist but is not used,
      // such as next in an Express error handler.
      'no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
    },
  },
];
