const browserGlobals = Object.fromEntries(
  [
    'alert',
    'cancelAnimationFrame',
    'clearInterval',
    'clearTimeout',
    'console',
    'crypto',
    'document',
    'Image',
    'localStorage',
    'setInterval',
    'setTimeout',
    'WebSocket',
    'window',
  ].map((name) => [name, 'readonly']),
);

export default [
  {
    files: ['**/*.{js,jsx}'],
    ignores: ['dist/**', 'node_modules/**'],
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
      parserOptions: { ecmaFeatures: { jsx: true } },
      globals: browserGlobals,
    },
    rules: { 'no-undef': 'error' },
  },
];
