import { useMemo, useState } from 'react';
import FruitPreviewCanvas from '../components/FruitPreviewCanvas';
import FruitEffects from '../components/FruitEffects';
import { FRUIT_CATALOG } from '../game/fruitCatalog';

// PREVIEW ONLY. Positions and effect samples are not gameplay state.
// In production, pass real server snapshot to GameCanvas and FruitEffects.
const DEMO_FRUITS = [
  { fruitId: 'sample-apple', fruitType: 'apple', row: 4, col: 4 },
  { fruitId: 'sample-chilli', fruitType: 'chilli', row: 10, col: 8 },
  { fruitId: 'sample-watermelon', fruitType: 'watermelon', row: 16, col: 16 },
  { fruitId: 'sample-durian', fruitType: 'durian', row: 4, col: 15 },
  { fruitId: 'sample-kiwi', fruitType: 'kiwi', row: 12, col: 15 },
  { fruitId: 'sample-dragon', fruitType: 'dragonfruit', row: 16, col: 4 },
];

export default function FruitPreviewPage() {
  const [effects, setEffects] = useState([]);
  const fruits = useMemo(() => DEMO_FRUITS, []);
  function previewEffect(type) {
    const durationSec = { apple: 5, chilli: 9, watermelon: 3, durian: 5, kiwi: 15, dragonfruit: 5 }[type];
    // Preview-only timer. Durian is single-use in actual gameplay (no standard duration);
    // this 5-second visual sample does NOT define a server gameplay rule.
    setEffects((prev) => [
      ...prev.filter((e) => e.fruitType !== type),
      { id: `demo-${type}`, fruitType: type, expiresAt: new Date(Date.now() + durationSec * 1000).toISOString() },
    ]);
  }
  return (
    <section style={{ maxWidth: 850, margin: '110px auto 30px', padding: 16, color: '#fff', textAlign: 'center' }}>
      <h1 style={{ color: '#fdcb02' }}>Fruit UI — LOCAL PREVIEW ONLY</h1>
      <p>Only visual test data. No pickup, score, movement, or Backend calls are simulated.</p>
      <div style={{ overflowX: 'auto' }}><FruitPreviewCanvas fruits={fruits} tileSize={28} /></div>
      <div style={{ display:'flex', gap:10, flexWrap:'wrap', justifyContent:'center', marginTop:16 }}>
        {Object.entries(FRUIT_CATALOG).map(([type, data]) => (
          <button type="button" key={type} onClick={() => previewEffect(type)} style={{ padding:'10px 15px', borderRadius:8, cursor:'pointer' }}>
            Preview {data.label} (+{data.pointsInSpec} pts spec)
          </button>
        ))}
      </div>
      <FruitEffects effects={effects} />
    </section>
  );
}
