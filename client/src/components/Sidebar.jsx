import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Boxes,
  PlusCircle,
  Users,
  ShoppingCart,
  Bell,
  BarChart3,
  Settings,
  ChevronLeft,
  ChevronRight,
  LogOut,
  Shirt,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Sidebar() {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(true);
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const navItems = [
    { name: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
    { name: 'Inventory', path: '/inventory', icon: Boxes },
    { name: 'Add New Stock', path: '/inventory/add', icon: PlusCircle },
    { name: 'Customer Demands', path: '/demands', icon: Users },
    { name: 'Sales', path: '/sales', icon: ShoppingCart },
    { name: 'Stock Alerts', path: '/alerts', icon: Bell },
    { name: 'Reports', path: '/reports', icon: BarChart3 },
    { name: 'Settings', path: '/settings', icon: Settings },
  ];

  return (
    <aside
      className={`bg-slate-900 text-white transition-all duration-300 ${
        open ? 'w-64' : 'w-20'
      } h-screen sticky top-0 flex flex-col z-30 shadow-xl border-r border-slate-800`}
    >
      {/* Brand Header */}
      <div className="flex items-center justify-between px-4 py-5 border-b border-slate-800">
        <Link to="/dashboard" className="flex items-center space-x-3 overflow-hidden">
          <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-500/30 flex items-center justify-center text-amber-400 shrink-0">
            <Shirt size={22} />
          </div>
          {open && (
            <div className="flex flex-col">
              <span className="font-extrabold text-lg tracking-wider text-amber-400">THREADS</span>
              <span className="text-[10px] uppercase tracking-widest text-slate-400">Men's Retail OS</span>
            </div>
          )}
        </Link>
        <button
          onClick={() => setOpen(!open)}
          className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
          aria-label="Toggle sidebar"
        >
          {open ? <ChevronLeft size={18} /> : <ChevronRight size={18} />}
        </button>
      </div>

      {/* Nav items */}
      <nav className="flex-1 px-3 py-4 space-y-1.5 overflow-y-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.name}
              to={item.path}
              className={({ isActive }) =>
                `flex items-center px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-amber-500 text-slate-950 font-semibold shadow-md shadow-amber-500/20'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`
              }
            >
              <Icon size={20} className="shrink-0" />
              {open && <span className="ml-3 truncate">{item.name}</span>}
            </NavLink>
          );
        })}
      </nav>

      {/* Footer Profile & Logout */}
      <div className="p-3 border-t border-slate-800 bg-slate-950/40">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3 overflow-hidden">
            <div className="w-9 h-9 bg-gradient-to-tr from-amber-500 to-amber-300 rounded-xl flex items-center justify-center text-slate-950 font-bold text-sm shrink-0">
              {user?.name ? user.name[0].toUpperCase() : 'U'}
            </div>
            {open && (
              <div className="overflow-hidden">
                <p className="text-sm font-medium text-white truncate">{user?.name || 'Store Manager'}</p>
                <p className="text-xs text-slate-400 truncate capitalize">{user?.role || 'Staff'}</p>
              </div>
            )}
          </div>
          {open ? (
            <button
              onClick={handleLogout}
              title="Logout"
              className="p-2 text-slate-400 hover:text-red-400 hover:bg-slate-800 rounded-lg transition"
            >
              <LogOut size={18} />
            </button>
          ) : null}
        </div>
      </div>
    </aside>
  );
}
