import { useEffect, useRef, useState } from 'react';
import { Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import Navbar from './components/layout/Navbar';
import { DEFAULT_GAME_MODE, GAME_MODES } from './game/data/modes';
import AboutUs from './pages/AboutUs';
import ContactUs from './pages/ContactUs';
import GachaPage from './pages/GachaPage';
import GameMenu from './pages/GameMenu';
import GamePage from './pages/GamePage';
import Home from './pages/Home';
import LoginPage from './pages/LoginPage';
import MapSelectPage from './pages/MapSelectPage';
import RegisterPage from './pages/RegisterPage';
import { extractSelectedSkinId, getSkinInventory } from './services/gachaApi';
import { logoutApi } from './services/api';
import Stack from './utils/Stack';

const PAGE_BY_PATH = {
  '/': 'home',
  '/about': 'about',
  '/contact': 'contact',
  '/login': 'login',
  '/register': 'register',
  '/game-menu': 'game-menu',
  '/gacha': 'gacha',
  '/map-select': 'map-select',
  '/game': 'game',
  '/skins': 'skins',
};

const PATH_BY_PAGE = Object.fromEntries(
  Object.entries(PAGE_BY_PATH).map(([path, page]) => [page, path]),
);

function App() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const currentPage = PAGE_BY_PATH[pathname] ?? 'home';
  const [selectedModeId, setSelectedModeId] = useState(DEFAULT_GAME_MODE.id);
  const [authStatus, setAuthStatus] = useState(
    () => (localStorage.getItem('token') ? 'checking' : 'unauthenticated'),
  );
  const [selectedSkinId, setSelectedSkinId] = useState(null);
  const [logoutWarning, setLogoutWarning] = useState('');
  const historyRef = useRef(new Stack());
  const lastSyncedTokenRef = useRef(null);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token || authStatus === 'unauthenticated') {
      lastSyncedTokenRef.current = null;
      setSelectedSkinId(null);
      if (!token && authStatus !== 'unauthenticated') setAuthStatus('unauthenticated');
      return undefined;
    }
    if (lastSyncedTokenRef.current === token) return undefined;

    let active = true;
    getSkinInventory()
      .then((inventory) => {
        if (active && localStorage.getItem('token') === token) {
          lastSyncedTokenRef.current = token;
          setSelectedSkinId(extractSelectedSkinId(inventory));
          setAuthStatus('authenticated');
        }
      })
      .catch(() => {
        if (active && localStorage.getItem('token') === token && authStatus === 'checking') {
          setAuthStatus('unauthenticated');
        }
      });

    return () => {
      active = false;
    };
  }, [authStatus]);

  const recordNavigation = (page) => {
    if (page !== currentPage) historyRef.current.push(currentPage);
  };

  const setCurrentPage = (page, options) => {
    if (page === currentPage) return;
    historyRef.current.push(currentPage);
    navigate(PATH_BY_PAGE[page] ?? '/', options);
  };
  
  const handleLogout = async () => {
    const token = localStorage.getItem('token');
    const logoutRequest = token ? logoutApi(token) : Promise.resolve();
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    lastSyncedTokenRef.current = null;
    setSelectedSkinId(null);
    setAuthStatus('unauthenticated');
    historyRef.current = new Stack();
    navigate('/', { replace: true });

    try {
      await logoutRequest;
      setLogoutWarning('');
    } catch {
      setLogoutWarning('Đã đăng xuất ở trình duyệt, nhưng máy chủ chưa thu hồi được phiên đăng nhập.');
    }
  };

  const goBack = () => {
    while (!historyRef.current.isEmpty()) {
      const previous = historyRef.current.pop();
      if (previous === 'home') {
        navigate('/', { replace: true });
        return;
      }
    }
    navigate('/', { replace: true });
  };

  const renderAuthenticatedPage = (page) => {
    if (authStatus === 'checking') {
      return null;
    }
    if (authStatus !== 'authenticated') {
      return <Navigate to="/login" replace />;
    }
    return page;
  };

  return (
    <div className={`app-container${currentPage === 'game' ? ' app-container--game' : ''}`}>
      {currentPage !== 'game' && (

<Navbar
  isAuthenticated={authStatus === 'authenticated'}
  onNavigate={recordNavigation}
  onLogout={handleLogout}
/>
      )}

      <main id="main-content" className="content-container">
        {logoutWarning && (
          <p className="form-feedback form-feedback--error" role="alert">
            {logoutWarning}
          </p>
        )}
        <Routes>
          <Route
            path="/"
            element={(
              <Home
                isAuthenticated={authStatus === 'authenticated'}
                setCurrentPage={setCurrentPage}
              />
            )}
          />
          <Route path="/about" element={<AboutUs />} />
          <Route path="/contact" element={<ContactUs />} />
          <Route
            path="/login"
            element={(
              <LoginPage
                onAuthenticated={() => setAuthStatus('authenticated')}
                setCurrentPage={setCurrentPage}
              />
            )}
          />
          <Route path="/register" element={<RegisterPage setCurrentPage={setCurrentPage} />} />
          <Route
            path="/game-menu"
            element={renderAuthenticatedPage((
              
<GameMenu
  setCurrentPage={setCurrentPage}
  selectedModeName={GAME_MODES[selectedModeId].name}
/>

            ))}
          />
          <Route
            path="/gacha"
            element={(
              <GachaPage
                setCurrentPage={setCurrentPage}
                onSkinSelected={setSelectedSkinId}
              />
            )}
          />
          <Route
            path="/map-select"
            element={(
              <MapSelectPage
                selectedModeId={selectedModeId}
                onSelectMode={setSelectedModeId}
                setCurrentPage={setCurrentPage}
              />
            )}
          />
          <Route
  path="/skins"
  element={
    <GachaPage
      setCurrentPage={setCurrentPage}
      initialView="skins"
      onSkinSelected={setSelectedSkinId}
    />
  }
/>
          <Route
            path="/game"
            element={renderAuthenticatedPage(
<GamePage
  onBack={() => navigate('/map-select')}
  gameMode={GAME_MODES[selectedModeId]}
  selectedSkinId={selectedSkinId}
  onSkinSelected={setSelectedSkinId}
/>            )}
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </div>
  );
}

export default App;
