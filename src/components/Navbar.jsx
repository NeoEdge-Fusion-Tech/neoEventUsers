import React, { useState, useRef, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Search,
  Calendar,
  Ticket,
  Settings,
  LogOut,
  Disc,
  Sun,
  Moon,
  Image as ImageIcon,
  Briefcase,
  Shield,
  Menu,
  X,
  ChevronDown,
  Repeat,
} from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../hooks/useAuth';
import './Navbar.css';

const getShortDisplayName = (user) => {
  if (!user) return '';
  if (user.first_name) return user.first_name;
  const raw = user.username || user.email || '';
  return raw.includes('@') ? raw.split('@')[0] : raw;
};

const getInitials = (user) => {
  const name = getShortDisplayName(user);
  if (!name) return 'U';
  const parts = name.split(/[._\s-]+/).filter(Boolean);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return name.slice(0, 2).toUpperCase();
};

const NavItem = ({ to, label, icon: Icon, currentPath, onSelect }) => {
  const isActive = currentPath === to;
  return (
    <Link
      to={to}
      onClick={onSelect}
      className={`navbar-link ${isActive ? 'navbar-link--active' : ''}`.trim()}
    >
      <Icon size={15} strokeWidth={isActive ? 2.2 : 1.8} aria-hidden="true" />
      <span>{label}</span>
    </Link>
  );
};

