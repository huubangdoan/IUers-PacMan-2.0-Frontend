import { useEffect, useState } from 'react';
import { FRUIT_CATALOG, normalizeFruitType } from '../../game/features/fruitCatalog';
import { FRUIT_SPRITE_URLS } from '../../game/assets/fruitSprites';
import './FruitEffects.css';

// Expects server absolute expiresAt timestamps; does not create gameplay effects.
export default function FruitEffects({ effects = [], serverOffsetMs = 0 }) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 250);
    return () => window.clearInterval(timer);
  }, []);
  const visible = [...new Set((Array.isArray(effects) ? effects : []).flatMap((effect) => {
    const fruitType = normalizeFruitType(effect?.fruitType ?? effect?.type);
    const expiry = Date.parse(effect?.expiresAt ?? '');
    return fruitType && Number.isFinite(expiry) && expiry - now - serverOffsetMs > 0
      ? [fruitType]
      : [];
  }))];
  if (!visible.length) return null;

  return <div className="fruit-effects" role="list" aria-label="Active fruit effects">
    {visible.map((fruitType) => {
      const fruit = FRUIT_CATALOG[fruitType];
      return <span className="fruit-effects__icon" role="listitem" key={fruitType}>
        <img src={FRUIT_SPRITE_URLS[fruit.spriteKey]} alt={fruit.label} />
      </span>;
    })}
  </div>;
}
