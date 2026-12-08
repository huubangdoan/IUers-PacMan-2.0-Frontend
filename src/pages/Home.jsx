import homeArt from '../assets/home-art.webp';
import Introduction from './Introduction';
import Features from './Features';

function Home({ isAuthenticated, setCurrentPage }) {
  return (
    <div className="home-container">
      <div className="page home-page">
        <div className="home-left">
          <h1 className="main-title">IUers&apos; Pac-Man</h1>
          <p className="sub-title">Thu thập điểm, né Ghost và khám phá các mê cung.</p>
          <button
            className="btn-play-now"
            onClick={() => setCurrentPage(isAuthenticated ? 'game-menu' : 'login')}
          >
            PLAY NOW
          </button>
        </div>

        <div className="home-right">
          <img src={homeArt} alt="Pac-Man game artwork" className="home-art-img" />
        </div>
      </div>

      <div id="introduction" className="home-section">
        <Introduction />
      </div>

      <div id="features" className="home-section">
        <Features />
      </div>
    </div>
  );
}

export default Home;