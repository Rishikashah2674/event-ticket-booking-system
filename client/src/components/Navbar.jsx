import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import Logo from './Logo';
import Icon from './Icon';

const getInitials = (name = '') =>
  name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('') || 'U';

export default function Navbar() {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const profileRef = useRef(null);

  // Close menus on navigation
  useEffect(() => {
    setMenuOpen(false);
    setProfileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!profileOpen) return undefined;
    const onClick = (e) => {
      if (profileRef.current && !profileRef.current.contains(e.target)) setProfileOpen(false);
    };
    const onKey = (e) => e.key === 'Escape' && setProfileOpen(false);
    document.addEventListener('mousedown', onClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [profileOpen]);

  const handleLogout = () => {
    logout();
    setMenuOpen(false);
    setProfileOpen(false);
    navigate('/login');
  };

  const links = [
    { to: '/', label: 'Home', icon: 'home', end: true },
    { to: '/events', label: 'Explore Events', icon: 'compass' },
    ...(isAuthenticated ? [{ to: '/my-bookings', label: 'My Bookings', icon: 'ticket' }] : []),
    ...(isAdmin ? [{ to: '/admin', label: 'Admin Dashboard', icon: 'dashboard' }] : []),
  ];

  const desktopLinkClass = ({ isActive }) =>
    `relative rounded-lg px-3 py-2 text-sm font-semibold transition-colors ${
      isActive ? 'text-snow' : 'text-muted hover:text-snow'
    }`;

  const mobileLinkClass = ({ isActive }) =>
    `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition ${
      isActive ? 'bg-brand/15 text-snow' : 'text-muted hover:bg-white/5 hover:text-snow'
    }`;

  return (
    <header
      className={`sticky top-0 z-40 transition-all duration-300 ${
        scrolled || menuOpen
          ? 'border-b border-white/5 bg-night/85 shadow-card backdrop-blur-xl'
          : 'border-b border-transparent bg-night/40 backdrop-blur-md'
      }`}
    >
      <div className="container-page flex h-16 items-center justify-between gap-4">
        <Logo />

        <nav className="hidden items-center gap-1 lg:flex" aria-label="Main navigation">
          {links.map((link) => (
            <NavLink key={link.to} to={link.to} end={link.end} className={desktopLinkClass}>
              {({ isActive }) => (
                <>
                  {link.label}
                  <span
                    className={`absolute inset-x-3 -bottom-0.5 h-0.5 rounded-full bg-brand-gradient transition-opacity ${
                      isActive ? 'opacity-100' : 'opacity-0'
                    }`}
                  />
                </>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="hidden items-center gap-3 lg:flex">
          {isAuthenticated ? (
            <div className="relative" ref={profileRef}>
              <button
                type="button"
                onClick={() => setProfileOpen((prev) => !prev)}
                aria-haspopup="menu"
                aria-expanded={profileOpen}
                aria-label={`Account menu for ${user?.name || 'user'}`}
                className="flex items-center gap-2.5 rounded-full border border-line bg-card/70 py-1 pl-1 pr-3 transition hover:border-brand/50"
              >
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-brand-gradient text-xs font-bold text-white">
                  {getInitials(user?.name)}
                </span>
                <span className="max-w-[9rem] truncate text-sm font-semibold text-snow">
                  {user?.name}
                </span>
                <Icon
                  name="chevronDown"
                  className={`h-4 w-4 text-muted transition-transform ${profileOpen ? 'rotate-180' : ''}`}
                />
              </button>

              {profileOpen && (
                <div
                  role="menu"
                  className="absolute right-0 mt-2 w-64 animate-fade-up overflow-hidden rounded-2xl border border-line bg-ink shadow-card"
                >
                  <div className="border-b border-line px-4 py-3">
                    <p className="truncate text-sm font-bold text-snow">{user?.name}</p>
                    <p className="truncate text-xs text-muted">{user?.email}</p>
                    <span
                      className={`badge mt-2 ${
                        isAdmin ? 'bg-coral/15 text-coral' : 'bg-brand/15 text-lavender'
                      }`}
                    >
                      {user?.role}
                    </span>
                  </div>
                  <div className="p-1.5">
                    <Link
                      role="menuitem"
                      to="/my-bookings"
                      className="flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-muted transition hover:bg-white/5 hover:text-snow"
                    >
                      <Icon name="ticket" className="h-4 w-4" /> My Bookings
                    </Link>
                    {isAdmin && (
                      <Link
                        role="menuitem"
                        to="/admin"
                        className="flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-muted transition hover:bg-white/5 hover:text-snow"
                      >
                        <Icon name="dashboard" className="h-4 w-4" /> Admin Dashboard
                      </Link>
                    )}
                    <button
                      type="button"
                      role="menuitem"
                      onClick={handleLogout}
                      className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-coral transition hover:bg-coral/10"
                    >
                      <Icon name="logout" className="h-4 w-4" /> Logout
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <>
              <Link to="/login" className="btn px-4 py-2 text-muted hover:text-snow">
                Login
              </Link>
              <Link to="/register" className="btn-primary px-4 py-2">
                Register
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          aria-label="Toggle navigation menu"
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((prev) => !prev)}
          className="rounded-xl border border-line p-2 text-snow transition hover:bg-white/5 lg:hidden"
        >
          <Icon name={menuOpen ? 'close' : 'menu'} className="h-5 w-5" />
        </button>
      </div>

      {menuOpen && (
        <div className="border-t border-white/5 bg-night/95 backdrop-blur-xl lg:hidden">
          <nav className="container-page flex flex-col gap-1 py-4" aria-label="Mobile navigation">
            {links.map((link) => (
              <NavLink key={link.to} to={link.to} end={link.end} className={mobileLinkClass}>
                <Icon name={link.icon} className="h-4 w-4" />
                {link.label}
              </NavLink>
            ))}
            <div className="my-2 h-px bg-line" />
            {isAuthenticated ? (
              <div className="flex items-center justify-between gap-3 rounded-xl bg-card px-3 py-3">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-gradient text-xs font-bold text-white">
                    {getInitials(user?.name)}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-snow">{user?.name}</p>
                    <p className="text-xs capitalize text-muted">{user?.role}</p>
                  </div>
                </div>
                <button type="button" onClick={handleLogout} className="btn-ghost px-3 py-1.5">
                  <Icon name="logout" className="h-4 w-4" />
                  Logout
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <Link to="/login" className="btn-ghost">
                  Login
                </Link>
                <Link to="/register" className="btn-primary">
                  Register
                </Link>
              </div>
            )}
          </nav>
        </div>
      )}
    </header>
  );
}
