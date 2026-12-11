import { useEffect, useRef, useState } from 'react';
import { DEFAULT_GAME_MODE } from '../../game/data/modes';
import PacmanGame from '../../game/engine/PacmanGame';
import FruitEffects from '../FruitEffects';

function getWebSocketUrl() {
  if (import.meta.env.VITE_WS_BASE_URL) return import.meta.env.VITE_WS_BASE_URL;

  if (!['localhost', '127.0.0.1'].includes(window.location.hostname)) {
    return 'wss://iuers-pacman-2-0-backend.onrender.com/ws/game';
  }

  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${protocol}//${window.location.host}/ws/game`;
}

const formatTime = (total) => {
  const m = String(Math.floor(total / 60)).padStart(2, '0');
  const s = String(total % 60).padStart(2, '0');
  return `${m}:${s}`;
};

function GameCanvas({ tileSize = 32, onBack, mapDefinition, gameMode = DEFAULT_GAME_MODE }) {
  const canvasRef = useRef(null);
  const gameRef = useRef(null);
  const onBackRef = useRef(onBack);
  const pendingBackRef = useRef(false);
  const [connection, setConnection] = useState('Đang kết nối máy chủ…');
  const [isConnected, setIsConnected] = useState(false);
  const [score, setScore] = useState(0);
  const [bestScore, setBestScore] = useState(null);
  const [gameMessage, setGameMessage] = useState('');
  const [fruitEffects, setFruitEffects] = useState([]);
  const [gameResult, setGameResult] = useState(null);
  const [lives, setLives] = useState(3);      // MỚI
  const [seconds, setSeconds] = useState(0);  // MỚI
  const [outcome, setOutcome] = useState(null);   // 'win' | 'lose' | null
const [attempt, setAttempt] = useState(0);      // tăng lên để chơi lại


  onBackRef.current = onBack;

  // MỚI: đếm giờ khi đang chơi, dừng khi có kết quả
  useEffect(() => {
    if (!isConnected || gameResult) return undefined;
    const id = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [isConnected, gameResult, outcome]);

  const handleBack = () => {
    if (!isConnected) {
      onBackRef.current?.();
      return;
    }
    pendingBackRef.current = true;
    gameRef.current?.finish();
  };

  useEffect(() => {
     setLives(3);     // MỚI: reset khi tạo game mới
     setSeconds(0);   // MỚI
     setOutcome(null);
     setGameResult(null);
    const game = new PacmanGame(canvasRef.current, {
      tileSize,
      socketUrl: getWebSocketUrl(),
      mapDefinition,
      gameMode,
      onConnection: setConnection,
      onConnected: setIsConnected,
      onScore: setScore,
      onBestScore: setBestScore,
      onLives: setLives,   // MỚI
      onGameOver : setOutcome,
      onMessage: setGameMessage,
      onFruitEffects: setFruitEffects,
      onGameResult: setGameResult,
      onSaved: () => {
        if (!pendingBackRef.current) return;
        pendingBackRef.current = false;
        onBackRef.current?.();
      },
      onSaveFailed: () => {
        pendingBackRef.current = false;
      },
    });
    gameRef.current = game;
    game.start();

    return () => {
      game.stop();
      gameRef.current = null;
    };
  }, [tileSize, mapDefinition, gameMode, attempt]);

  return (
    <section className="game-shell" aria-label="Trò chơi IUers Pacman">
      <div className="game-hud">
        <button type="button" className="game-back-button" onClick={handleBack}>← HOME</button>
        <span>Score: <strong>{score}</strong></span>
        <span>Lives: <strong>{'❤'.repeat(Math.max(lives, 0))}</strong></span>
        <span>Times: <strong>{formatTime(seconds)}</strong></span>
        {bestScore !== null && <span>Best score: <strong>{bestScore}</strong></span>}
        <span className="game-connection">{connection}</span>
        <button type="button" disabled={!isConnected} onClick={() => gameRef.current?.finish()}>
          End & Save
        </button>
      </div>
      <canvas ref={canvasRef} className="game-canvas" />
      {outcome && (
  <div className={`game-over game-over--${outcome}`} role="dialog" aria-live="assertive">
    <h2>{outcome === 'lose' ? 'YOU LOSE!!' : 'YOU WIN!'}</h2>
    <p>Điểm: <strong>{score}</strong> · Thời gian: <strong>{formatTime(seconds)}</strong></p>
    <button type="button" onClick={() => setAttempt((a) => a + 1)}>TRY AGAIN</button>
    <button type="button" onClick={() => onBackRef.current?.()}>MAIN MENU</button>
  </div>
)}
      <FruitEffects effects={fruitEffects} />
      {gameResult && (
        <p className={`game-result game-result--${gameResult.kind}`} role="status">
          {gameResult.text}
        </p>
      )}
      {!gameResult && gameMessage && <p className="game-message" role="status">{gameMessage}</p>}
    </section>
  );
}

export default GameCanvas;
