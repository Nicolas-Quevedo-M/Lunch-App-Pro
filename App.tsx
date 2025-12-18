import React, { useState, useEffect } from 'react';
import { User } from './types';
import { getSessionUser, setSessionUser } from './services/storageService';
import Login from './components/Login';
import AdminLayout from './components/admin/AdminLayout';
import UserOrderForm from './components/user/UserOrderForm';

const App: React.FC = () => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Restore session on load
    const session = getSessionUser();
    if (session) {
      setUser(session);
    }
    setLoading(false);
  }, []);

  const handleLogin = (loggedInUser: User) => {
    setUser(loggedInUser);
  };

  const handleLogout = () => {
    setUser(null);
    setSessionUser(null);
  };

  if (loading) return <div className="min-h-screen flex items-center justify-center bg-slate-50 text-slate-400">Cargando...</div>;

  if (!user) {
    return <Login onLogin={handleLogin} />;
  }

  if (user.role === 'ADMIN') {
    return <AdminLayout user={user} onLogout={handleLogout} />;
  }

  return <UserOrderForm user={user} onLogout={handleLogout} />;
};

export default App;
