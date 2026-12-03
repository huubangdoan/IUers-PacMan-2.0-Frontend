import GameCanvas from '../components/game/GameCanvas';
import { DEFAULT_GAME_MODE, getGameMode } from '../game/data/modes';
function GamePage({ onBack, modeId }) {
  const gameMode = modeId ? getGameMode(modeId) : DEFAULT_GAME_MODE;
  return (
    <main className="game-page">
      <GameCanvas tileSize={32} onBack={onBack} gameMode={gameMode}/>
    </main>
  );
}

export default GamePage;
