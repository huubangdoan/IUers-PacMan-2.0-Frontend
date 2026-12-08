
import { GAME_MODES } from '../game/data/modes';
import './MapSelectPage.css';

export default function MapSelectPage({
  selectedModeId,
  onSelectMode,
  setCurrentPage,
}) {
  const modes = Object.values(GAME_MODES);

  const handleSelect = (modeId) => {
    onSelectMode(modeId);
    setCurrentPage('game-menu');
  };

  return (
    <section className="map-select-page">
      <div className="map-select-container">
        <h1>SELECT YOUR MAP</h1>
        <p className="map-select-description">
          Choose your maze before starting the game.
        </p>

        <div className="map-select-grid">
          {modes.map((mode) => (
            <div
              className={`map-select-card ${
                selectedModeId === mode.id ? 'selected' : ''
              }`}
              key={mode.id}
            >
              <div className="map-select-icon">◈</div>

              <h2>{mode.name}</h2>

              <button
                type="button"
                aria-pressed={selectedModeId === mode.id}
                onClick={() => handleSelect(mode.id)}
              >
                {selectedModeId === mode.id
                  ? 'SELECTED'
                  : 'SELECT MAP'}
              </button>
            </div>
          ))}
        </div>

        <button
          type="button"
          className="map-select-back"
          onClick={() => setCurrentPage('game-menu')}
        >
          ← BACK TO GAME MENU
        </button>
      </div>
    </section>
  );
}
