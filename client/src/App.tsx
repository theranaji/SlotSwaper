import React, { useState } from 'react';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Marketplace from './pages/Marketplace';
import Requests from './pages/Requests';
import './App.css';

function App() {
  const [user, setUser] = useState(null);
  const [currentPage, setCurrentPage] = useState('login');

  const login = (userData) => {
    setUser(userData);
    setCurrentPage('dashboard');
  };

  const logout = () => {
    setUser(null);
    setCurrentPage('login');
    localStorage.removeItem('token');
  };

  if (!user) {
    return <Login onLogin={login} />;
  }

  return (
    <div className="App">
      <nav style={{ padding: '1rem', backgroundColor: '#f5f5f5', borderBottom: '1px solid #ddd' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h1>SlotSwapper</h1>
          <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
            <button onClick={() => setCurrentPage('dashboard')}>Dashboard</button>
            <button onClick={() => setCurrentPage('marketplace')}>Marketplace</button>
            <button onClick={() => setCurrentPage('requests')}>Requests</button>
            <span>Welcome, {user.name}</span>
            <button onClick={logout}>Logout</button>
          </div>
        </div>
      </nav>
      
      {currentPage === 'dashboard' && <Dashboard />}
      {currentPage === 'marketplace' && <Marketplace />}
      {currentPage === 'requests' && <Requests />}
    </div>
  );
}

export default App;
