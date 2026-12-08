import { DEFAULT_GAME_MODE } from '../game/data/modes';
import GameCanvas from '../components/game/GameCanvas';

function GamePage({ onBack, gameMode = DEFAULT_GAME_MODE }) {
  return (
    <main className="game-page">
      <GameCanvas tileSize={32} onBack={onBack} gameMode={gameMode} />
    </main>
  );
}

export default GamePage;
