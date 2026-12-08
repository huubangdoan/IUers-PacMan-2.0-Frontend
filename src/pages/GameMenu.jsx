import { useState } from 'react';
import pacman from '../assets/Default Skin/right/1.webp';
import blinky from '../assets/Default Skin/ghosts/blinky.webp';
import pinky from '../assets/Default Skin/ghosts/pinky.webp';
import inky from '../assets/Default Skin/ghosts/inky.webp';
import clyde from '../assets/Default Skin/ghosts/clyde.webp';
import { DEFAULT_GAME_MODE, GAME_MODES } from '../game/data/modes';
import './GameMenu.css';

export default function GameMenu({
  setCurrentPage,
  selectedModeId = DEFAULT_GAME_MODE.id,
  selectedModeName,
  onSelectMode,
}) {
  const [panel, setPanel] = useState('menu');
  const modeList = Object.values(GAME_MODES);
  const activeMode = GAME_MODES[selectedModeId] ?? DEFAULT_GAME_MODE;

  const handleModeChange = (event) => {
    onSelectMode?.(event.target.value);
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setCurrentPage('home');
  };

  return (
    <section className="game-menu-page" aria-labelledby="game-menu-title">
      <div className="game-menu-card">
        <div className="game-menu-eyebrow">WELCOME TO THE MULTIVERSE</div>
        <h1 id="game-menu-title" className="game-menu-title">IUers&apos; <span>Pac-Man</span></h1>
        <div className="game-menu-characters" aria-hidden="true">
          {[pacman, blinky, pinky, inky, clyde].map((img, index) => (
            <img key={index} src={img} alt="" />
          ))}
        </div>

        {panel === 'menu' && (
          <>
            <p className="game-menu-current-map">
              CURRENT MAP: {selectedModeName ?? activeMode.name}
            </p>
            <div className="game-menu-mode-group">
              <label htmlFor="game-mode-select" className="game-menu-mode-label">
                GAME MODE / MAP
              </label>
              <select
                id="game-mode-select"
                className="game-menu-mode-select"
                value={activeMode.id}
                onChange={handleModeChange}
              >
                {modeList.map((mode) => (
                  <option key={mode.id} value={mode.id}>
                    {mode.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="game-menu-actions">
              <button className="game-menu-primary" onClick={() => setCurrentPage('game')}>
                START GAME
              </button>
              <button onClick={() => setCurrentPage('map-select')}>MAP SELECT</button>
              <button onClick={() => setCurrentPage('gacha')}>GACHA &amp; SKINS</button>
              <button onClick={() => setPanel('instructions')}>HOW TO PLAY</button>
              <button onClick={() => setCurrentPage('home')}>BACK TO HOME</button>
            </div>
          </>
        )}

        {panel === 'instructions' && (
          <div className="game-menu-panel">
            <h2>HOW TO PLAY</h2>
            <p>Use the arrow keys to move Pac-Man, collect dots, and avoid ghosts.</p>
            <p>These are introductory instructions; final controls and rules will be updated when gameplay is integrated.</p>
            <button onClick={() => setPanel('menu')}>BACK TO MENU</button>
          </div>
        )}

        <button className="game-menu-signout" onClick={handleLogout}>LOG OUT</button>
      </div>
    </section>
  );
}
