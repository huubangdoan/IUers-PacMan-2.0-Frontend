import GameCanvas from '../components/game/GameCanvas';

function GamePage({ onBack, gameMode }) {
  return (
    <main className="game-page">
      <GameCanvas tileSize={32} onBack={onBack} gameMode={gameMode} />
    </main>
  );
}

export default GamePage;
