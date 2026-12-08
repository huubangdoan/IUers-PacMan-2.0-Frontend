import { useState } from 'react';
import blinky from '../assets/Default Skin/ghosts/blinky.webp';
import clyde from '../assets/Default Skin/ghosts/clyde.webp';
import inky from '../assets/Default Skin/ghosts/inky.webp';
import pinky from '../assets/Default Skin/ghosts/pinky.webp';
import pacman from '../assets/Default Skin/right/1.webp';
import { DEFAULT_GAME_MODE } from '../game/data/modes';
import './GameMenu.css';

export default function GameMenu({
  onLogout,
  setCurrentPage,
  selectedModeName,
}) {
  const [panel, setPanel] = useState('menu');

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    onLogout();
    setCurrentPage('home');
  };

  return (
    <section className="game-menu-page" aria-labelledby="game-menu-title">
      <div className="game-menu-card">
        <div className="game-menu-eyebrow">WELCOME TO THE MULTIVERSE</div>
        <h1 id="game-menu-title" className="game-menu-title">
          IUers&apos; <span>Pac-Man</span>
        </h1>
        <div className="game-menu-characters" aria-hidden="true">
          {[pacman, blinky, pinky, inky, clyde].map((img, index) => (
            <img key={index} src={img} alt="" />
          ))}
        </div>

        {panel === 'menu' && (
          <>
            <p className="game-menu-current-map">
              CURRENT MAP: {selectedModeName ?? DEFAULT_GAME_MODE.name}
            </p>
            <div className="game-menu-actions">
              <button className="game-menu-primary" onClick={() => setCurrentPage('game')}>
                START GAME
              </button>
              <button onClick={() => setCurrentPage('map-select')}>MAP SELECT</button>
              <button onClick={() => setCurrentPage('gacha')}>GACHA &amp; SKINS</button>
              <button onClick={() => setPanel('instructions')}>HOW TO PLAY</button>
            </div>
          </>
        )}

        {panel === 'instructions' && (
          <div className="game-menu-panel">
            <h2>HOW TO PLAY</h2>
            <p>Use the arrow keys or WASD to move Pac-Man, collect dots, and avoid ghosts.</p>
            <button onClick={() => setPanel('menu')}>BACK TO MENU</button>
          </div>
        )}

        <button className="game-menu-signout" onClick={handleLogout}>
          LOG OUT
        </button>
      </div>
    </section>
  );
}