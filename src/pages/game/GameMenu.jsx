import { useState } from 'react';
import blinky from '../../assets/Default Skin/ghosts/blinky.webp';
import clyde from '../../assets/Default Skin/ghosts/clyde.webp';
import inky from '../../assets/Default Skin/ghosts/inky.webp';
import pinky from '../../assets/Default Skin/ghosts/pinky.webp';
import pacman from '../../assets/Default Skin/right/1.webp';
import startImg from '../../assets/Menu Graphics/start.webp';
import gachaImg from '../../assets/Menu Graphics/gacha.webp';
import skinImg from '../../assets/Menu Graphics/skin.webp';
import helpImg from '../../assets/Menu Graphics/help.webp';
import { DEFAULT_GAME_MODE } from '../../game/data/modes';
import UiverseButton from '../../components/common/UiverseButton';
import './GameMenu.css';

export default function GameMenu({
  setCurrentPage,
  selectedModeName,
}) {
  const [panel, setPanel] = useState('menu');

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
              <button
                type="button"
                className="game-menu-image-button"
                onClick={() => setCurrentPage('map-select')}
                aria-label="Start Game"
              >
                <img src={startImg} alt="" />
              </button>
              <button
                type="button"
                className="game-menu-image-button"
                onClick={() => setCurrentPage('gacha')}
                aria-label="Gacha"
              >
                <img src={gachaImg} alt="" />
              </button>
              <button
                type="button"
                className="game-menu-image-button"
                onClick={() => setCurrentPage('skins')}
                aria-label="My Skins"
              >
                <img src={skinImg} alt="" />
              </button>
              <button
                type="button"
                className="game-menu-image-button"
                onClick={() => setPanel('instructions')}
                aria-label="How to Play"
              >
                <img src={helpImg} alt="" />
              </button>
            </div>

          </>
        )}

        {panel === 'instructions' && (
          <div className="game-menu-panel">
            <h2>HOW TO PLAY</h2>
            <p>Use the arrow keys or WASD to move Pac-Man, collect dots, and avoid ghosts.</p>
            <UiverseButton onClick={() => setPanel('menu')}>BACK TO MENU</UiverseButton>
          </div>
        )}
      </div>
    </section>
  );
}