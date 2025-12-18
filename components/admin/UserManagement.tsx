import React, { useState } from 'react';
import { User } from '../../types';
import { addUser, getUsers } from '../../services/storageService';
import { PlusCircle, List } from 'lucide-react';

const UserManagement: React.FC = () => {
  const [newUser, setNewUser] = useState<User>({
    name: '',
    email: '',
    password: '',
    role: 'USER',
  });
  const [userList, setUserList] = useState<User[]>(getUsers());
  const [msg, setMsg] = useState({ type: '', text: '' });

  const handleRegister = (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (!newUser.password) throw new Error('Debe asignar una contraseña');
      addUser(newUser);
      setUserList(getUsers());
      setMsg({ type: 'success', text: 'Usuario registrado exitosamente.' });
      setNewUser({ name: '', email: '', password: '', role: 'USER' });
    } catch (err: any) {
      setMsg({ type: 'error', text: err.message || 'Error al registrar.' });
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Formulario de Registro */}
        <div className="bg-white p-6 rounded-lg shadow border border-slate-200">
          <h3 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
            <PlusCircle size={20} className="text-hifBlue" />
            Registrar Nuevo Usuario
          </h3>
          {msg.text && (
            <div className={`p-3 mb-4 text-sm rounded ${msg.type === 'success' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
              {msg.text}
            </div>
          )}
          <form onSubmit={handleRegister} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700">Nombre Completo</label>
              <input
                type="text"
                required
                className="w-full mt-1 p-2 border rounded focus:ring-hifBlue focus:border-hifBlue"
                value={newUser.name}
                onChange={(e) => setNewUser({ ...newUser, name: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700">Correo Electrónico</label>
              <input
                type="email"
                required
                className="w-full mt-1 p-2 border rounded focus:ring-hifBlue focus:border-hifBlue"
                value={newUser.email}
                onChange={(e) => setNewUser({ ...newUser, email: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700">Contraseña Temporal</label>
              <input
                type="text"
                required
                className="w-full mt-1 p-2 border rounded focus:ring-hifBlue focus:border-hifBlue"
                value={newUser.password}
                onChange={(e) => setNewUser({ ...newUser, password: e.target.value })}
              />
            </div>
            <button type="submit" className="w-full bg-hifBlue text-white py-2 rounded hover:bg-blue-800 transition">
              Guardar Usuario
            </button>
          </form>
        </div>

        {/* Lista de Usuarios */}
        <div className="bg-white p-6 rounded-lg shadow border border-slate-200">
          <h3 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
            <List size={20} className="text-slate-500" />
            Usuarios Registrados
          </h3>
          <div className="overflow-y-auto max-h-80">
            <table className="w-full text-sm text-left">
              <thead className="text-xs text-slate-500 uppercase bg-slate-50 sticky top-0">
                <tr>
                  <th className="px-3 py-2">Nombre</th>
                  <th className="px-3 py-2">Correo</th>
                  <th className="px-3 py-2">Rol</th>
                </tr>
              </thead>
              <tbody>
                {userList.map((u, idx) => (
                  <tr key={idx} className="border-b last:border-0 hover:bg-slate-50">
                    <td className="px-3 py-2 font-medium text-slate-900">{u.name}</td>
                    <td className="px-3 py-2 text-slate-600">{u.email}</td>
                    <td className="px-3 py-2">
                      <span className={`px-2 py-0.5 rounded text-xs ${u.role === 'ADMIN' ? 'bg-purple-100 text-purple-700' : 'bg-blue-100 text-blue-700'}`}>
                        {u.role}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

export default UserManagement;
