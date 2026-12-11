import { DEFAULT_GAME_MODE } from '../game/data/modes';
import GameCanvas from '../components/game/GameCanvas';
import { useState } from 'react';
import GameEndScreen from '../components/game/GameEndScreen';

function GamePage({ onBack, gameMode = DEFAULT_GAME_MODE }) {
  return (
    <main className="game-page">
      <GameCanvas tileSize={32} onBack={onBack} gameMode={gameMode} />
      
{/* Chỉ dùng để test UI trong môi trường development */}
{import.meta.env.DEV && (
  <div
    style={{
      position: 'fixed',
      left: 12,
      bottom: 12,
      zIndex: 1100,
      display: 'flex',
      gap: 8,
    }}
  >
    <button
      type="button"
      onClick={() => setPreviewEnd('win')}
    >
      TEST WIN
    </button>

    <button
      type="button"
      onClick={() => setPreviewEnd('lose')}
    >
      TEST LOSE
    </button>
  </div>
)}

{previewEnd && (
  <GameEndScreen
    outcome={previewEnd}
    onRetry={handleRetryPreview}
    onMainMenu={handleMainMenuPreview}
  />
)}

    </main>
  );
}

export default GamePage;
const [previewEnd, setPreviewEnd] = useState(null);

const handleRetryPreview = () => {
  setPreviewEnd(null);
};

const handleMainMenuPreview = () => {
  window.location.assign('/game-menu');
};