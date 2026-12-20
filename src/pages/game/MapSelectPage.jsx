
import { useEffect } from 'react';
import { loadSprites } from '../../game/assets/sprites';
import { loadFruitSprites } from '../../game/assets/fruitSprites';
import { GAME_MODES } from '../../game/data/modes';
import './MapSelectPage.css';

import backImg from '../../assets/Menu Graphics/back.webp';
import classicImg from '../../assets/Menu Graphics/map1.webp';
import chaoImg from '../../assets/Menu Graphics/map2.webp';
import invisibleImg from '../../assets/Menu Graphics/map3.webp';
import mixImg from '../../assets/Menu Graphics/endless.webp';

const MAP_OPTIONS = [
  { id: 'classic', label: 'Classic', image: classicImg },
  { id: 'chaotiles', label: 'Chao', image: chaoImg },
  { id: 'fog', label: 'Invisible', image: invisibleImg },
  { id: 'mix', label: 'Mix Map', image: mixImg },
];

function MapSelectPage({
  selectedModeId,
  onSelectMode,
  setCurrentPage,
}) {
  useEffect(() => {
    loadSprites().catch(() => {});
    loadFruitSprites().catch(() => {});
  }, []);

  const handleSelect = (modeId) => {
    if (!GAME_MODES[modeId]) return;

    onSelectMode(modeId);
    setCurrentPage('game');
  };

  return (
    <section className="map-select-page">
      <button
        type="button"
        className="map-select-back"
        aria-label="Back to Game Menu"
        onClick={() => setCurrentPage('game-menu')}
      >
        <img src={backImg} alt="" />
      </button>

      <div className="map-select-content">
        
<header className="map-select-heading">
  <h1 className="map-select-title">
    SELECT MAP TO PLAY
  </h1>
</header>


        <div
          className="map-select-menu"
          aria-label="Choose game map"
        >
          {MAP_OPTIONS.map(({ id, label, image }) => (
            <button
              key={id}
              type="button"
              className={`map-select-image-button ${
                selectedModeId === id ? 'is-active' : ''
              }`}
              aria-label={`Play ${label}`}
              aria-pressed={selectedModeId === id}
              onClick={() => handleSelect(id)}
            >
              <img src={image} alt="" />
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}

export default MapSelectPage;
