import assert from 'node:assert/strict';
import test from 'node:test';
import { createServer } from 'vite';

test('extractSelectedSkinId reads selected skin across supported inventory shapes', async () => {
  const server = await createServer({
    appType: 'custom',
    logLevel: 'silent',
    server: { middlewareMode: true },
  });

  try {
    const { extractSelectedSkinId } = await server.ssrLoadModule('/src/services/gachaApi.js');
    assert.equal(extractSelectedSkinId({ selectedSkinId: 'thanos' }), 'thanos');
    assert.equal(extractSelectedSkinId({ data: { selectedSkinId: 'batman' } }), 'batman');
    assert.equal(extractSelectedSkinId({ selectedSkin: { id: 'joker' } }), 'joker');
    assert.equal(extractSelectedSkinId({ selected: 'fire' }), 'fire');
    assert.equal(extractSelectedSkinId({}), null);
    assert.equal(extractSelectedSkinId(null), null);
  } finally {
    await server.close();
  }
});
