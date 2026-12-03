import { useEffect, useState } from 'react';
import { FRUIT_CATALOG, normalizeFruitType } from '../game/fruitCatalog';
import './FruitEffects.css';

// Expects server absolute expiresAt timestamps; does not create gameplay effects.
export default function FruitEffects({ effects = [], serverOffsetMs = 0 }) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 250);
    return () => window.clearInterval(timer);
  }, []);
  const visible = (Array.isArray(effects) ? effects : []).flatMap((effect) => {
    const fruitType = normalizeFruitType(effect?.fruitType ?? effect?.type);
    const expiry = Date.parse(effect?.expiresAt ?? '');
    if (!fruitType || !Number.isFinite(expiry)) return [];
    const remaining = Math.ceil((expiry - now - serverOffsetMs) / 1000);
    return remaining > 0 ? [{ ...effect, fruitType, remaining }] : [];
  });
  if (!visible.length) return null;
  return <div className="fruit-effects" aria-label="Active fruit effects">
    {visible.map((effect, index) => <div className={`fruit-effects__pill fruit-effects__pill--${effect.fruitType}`} key={effect.id ?? `${effect.fruitType}-${index}`}>
      <strong>{FRUIT_CATALOG[effect.fruitType].label}</strong><span>{effect.remaining}s</span>
    </div>)}
  </div>;
}
