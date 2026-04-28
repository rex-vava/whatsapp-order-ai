import { Outlet, Link, useLocation } from 'react-router-dom';
import { LayoutDashboard, MessageSquare, Utensils, Settings, LogIn, LogOut } from 'lucide-react';
import { motion } from 'motion/react';
import { useAuth } from '../../lib/AuthContext';

export function Layout() {
  const location = useLocation();
  const { user, login, logout } = useAuth();

  const navItems = [
    { path: '/dashboard', label: 'Orders', icon: LayoutDashboard },
    { path: '/simulator', label: 'Simulator', icon: MessageSquare },
    { path: '/menu', label: 'Menu', icon: Utensils },
  ];

  return (
    <div className="min-h-screen bg-[#FDFDFB] text-[#141414] font-sans selection:bg-[#141414] selection:text-white">
      <nav className="fixed left-0 top-0 h-full w-20 flex flex-col items-center py-8 border-r border-[#141414]/10 bg-white z-50">
        <div className="mb-12">
          <div className="w-10 h-10 bg-[#141414] rounded-lg flex items-center justify-center text-white font-bold text-xl">
            V
          </div>
        </div>
        <div className="flex-1 flex flex-col gap-8">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path;
            return (
              <Link 
                key={item.path} 
                to={item.path}
                className="relative group p-2"
              >
                <Icon 
                  size={24} 
                  className={`transition-colors duration-300 ${isActive ? 'text-[#141414]' : 'text-[#A0A0A0] group-hover:text-[#141414]'}`} 
                />
                {isActive && (
                  <motion.div 
                    layoutId="activeNav"
                    className="absolute left-[-20px] top-1/2 -translate-y-1/2 w-1 h-6 bg-[#141414] rounded-r-full"
                  />
                )}
                <span className="absolute left-20 bg-[#141414] text-white text-[10px] px-2 py-1 rounded opacity-0 pointer-events-none group-hover:opacity-100 transition-opacity uppercase tracking-widest whitespace-nowrap">
                  {item.label}
                </span>
              </Link>
            );
          })}
        </div>
        <div className="mt-auto flex flex-col gap-6 items-center">
          {user ? (
            <button 
              onClick={() => logout()}
              className="relative group p-2 text-[#A0A0A0] hover:text-red-500 transition-colors"
            >
              {user.photoURL ? (
                <img src={user.photoURL} alt={user.displayName || ''} className="w-6 h-6 rounded-full" referrerPolicy="no-referrer" />
              ) : (
                <LogOut size={22} />
              )}
              <span className="absolute left-20 bg-[#141414] text-white text-[10px] px-2 py-1 rounded opacity-0 pointer-events-none group-hover:opacity-100 transition-opacity uppercase tracking-widest whitespace-nowrap">
                Logout
              </span>
            </button>
          ) : (
            <button 
              onClick={() => login()}
              className="relative group p-2 text-[#A0A0A0] hover:text-[#141414] transition-colors"
            >
              <LogIn size={22} />
              <span className="absolute left-20 bg-[#141414] text-white text-[10px] px-2 py-1 rounded opacity-0 pointer-events-none group-hover:opacity-100 transition-opacity uppercase tracking-widest whitespace-nowrap">
                Login
              </span>
            </button>
          )}
          <button className="text-[#A0A0A0] hover:text-[#141414] transition-colors">
            <Settings size={22} />
          </button>
        </div>
      </nav>

      <main className="pl-20 min-h-screen">
        <Outlet />
      </main>
    </div>
  );
}
