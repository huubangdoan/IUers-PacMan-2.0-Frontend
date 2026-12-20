
import { NavLink } from 'react-router-dom';
import UiverseButton from '../common/UiverseButton';

const LINKS = [
  { to: '/', label: 'Home', page: 'home', end: true },
  { to: '/about', label: 'About Us', page: 'about' },
  { to: '/contact', label: 'Contact Us', page: 'contact' },
];

function Navbar({ isAuthenticated, onNavigate, onLogout }) {
  return (
    <header className="navbar">
      <NavLink className="nav-logo" to="/">
        IUers&apos; Pac-Man
      </NavLink>

      <nav className="nav-links" aria-label="Điều hướng chính">
          {isAuthenticated && (
            <NavLink
              to="/game-menu"
              className={({ isActive }) => [
                'nav-link',
                isActive && 'nav-link--active',
              ].filter(Boolean).join(' ')}
              onClick={(event) => {
                if (!event.defaultPrevented &&
                    event.button === 0 &&
                    !event.metaKey &&
                    !event.ctrlKey &&
                    !event.shiftKey &&
                    !event.altKey) {
                  onNavigate('game-menu');
                }
              }}
            >
              Play
            </NavLink>
          )}
          {LINKS.map(({ to, label, page, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) => [
                'nav-link',
                isActive && 'nav-link--active',
              ].filter(Boolean).join(' ')}
              onClick={(event) => {
                if (!event.defaultPrevented &&
                    event.button === 0 &&
                    !event.metaKey &&
                    !event.ctrlKey &&
                    !event.shiftKey &&
                    !event.altKey) {
                  onNavigate(page);
                }
              }}
            >
              {label}
            </NavLink>
          ))}
      </nav>

      <div className="nav-actions">
        {isAuthenticated ? (
          <UiverseButton
            type="button"
            className="navbar-logout-button"
            onClick={onLogout}
          >
            Log out
          </UiverseButton>
        ) : (
          <NavLink
            to="/login"
            className={({ isActive }) =>
              `nav-link nav-link--login${isActive ? ' nav-link--active' : ''}`
            }
            onClick={(event) => {
              if (!event.defaultPrevented &&
                  event.button === 0 &&
                  !event.metaKey &&
                  !event.ctrlKey &&
                  !event.shiftKey &&
                  !event.altKey) {
                onNavigate('login');
              }
            }}
          >
            Log in
          </NavLink>
        )}
      </div>
    </header>
  );
}

export default Navbar;
