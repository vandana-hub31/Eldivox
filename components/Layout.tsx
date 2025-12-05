
import React from 'react';
import { Home, Calendar, Pill, Mic, Settings, LogOut, Bell, AlertTriangle, Activity } from 'lucide-react';
import { User, ViewMode } from '../types';

interface LayoutProps {
  children: React.ReactNode;
  user: User;
  currentView: ViewMode;
  onChangeView: (view: ViewMode) => void;
  onLogout: () => void;
  onVoiceClick: () => void;
}

const Layout: React.FC<LayoutProps> = ({ children, user, currentView, onChangeView, onLogout, onVoiceClick }) => {
  
  const NavItem = ({ view, icon: Icon, label, active = false, isDanger = false }: { view?: ViewMode, icon: any, label: string, active?: boolean, isDanger?: boolean }) => (
    <button 
      onClick={() => view && onChangeView(view)}
      className={`w-full flex items-center gap-4 px-4 py-3 rounded-xl transition-all duration-200 ${
        active 
            ? (isDanger ? 'bg-red-500 text-white shadow-lg shadow-red-500/20' : 'bg-primary text-white shadow-lg shadow-blue-500/20') 
            : (isDanger ? 'text-red-400 hover:bg-red-500/10' : 'text-muted hover:text-on-surface hover:bg-slate-800')
      }`}
    >
      <Icon size={20} />
      <span className="font-medium">{label}</span>
    </button>
  );

  return (
    <div className="flex min-h-screen bg-background overflow-hidden">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex flex-col w-64 bg-surface border-r border-border p-6 h-screen sticky top-0 z-20 print:hidden">
        <div className="flex items-center gap-3 mb-10 px-2">
          <div className="w-10 h-10 rounded-full overflow-hidden bg-blue-100 border border-border">
            <img src={user.avatar} alt={user.name} className="w-full h-full object-cover" />
          </div>
          <div>
            <h2 className="text-on-surface font-semibold">Hello, {user.name}</h2>
            <p className="text-xs text-muted">EldiVox Assistant</p>
          </div>
        </div>

        <nav className="flex-1 space-y-2">
          <NavItem view="dashboard" icon={Home} label="Home" active={currentView === 'dashboard'} />
          <NavItem view="calendar" icon={Calendar} label="Calendar" active={currentView === 'calendar'} />
          <NavItem view="medications" icon={Pill} label="Medications" active={currentView === 'medications'} />
          <NavItem view="sos" icon={AlertTriangle} label="Emergency SOS" active={currentView === 'sos'} isDanger={true} />
        </nav>

        <div className="my-6">
            <button 
                onClick={onVoiceClick}
                className="w-full bg-primary hover:bg-blue-600 text-white p-4 rounded-xl flex items-center justify-center gap-3 shadow-lg shadow-blue-500/25 transition-all hover:scale-105"
            >
                <Mic className="animate-pulse" />
                <span className="font-bold">Voice Command</span>
            </button>
        </div>

        <div className="space-y-2 border-t border-border pt-6">
          <NavItem view="settings" icon={Settings} label="Settings" active={currentView === 'settings'} />
          <button onClick={onLogout} className="w-full flex items-center gap-4 px-4 py-3 rounded-xl text-muted hover:text-red-400 hover:bg-red-500/10 transition-all">
            <LogOut size={20} />
            <span className="font-medium">Logout</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto h-screen pb-24 md:pb-0 relative bg-background">
        {children}
      </main>

      {/* Mobile Bottom Nav */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 bg-surface border-t border-border p-4 z-40 safe-area-pb print:hidden">
        <div className="flex justify-between items-center px-4">
            <button onClick={() => onChangeView('dashboard')} className={`flex flex-col items-center gap-1 ${currentView === 'dashboard' ? 'text-primary' : 'text-muted'}`}>
                <Home size={24} />
                <span className="text-[10px]">Home</span>
            </button>
            <button onClick={() => onChangeView('calendar')} className={`flex flex-col items-center gap-1 ${currentView === 'calendar' ? 'text-primary' : 'text-muted'}`}>
                <Calendar size={24} />
                <span className="text-[10px]">Calendar</span>
            </button>
            <div className="relative -top-8">
                <button 
                    onClick={onVoiceClick}
                    className="w-16 h-16 rounded-full bg-primary shadow-xl shadow-blue-500/40 flex items-center justify-center text-white hover:scale-110 transition-transform"
                >
                    <Mic size={32} />
                </button>
                <span className="absolute -bottom-5 left-1/2 -translate-x-1/2 text-on-surface text-xs font-medium">Voice</span>
            </div>
            <button onClick={() => onChangeView('settings')} className={`flex flex-col items-center gap-1 ${currentView === 'settings' ? 'text-primary' : 'text-muted'}`}>
                <Settings size={24} />
                <span className="text-[10px]">Settings</span>
            </button>
            <button onClick={() => onChangeView('sos')} className={`flex flex-col items-center gap-1 ${currentView === 'sos' ? 'text-red-500' : 'text-muted'}`}>
                <AlertTriangle size={24} />
                <span className="text-[10px] text-red-500">SOS</span>
            </button>
        </div>
      </div>
    </div>
  );
};

export default Layout;
