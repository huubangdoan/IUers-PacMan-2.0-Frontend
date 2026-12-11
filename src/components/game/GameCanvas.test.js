import assert from 'node:assert/strict';
import test from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createServer } from 'vite';

test('shows lifetime score and active effects in the HUD without the fruit bank panel', async () => {
  const server = await createServer({
    appType: 'custom',
    logLevel: 'silent',
    server: { middlewareMode: true },
  });

  try {
    const { default: GameCanvas } = await server.ssrLoadModule('/src/components/game/GameCanvas.jsx');
    const markup = renderToStaticMarkup(createElement(GameCanvas));
    const hudStart = markup.indexOf('class="game-hud"');
    const boardStart = markup.indexOf('class="game-board-frame"');
    assert.ok(hudStart >= 0 && boardStart > hudStart);
    const hud = markup.slice(hudStart, boardStart);

    assert.match(hud, /ALL-TIME SCORE/);
    assert.match(hud, /aria-label="Active effects"/);
    assert.doesNotMatch(markup, /COLLECTED FRUIT|Fruit Bank|game-side-panel/);
  } finally {
    await server.close();
  }
});
