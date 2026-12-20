import assert from 'node:assert/strict';
import test from 'node:test';
import { createServer } from 'vite';

test('the app can import its routes without calling hooks at module scope', async () => {
  const server = await createServer({
    appType: 'custom',
    logLevel: 'silent',
    server: { middlewareMode: true },
  });

  try {
    await assert.doesNotReject(() => server.ssrLoadModule('/src/App.jsx'));
  } finally {
    await server.close();
  }
});
