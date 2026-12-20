import assert from 'node:assert/strict';
import test from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createServer } from 'vite';

test('shows only icons for fruit effects that are still active', async () => {
  const server = await createServer({
    appType: 'custom',
    logLevel: 'silent',
    server: { middlewareMode: true },
  });

  try {
    const { default: FruitEffects } = await server.ssrLoadModule('/src/components/game/FruitEffects.jsx');
    const markup = renderToStaticMarkup(createElement(FruitEffects, {
      effects: [
        { id: 'active-apple', fruitType: 'apple', expiresAt: new Date(Date.now() + 60_000).toISOString() },
        { id: 'expired-chilli', fruitType: 'chilli', expiresAt: new Date(Date.now() - 60_000).toISOString() },
      ],
    }));

    assert.match(markup, /<img[^>]+alt="Apple"/);
    assert.doesNotMatch(markup, /<strong>|60s|Chilli/);
  } finally {
    await server.close();
  }
});

test('renders no icon or placeholder when no fruit effect is active', async () => {
  const server = await createServer({
    appType: 'custom',
    logLevel: 'silent',
    server: { middlewareMode: true },
  });

  try {
    const { default: FruitEffects } = await server.ssrLoadModule('/src/components/game/FruitEffects.jsx');
    const markup = renderToStaticMarkup(createElement(FruitEffects, { effects: [] }));

    assert.equal(markup, '');
  } finally {
    await server.close();
  }
});

test('applies the server clock offset when checking effect expiry', async () => {
  const server = await createServer({
    appType: 'custom',
    logLevel: 'silent',
    server: { middlewareMode: true },
  });

  try {
    const { default: FruitEffects } = await server.ssrLoadModule('/src/components/game/FruitEffects.jsx');
    const markup = renderToStaticMarkup(createElement(FruitEffects, {
      effects: [{ fruitType: 'apple', expiresAt: new Date(Date.now() + 60_000).toISOString() }],
      serverOffsetMs: 120_000,
    }));

    assert.equal(markup, '');
  } finally {
    await server.close();
  }
});
