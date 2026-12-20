import { DEFAULT_GAME_MODE } from '../../game/data/modes';
import GameCanvas from '../../components/game/GameCanvas';
import { useState } from 'react';
import GameEndScreen from '../../components/game/GameEndScreen';

function GamePage({ onBack, gameMode = DEFAULT_GAME_MODE, selectedSkinId, onSkinSelected }) {
  const [previewEnd, setPreviewEnd] = useState(null);

  const handleRetryPreview = () => {
    setPreviewEnd(null);
  };

  const handleMainMenuPreview = () => {
    window.location.assign('/game-menu');
  };

  return (
    <main className="game-page">
      <GameCanvas
        tileSize={32}
        onBack={onBack}
        gameMode={gameMode}
        selectedSkinId={selectedSkinId}
        onSkinSelected={onSkinSelected}
      />
      {/* Chỉ dùng để test UI trong môi trường development */}
      {import.meta.env.DEV && (
        <div className="game-dev-controls">
          <button type="button" className="game-dev-control" onClick={() => setPreviewEnd('win')}>
            TEST WIN
          </button>
          <button type="button" className="game-dev-control" onClick={() => setPreviewEnd('lose')}>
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