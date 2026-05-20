import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';

export default function NavBar({ username, onLogout, darkMode, onToggleDark }) {
  const navigate = useNavigate();

  function handleLogout() {
    onLogout();
    navigate('/login');
  }

  const linkStyle = ({ isActive }) => ({
    fontWeight: isActive ? '700' : '500',
    color: isActive ? '#fff' : 'rgba(255,255,255,0.8)',
    textDecoration: 'none',
    padding: '0.4rem 0.75rem',
    borderRadius: '6px',
    background: isActive ? 'rgba(255,255,255,0.18)' : 'transparent',
    transition: 'background 0.2s',
  });

  return (
    <nav
      aria-label="Main navigation"
      style={{
        background: 'linear-gradient(135deg, #3949AB, #5C6BC0)',
        padding: '0 1.5rem',
        boxShadow: '0 2px 8px rgba(0,0,0,0.15)',
      }}
    >
      <div style={{
        maxWidth: '900px',
        margin: '0 auto',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        height: '60px',
      }}>
        <span
          style={{
            color: '#fff',
            fontWeight: '700',
            fontSize: '1.2rem',
            letterSpacing: '-0.5px',
          }}
          aria-label="MindTrack home"
        >
          🧠 MindTrack
        </span>

        <div
          role="list"
          style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}
          className="nav-links"
        >
          <NavLink to="/log" style={linkStyle} role="listitem">Log Mood</NavLink>
          <NavLink to="/dashboard" style={linkStyle} role="listitem">Dashboard</NavLink>
          <NavLink to="/history" style={linkStyle} role="listitem">History</NavLink>

          <span style={{ color: 'rgba(255,255,255,0.6)', margin: '0 0.25rem', fontSize: '0.85rem' }}>
            Hi, {username}
          </span>

          <button
            onClick={onToggleDark}
            aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
            style={{
              background: 'rgba(255,255,255,0.15)',
              border: '1px solid rgba(255,255,255,0.4)',
              color: '#fff',
              borderRadius: '6px',
              padding: '0.35rem 0.65rem',
              cursor: 'pointer',
              fontSize: '1rem',
              minHeight: '36px',
              lineHeight: 1,
            }}
          >
            {darkMode ? '☀️' : '🌙'}
          </button>

          <button
            onClick={handleLogout}
            aria-label="Log out"
            style={{
              background: 'rgba(255,255,255,0.15)',
              border: '1px solid rgba(255,255,255,0.4)',
              color: '#fff',
              borderRadius: '6px',
              padding: '0.35rem 0.85rem',
              cursor: 'pointer',
              fontSize: '0.875rem',
              fontWeight: '600',
              minHeight: '36px',
            }}
          >
            Log out
          </button>
        </div>
      </div>
    </nav>
  );
}
