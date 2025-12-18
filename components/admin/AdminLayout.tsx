import React, { useState } from 'react';
import { User } from '../../types';
import UserManagement from './UserManagement';
import MenuEditor from './MenuEditor';
import DashboardMonitor from './DashboardMonitor';
import AiStudio from './AiStudio';
import { Users, Utensils, BarChart3, LogOut, Wand2 } from 'lucide-react';

interface AdminLayoutProps {
  user: User;
  onLogout: () => void;
}

type Tab = 'MONITOR' | 'MENU' | 'USERS' | 'AI_STUDIO';

const AdminLayout: React.FC<AdminLayoutProps> = ({ user, onLogout }) => {
  const [activeTab, setActiveTab] = useState<Tab>('MONITOR');

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col md:flex-row">
      {/* Sidebar */}
      <aside className="bg-hifBlue text-white w-full md:w-64 flex-shrink-0 flex flex-col">
        <div className="p-6 border-b border-blue-900">
          <h1 className="text-xl font-bold tracking-wider">LUNCH-APP PRO</h1>
          <p className="text-xs text-blue-300 mt-1">Panel de Administración</p>
        </div>
        
        <nav className="flex-1 p-4 space-y-2">
          <SidebarItem 
            icon={<BarChart3 size={20} />} 
            label="Monitor / Reportes" 
            active={activeTab === 'MONITOR'} 
            onClick={() => setActiveTab('MONITOR')} 
          />
          <SidebarItem 
            icon={<Utensils size={20} />} 
            label="Gestión de Menú" 
            active={activeTab === 'MENU'} 
            onClick={() => setActiveTab('MENU')} 
          />
          <SidebarItem 
            icon={<Users size={20} />} 
            label="Usuarios" 
            active={activeTab === 'USERS'} 
            onClick={() => setActiveTab('USERS')} 
          />
          <SidebarItem 
            icon={<Wand2 size={20} />} 
            label="Estudio AI" 
            active={activeTab === 'AI_STUDIO'} 
            onClick={() => setActiveTab('AI_STUDIO')} 
          />
        </nav>

        <div className="p-4 border-t border-blue-900">
          <div className="flex items-center gap-3 mb-4 px-2">
            <div className="w-8 h-8 rounded-full bg-blue-700 flex items-center justify-center text-sm font-bold">
              NQ
            </div>
            <div className="overflow-hidden">
              <p className="text-sm font-medium truncate">{user.name}</p>
              <p className="text-xs text-blue-300 truncate">{user.email}</p>
            </div>
          </div>
          <button 
            onClick={onLogout}
            className="w-full flex items-center gap-2 text-sm text-red-200 hover:text-white px-2 py-2 transition"
          >
            <LogOut size={18} /> Cerrar Sesión
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-6 overflow-auto">
        {activeTab === 'MONITOR' && <DashboardMonitor />}
        {activeTab === 'MENU' && <MenuEditor />}
        {activeTab === 'USERS' && <UserManagement />}
        {activeTab === 'AI_STUDIO' && <AiStudio />}
      </main>
    </div>
  );
};

const SidebarItem = ({ icon, label, active, onClick }: any) => (
  <button
    onClick={onClick}
    className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors text-sm font-medium
      ${active ? 'bg-white text-hifBlue' : 'text-blue-100 hover:bg-blue-800'}`}
  >
    {icon}
    {label}
  </button>
);

export default AdminLayout;
