import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { useSocket } from '../../context/SocketContext';

const navItems = [
  { to: '/', label: 'Dashboard', icon: '◈' },
  { to: '/students', label: 'Students', icon: '◉' },
  { to: '/classes', label: 'Classes', icon: '▦' },
  { to: '/attendance', label: 'Attendance', icon: '◎' },
  { to: '/reports', label: 'Reports', icon: '▤' },
];

export const AppLayout = ({ toastSlot }) => {
  const { connected } = useSocket() || {};

  return (
    <div className="flex h-screen bg-slate-950 overflow-hidden">
      {/* Sidebar */}
      <aside className="w-56 shrink-0 bg-slate-950 border-r border-slate-800/60 flex flex-col">
        {/* Logo */}
        <div className="px-5 py-5 border-b border-slate-800/60">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-md bg-teal-500 flex items-center justify-center text-slate-950 text-sm font-bold">
              B
            </div>
            <div>
              <div className="text-slate-100 text-sm font-semibold font-mono leading-tight">Attend</div>
              <div className="text-slate-600 text-[10px] font-mono">Bluetooth System</div>
            </div>
          </div>
        </div>

        {/* Nav */}
        <nav className="flex-1 px-3 py-4 flex flex-col gap-0.5">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-mono transition-all duration-100 ${
                  isActive
                    ? 'bg-teal-500/10 text-teal-400 border border-teal-500/20'
                    : 'text-slate-500 hover:text-slate-300 hover:bg-slate-800/50 border border-transparent'
                }`
              }
            >
              <span className="text-base leading-none">{item.icon}</span>
              {item.label}
            </NavLink>
          ))}
        </nav>

        {/* Connection status */}
        <div className="px-5 py-4 border-t border-slate-800/60">
          <div className="flex items-center gap-2">
            <div className={`w-1.5 h-1.5 rounded-full ${connected ? 'bg-teal-400' : 'bg-slate-600'}`} />
            <span className="text-xs font-mono text-slate-600">
              {connected ? 'Live' : 'Offline'}
            </span>
          </div>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 overflow-y-auto">
        <Outlet />
      </main>

      {toastSlot}
    </div>
  );
};
