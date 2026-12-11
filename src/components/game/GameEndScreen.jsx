
import retryImg from '../../assets/Menu Graphics/tryagain.webp';
import mainMenuImg from '../../assets/Menu Graphics/mainmenu.webp';
import './GameEndScreen.css';

export default function GameEndScreen({
  outcome = 'lose',
  onRetry,
  onMainMenu,
}) {
  const isWin = outcome === 'win';

  return (
    <section
      className={`game-end-screen ${isWin ? 'game-end-screen--win' : 'game-end-screen--lose'}`}
      aria-label={isWin ? 'You Win' : 'You Lose'}
    >
      <div className="game-end-content">
        <h1 className={`game-end-title ${isWin ? 'game-end-title--win' : 'game-end-title--lose'}`}>
          {isWin ? 'YOU WIN!!' : 'YOU LOSE!!'}
        </h1>

        <div className="game-end-actions">
          <button
            type="button"
            className="game-end-image-button"
            onClick={onRetry}
            aria-label="Try Again"
          >
            <img src={retryImg} alt="TRY AGAIN" />
          </button>

          <button
            type="button"
            className="game-end-image-button"
            onClick={onMainMenu}
            aria-label="Main Menu"
          >
            <img src={mainMenuImg} alt="MAIN MENU" />
          </button>
        </div>
      </div>
    </section>
  );
}
