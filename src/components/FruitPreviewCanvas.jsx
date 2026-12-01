import { useEffect, useRef } from 'react';
import { MAP_1 } from '../game/data/map1';
import GameRenderer from '../game/rendering/GameRenderer';
import { loadSprites } from '../game/assets/sprites';
import { loadFruitSprites } from '../game/fruitSprites';

// Isolated UI preview. Does not connect to WebSocket or alter game engine.
const fixedActor = (row, col, direction = 'right', type = 'blinky') => ({
  direction, type, getRenderPosition: () => ({ row, col }),
});
export default function FruitPreviewCanvas({ fruits, tileSize = 26 }) {
  const canvasRef = useRef(null);
  useEffect(() => {
    let alive = true;
    const renderer = new GameRenderer(canvasRef.current, MAP_1, tileSize);
    Promise.all([loadSprites(), loadFruitSprites()]).then(([base, extra]) => {
      if (!alive) return;
      const sprites = { ...base, ...extra };
      renderer.initialize(sprites);
      renderer.draw({ sprites, pacman: fixedActor(10, 10), ghosts: [], timestamp: 0, fruits });
    }).catch(console.error);
    return () => { alive = false; };
  }, [fruits, tileSize]);
  return <canvas ref={canvasRef} style={{ maxWidth: '100%', height: 'auto' }} aria-label="Fruit preview map" />;
}
