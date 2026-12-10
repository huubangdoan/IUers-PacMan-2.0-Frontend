
import { NavLink } from 'react-router-dom';

const LINKS = [
  { to: '/', label: 'Home', page: 'home', end: true },
  { to: '/about', label: 'About Us', page: 'about' },
  { to: '/contact', label: 'Contact Us', page: 'contact' },
];

function Navbar({ isAuthenticated, onNavigate, onLogout }) {
  return (
    <header className="navbar">
      <NavLink className="nav-logo" to="/">
        DSA Project
      </NavLink>

      <div className="nav-actions">
        <nav className="nav-links" aria-label="Điều hướng chính">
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

        {isAuthenticated ? (
          <button
            type="button"
            className="nav-link nav-link--login"
            onClick={onLogout}
          >
            Log out
          </button>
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
