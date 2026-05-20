import React, { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';

import NavBar from './components/NavBar';
import Login from './pages/Login';
import Register from './pages/Register';
import MoodEntry from './pages/MoodEntry';
import Dashboard from './pages/Dashboard';
import MoodHistory from './pages/MoodHistory';

export default function App() {
  const [user, setUser] = useState(() => {
    const stored = localStorage.getItem('mindtrack_user');
    return stored ? JSON.parse(stored) : null;
  });

  const [darkMode, setDarkMode] = useState(() => {
    return localStorage.getItem('mindtrack_dark') === 'true';
  });

  // keep multiple tabs in sync if the user logs in or out elsewhere
  useEffect(() => {
    function onStorage(e) {
      if (e.key === 'mindtrack_user') {
        setUser(e.newValue ? JSON.parse(e.newValue) : null);
      }
    }
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  useEffect(() => {
    if (darkMode) {
      document.body.classList.add('dark-mode');
    } else {
      document.body.classList.remove('dark-mode');
    }
    localStorage.setItem('mindtrack_dark', darkMode);
  }, [darkMode]);

  function toggleDark() {
    setDarkMode(prev => !prev);
  }

  function handleLogin(token, username) {
    localStorage.setItem('mindtrack_token', token);
    localStorage.setItem('mindtrack_user', JSON.stringify({ username }));
    setUser({ username });
  }

  function handleLogout() {
    localStorage.removeItem('mindtrack_token');
    localStorage.removeItem('mindtrack_user');
    setUser(null);
  }

  return (
    <BrowserRouter>
      {user && (
        <NavBar
          username={user.username}
          onLogout={handleLogout}
          darkMode={darkMode}
          onToggleDark={toggleDark}
        />
      )}
      <Routes>
        <Route
          path="/login"
          element={user ? <Navigate to="/dashboard" replace /> : <Login onLogin={handleLogin} />}
        />
        <Route
          path="/register"
          element={user ? <Navigate to="/dashboard" replace /> : <Register onLogin={handleLogin} />}
        />
        <Route
          path="/log"
          element={user ? <MoodEntry /> : <Navigate to="/login" replace />}
        />
        <Route
          path="/dashboard"
          element={user ? <Dashboard darkMode={darkMode} /> : <Navigate to="/login" replace />}
        />
        <Route
          path="/history"
          element={user ? <MoodHistory /> : <Navigate to="/login" replace />}
        />
        <Route
          path="*"
          element={<Navigate to={user ? '/dashboard' : '/login'} replace />}
        />
      </Routes>
    </BrowserRouter>
  );
}
