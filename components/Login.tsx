import React, { useState } from 'react';
import { User } from '../types';
import { getUsers, setSessionUser } from '../services/storageService';
import { Lock, User as UserIcon } from 'lucide-react';

interface LoginProps {
  onLogin: (user: User) => void;
}

const Login: React.FC<LoginProps> = ({ onLogin }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const users = getUsers();
    const foundUser = users.find((u) => u.email === email && u.password === password);

    if (foundUser) {
      setSessionUser(foundUser);
      onLogin(foundUser);
    } else {
      setError('Credenciales inválidas. Por favor verifique.');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-100 px-4">
      <div className="max-w-md w-full bg-white rounded-xl shadow-lg overflow-hidden border border-slate-200">
        <div className="bg-hifBlue p-6 text-center">
          <h1 className="text-2xl font-bold text-white tracking-wide">LUNCH-APP PRO</h1>
          <p className="text-blue-100 text-sm mt-1">Portal Corporativo HIF Global</p>
        </div>

        <form onSubmit={handleSubmit} className="p-8 space-y-6">
          {error && (
            <div className="bg-red-50 text-red-600 p-3 rounded text-sm text-center border border-red-200">
              {error}
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Correo Electrónico</label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400">
                <UserIcon size={18} />
              </span>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded focus:outline-none focus:ring-2 focus:ring-hifBlue focus:border-transparent"
                placeholder="ejemplo@hifglobal.com"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Contraseña</label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400">
                <Lock size={18} />
              </span>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded focus:outline-none focus:ring-2 focus:ring-hifBlue focus:border-transparent"
                placeholder="••••••••"
              />
            </div>
          </div>

          <button
            type="submit"
            className="w-full bg-hifBlue hover:bg-blue-900 text-white font-bold py-3 rounded transition duration-200"
          >
            Ingresar
          </button>
        </form>
        <div className="bg-slate-50 p-4 text-center text-xs text-slate-400">
          &copy; {new Date().getFullYear()} Lunch-App Pro System
        </div>
      </div>
    </div>
  );
};

export default Login;
