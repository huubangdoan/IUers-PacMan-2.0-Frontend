import { useEffect, useRef, useState } from 'react';
import { DEFAULT_GAME_MODE } from '../../game/data/modes';
import PacmanGame from '../../game/engine/PacmanGame';
import { extractSelectedSkinId, getSkinInventory } from '../../services/gachaApi';
import { fetchLeaderboard } from '../../services/leaderboardApi';
import { normalizeTotalScore } from '../../services/scoreData';
import UiverseButton from '../common/UiverseButton';
import FruitEffects from './FruitEffects';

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

function GameCanvas({
  tileSize = 32,
  onBack,
  mapDefinition,
  gameMode = DEFAULT_GAME_MODE,
  selectedSkinId,
  onSkinSelected,
}) {
  const canvasRef = useRef(null);
  const gameRef = useRef(null);
  const gameOverRef = useRef(null);
  const onBackRef = useRef(onBack);
  const onSkinSelectedRef = useRef(onSkinSelected);
  const selectedSkinIdRef = useRef(selectedSkinId);
  const pendingBackRef = useRef(false);
  const [connection, setConnection] = useState('Đang kết nối máy chủ…');
  const [isConnected, setIsConnected] = useState(false);
  const [score, setScore] = useState(0);
  const [bestScore, setBestScore] = useState(null);
  const [gameMessage, setGameMessage] = useState('');
  const [fruitEffects, setFruitEffects] = useState([]);
  const [fruitEffectOffset, setFruitEffectOffset] = useState(0);
  const [gameResult, setGameResult] = useState(null);
  const [lives, setLives] = useState(3);      // MỚI
  const [seconds, setSeconds] = useState(0);  // MỚI
  const [outcome, setOutcome] = useState(null);   // 'win' | 'lose' | null
const [attempt, setAttempt] = useState(0);      // tăng lên để chơi lại
  const [leaderboard, setLeaderboard] = useState({ status: 'loading', entries: [], error: '' });
  const [leaderboardRevision, setLeaderboardRevision] = useState(0);
  const [lifetimeScore, setLifetimeScore] = useState({ status: 'loading', value: null, error: '' });
  const [inventoryRevision, setInventoryRevision] = useState(0);


  onBackRef.current = onBack;
  onSkinSelectedRef.current = onSkinSelected;
  selectedSkinIdRef.current = selectedSkinId;

  // MỚI: đếm giờ khi đang chơi, dừng khi có kết quả
  useEffect(() => {
    if (!isConnected || gameResult || outcome) return undefined;
    const id = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [isConnected, gameResult, outcome]);

  useEffect(() => {
    if (gameResult?.kind === 'success') {
      setLeaderboardRevision((revision) => revision + 1);
      setInventoryRevision((revision) => revision + 1);
    }
  }, [gameResult]);

  useEffect(() => {
    const controller = new window.AbortController();
    setLeaderboard({ status: 'loading', entries: [], error: '' });

    fetchLeaderboard(gameMode.mapId, gameMode.id, controller.signal)
      .then((entries) => {
        setLeaderboard({ status: 'ready', entries, error: '' });
      })
      .catch((error) => {
        if (controller.signal.aborted) return;
        setLeaderboard({
          status: 'error',
          entries: [],
          error: error.message || 'Could not load the leaderboard.',
        });
      });

    return () => controller.abort();
  }, [gameMode.id, gameMode.mapId, leaderboardRevision]);

  useEffect(() => {
    const controller = new window.AbortController();
    setLifetimeScore({ status: 'loading', value: null, error: '' });

    getSkinInventory(controller.signal)
      .then((inventory) => {
        if (controller.signal.aborted) return;
        const syncedSkinId = extractSelectedSkinId(inventory);
        if (syncedSkinId) onSkinSelectedRef.current?.(syncedSkinId);
        setLifetimeScore({
          status: 'ready',
          value: normalizeTotalScore(inventory),
          error: '',
        });
      })
      .catch((error) => {
        if (controller.signal.aborted) return;
        setLifetimeScore({
          status: 'error',
          value: null,
          error: error.message || 'Could not load lifetime score.',
        });
      });

    return () => controller.abort();
  }, [inventoryRevision]);

  const handleBack = () => {
    if (!isConnected) {
      onBackRef.current?.();
      return;
    }
    pendingBackRef.current = true;
    gameRef.current?.finish();
  };

  const isResultVisible = Boolean(outcome) || gameResult?.kind === 'success';

  useEffect(() => {
    if (!isResultVisible) return;
    gameOverRef.current?.focus();
  }, [isResultVisible]);

  useEffect(() => {
     setLives(3);     // MỚI: reset khi tạo game mới
     setSeconds(0);   // MỚI
     setOutcome(null);
     setGameResult(null);
     setFruitEffects([]);
     setFruitEffectOffset(0);
    const game = new PacmanGame(canvasRef.current, {
      tileSize,
      socketUrl: getWebSocketUrl(),
      mapDefinition,
      gameMode,
      playerSkinId: selectedSkinIdRef.current,
      onConnection: setConnection,
      onConnected: setIsConnected,
      onScore: setScore,
      onBestScore: setBestScore,
      onLives: setLives,   // MỚI
      onGameOver : setOutcome,
      onMessage: setGameMessage,
      onFruitEffects: (effects, offset) => {
        setFruitEffects(effects);
        setFruitEffectOffset(offset ?? 0);
      },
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

  useEffect(() => {
    gameRef.current?.setPlayerSkin(selectedSkinId);
  }, [selectedSkinId]);

  return (
    <section className="game-shell" aria-label="Trò chơi IUers Pacman">
      <div className="game-hud">
        <UiverseButton type="button" className="game-back-button" onClick={handleBack}>← BACK</UiverseButton>
        <div className="game-hud__metrics" role="group" aria-label="Game statistics">
          <span className="game-hud__metric">
            <span className="game-hud__metric-label">Score</span>
            <strong>{score}</strong>
          </span>
          <span className="game-hud__metric">
            <span className="game-hud__metric-label">Lives</span>
            <strong>{'❤'.repeat(Math.max(lives, 0))}</strong>
          </span>
          <span className="game-hud__metric game-hud__metric--time">
            <span className="game-hud__metric-label">Time</span>
            <strong>{formatTime(seconds)}</strong>
          </span>
          <span className="game-hud__metric game-hud__metric--best">
            <span className="game-hud__metric-label">Best Score</span>
            <strong>{bestScore ?? '—'}</strong>
          </span>
          <span className="game-hud__metric game-hud__metric--all-time" aria-label="All-time score">
            <span className="game-hud__metric-label">ALL-TIME SCORE</span>
            <strong>
              {lifetimeScore.status === 'ready'
                ? lifetimeScore.value.toLocaleString()
                : '—'}
            </strong>
            {lifetimeScore.status === 'error' && (
              <span className="game-hud__metric-error" role="status">Lifetime score unavailable.</span>
            )}
          </span>
          <div className="game-hud__active-effects" role="group" aria-label="Active effects">
            <FruitEffects effects={fruitEffects} serverOffsetMs={fruitEffectOffset} />
          </div>
        </div>
        <UiverseButton
          type="button"
          className="game-save-button"
          disabled={!isConnected}
          onClick={() => gameRef.current?.finish()}
        >
          End & Save
        </UiverseButton>
      </div>
      <div className="game-board-frame">
        <canvas ref={canvasRef} className="game-canvas" />
      </div>
      {isResultVisible && (
        <div ref={gameOverRef} tabIndex="-1" className={`game-over${outcome ? ` game-over--${outcome}` : ''}`} role="dialog" aria-modal="true" aria-live="assertive" aria-labelledby="game-over-title">
          <h2 id="game-over-title">
            {outcome === 'lose' ? 'YOU LOSE!' : outcome === 'win' ? 'YOU WIN!' : 'GAME ENDED'}
          </h2>
          <p>Score: <strong>{score.toLocaleString()}</strong> · Time: <strong>{formatTime(seconds)}</strong></p>
          <p>
            Lifetime points:{' '}
            <strong>
              {lifetimeScore.status === 'ready'
                ? lifetimeScore.value.toLocaleString()
                : '—'}
            </strong>
          </p>
          {gameResult?.kind === 'error' && <p role="alert">{gameResult.text}</p>}
          {lifetimeScore.status === 'error' && (
            <p role="status">Lifetime points unavailable: {lifetimeScore.error}</p>
          )}
          <section className="game-over__leaderboard" aria-labelledby="game-over-leaderboard-title">
            <h3 id="game-over-leaderboard-title">TOP SCORES</h3>
            {leaderboard.status === 'loading' && <p role="status">Loading scores…</p>}
            {leaderboard.status === 'error' && <p role="alert">{leaderboard.error}</p>}
            {leaderboard.status === 'ready' && leaderboard.entries.length === 0 && (
              <p className="game-over__empty">No scores yet.</p>
            )}
            {leaderboard.status === 'ready' && leaderboard.entries.length > 0 && (
              <ol className="game-leaderboard__list">
                {leaderboard.entries.map((entry) => (
                  <li key={entry.rank}>
                    <span className="game-leaderboard__rank">#{entry.rank}</span>
                    <span className="game-leaderboard__name">{entry.displayName}</span>
                    <strong className="game-leaderboard__score">{entry.score.toLocaleString()}</strong>
                  </li>
                ))}
              </ol>
            )}
          </section>
          <div className="game-over__actions">
            {outcome && (
              <UiverseButton type="button" onClick={() => setAttempt((a) => a + 1)}>TRY AGAIN</UiverseButton>
            )}
            <UiverseButton type="button" onClick={() => onBackRef.current?.()}>MAIN MENU</UiverseButton>
          </div>
        </div>
      )}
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