const Navbar = () => {
  const { user, logout, switchProfile } = useAuth();
  const location = useLocation();
  const { theme, toggleTheme } = useTheme();
  const [menuOpen, setMenuOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const accountRef = useRef(null);

  const closeAll = () => {
    setMenuOpen(false);
    setAccountOpen(false);
  };

  useEffect(() => {
    if (!accountOpen) return;
    const handleOutside = (e) => {
      if (accountRef.current && !accountRef.current.contains(e.target)) {
        setAccountOpen(false);
      }
    };
    const handleKey = (e) => {
      if (e.key === 'Escape') setAccountOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleKey);
    };
  }, [accountOpen]);

  const handleSwitchProfile = async (role) => {
    try {
      await switchProfile(role);
      closeAll();
      window.location.assign('/');
    } catch (e) {
      console.error('Failed to switch profile', e);
    }
  };

  const navLinks = (
    <>
      <NavItem to="/" label="Explore" icon={Search} currentPath={location.pathname} onSelect={closeAll} />
      <NavItem to="/vendors" label="Creatives" icon={Briefcase} currentPath={location.pathname} onSelect={closeAll} />
      {user && user.role === 'ATTENDEE' && (
        <NavItem to="/tickets" label="Dashboard" icon={Ticket} currentPath={location.pathname} onSelect={closeAll} />
      )}
      {user && user.role === 'VENDOR' && (
        <>
          <NavItem to="/vendor/dashboard" label="Dashboard" icon={Briefcase} currentPath={location.pathname} onSelect={closeAll} />
          <NavItem
            to={user.vendor_business_id ? `/vendor/profile/${user.vendor_business_id}` : '#'}
            label="Portfolio"
            icon={ImageIcon}
            currentPath={location.pathname}
            onSelect={closeAll}
          />
        </>
      )}
      {user && user.role === 'OWNER' && (
        <NavItem to="/owner/dashboard" label="Events" icon={Calendar} currentPath={location.pathname} onSelect={closeAll} />
      )}
      {user && user.role === 'ADMIN' && (
        <NavItem to="/neo-admin" label="Dashboard" icon={Shield} currentPath={location.pathname} onSelect={closeAll} />
      )}
    </>
  );

  const shortName = getShortDisplayName(user);
  const initials = getInitials(user);

  return (
    <nav className="navbar" aria-label="Main navigation">
      <div className="navbar-bar">
        {/* Left: Refined Brand */}
        <Link to="/" onClick={closeAll} className="navbar-brand">
          <span className="navbar-brand__mark" aria-hidden="true">
            <Disc size={16} strokeWidth={2.6} />
          </span>
          <span>
            <span className="navbar-brand__accent">Neo</span>Event
          </span>
        </Link>

        {/* Center: Clean Borderless Navigation */}
        <div className="navbar-center">{navLinks}</div>

        {/* Right: Subtle Theme Toggle + Account Dropdown */}
        <div className="navbar-right">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle theme"
            className="navbar-icon-btn"
          >
            {theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
          </button>

          {user ? (
            <div className="navbar-account" ref={accountRef}>
              <button
                type="button"
                className="navbar-account__trigger"
                aria-label="Account menu"
                aria-haspopup="menu"
                aria-expanded={accountOpen}
                onClick={() => setAccountOpen((o) => !o)}
              >
                <span className="navbar-avatar">
                  {user.profile_image ? (
                    <img src={user.profile_image} alt={user.username} />
                  ) : (
                    initials
                  )}
                </span>
                <span className="navbar-account__name">{shortName}</span>
                <ChevronDown size={14} className="navbar-account__chevron" aria-hidden="true" />
              </button>

              {accountOpen && (
                <div className="navbar-dropdown" role="menu">
                  <div className="navbar-dropdown__header">
                    <div className="navbar-dropdown__user">{user.username}</div>
                    <div className="navbar-dropdown__meta">
                      <span className="navbar-dropdown__role">{user.role}</span>
                    </div>
                  </div>

                  {user.role !== 'ATTENDEE' && (
                    <Link
                      to="/tickets"
                      role="menuitem"
                      onClick={closeAll}
                      className="navbar-dropdown__item"
                    >
                      <Ticket size={15} aria-hidden="true" />
                      <span>My Tickets &amp; Memories</span>
                    </Link>
                  )}

                  <Link
                    to="/settings"
                    role="menuitem"
                    onClick={closeAll}
                    className="navbar-dropdown__item"
                  >
                    <Settings size={15} aria-hidden="true" />
                    <span>Settings</span>
                  </Link>

                  {user.available_profiles && user.available_profiles.length > 1 && (
                    <>
                      <div className="navbar-dropdown__divider" />
                      <div className="navbar-dropdown__section-label">Switch Profile</div>
                      {user.available_profiles.map(
                        (role) =>
                          role !== user.role && (
                            <button
                              key={role}
                              type="button"
                              role="menuitem"
                              className="navbar-dropdown__item"
                              onClick={() => handleSwitchProfile(role)}
                            >
                              <Repeat size={14} aria-hidden="true" />
                              <span>Switch to {role}</span>
                            </button>
                          )
                      )}
                    </>
                  )}

                  <div className="navbar-dropdown__divider" />
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      closeAll();
                      logout();
                    }}
                    className="navbar-dropdown__item navbar-dropdown__item--danger"
                  >
                    <LogOut size={15} aria-hidden="true" />
                    <span>Log out</span>
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="navbar-auth-links">
              <Link to="/login" onClick={closeAll} className="navbar-login-link">
                Log in
              </Link>
              <Link to="/signup" onClick={closeAll} className="navbar-join-link">
                Get started
              </Link>
            </div>
          )}
        </div>

        {/* Mobile Controls */}
        <div className="navbar-mobile-controls">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle theme"
            className="navbar-icon-btn"
          >
            {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
          </button>
          <button
            type="button"
            onClick={() => setMenuOpen((o) => !o)}
            className="navbar-icon-btn"
            aria-label="Toggle menu"
            aria-expanded={menuOpen}
          >
            {menuOpen ? <X size={19} /> : <Menu size={19} />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      <div className={`navbar-mobile-panel ${menuOpen ? 'open' : ''}`}>
        {navLinks}
        {user && (
          <NavItem to="/settings" label="Settings" icon={Settings} currentPath={location.pathname} onSelect={closeAll} />
        )}
        <div className="navbar-mobile-divider" />
        {user ? (
          <>
            <div className="navbar-mobile-user">
              <span className="navbar-avatar">
                {user.profile_image ? (
                  <img src={user.profile_image} alt={user.username} />
                ) : (
                  initials
                )}
              </span>
              <div style={{ minWidth: 0 }}>
                <div className="navbar-dropdown__user">{user.username}</div>
                <span className="navbar-dropdown__role">{user.role}</span>
              </div>
            </div>
            {user.available_profiles &&
              user.available_profiles.length > 1 &&
              user.available_profiles.map(
                (role) =>
                  role !== user.role && (
                    <button
                      key={role}
                      type="button"
                      className="navbar-dropdown__item"
                      onClick={() => handleSwitchProfile(role)}
                    >
                      <Repeat size={14} aria-hidden="true" />
                      <span>Switch to {role}</span>
                    </button>
                  )
              )}
            <button
              type="button"
              onClick={() => {
                closeAll();
                logout();
              }}
              className="navbar-dropdown__item navbar-dropdown__item--danger"
            >
              <LogOut size={15} aria-hidden="true" />
              <span>Log out</span>
            </button>
          </>
        ) : (
          <div className="navbar-auth-links" style={{ paddingTop: '0.25rem' }}>
            <Link to="/login" onClick={closeAll} className="navbar-login-link">
              Log in
            </Link>
            <Link to="/signup" onClick={closeAll} className="navbar-join-link">
              Get started
            </Link>
          </div>
        )}
      </div>
    </nav>
  );
};

export default Navbar;
