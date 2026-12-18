import React, { useState, useEffect, useCallback } from 'react';
import { Bell, Search, AlertTriangle, PackageX, Sparkles, LogOut, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import api from '../utils/api';

export default function TopNav({ title = 'Dashboard' }) {
  const { user, logout } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [open, setOpen] = useState(false);

  const fetchNotifications = useCallback(async () => {
    try {
      const { data } = await api.get('/dashboard/notifications');
      const combined = [];
      data.lowStock?.forEach((item) =>
        combined.push({
          type: 'low',
          title: 'Low Stock Alert',
          message: `${item.companyName} - ${item.productType} (${item.colour}, Size ${item.size}) has only ${item.quantity} left in Rack ${item.rackLocation || 'Store'}.`,
        })
      );
      data.outOfStock?.forEach((item) =>
        combined.push({
          type: 'out',
          title: 'Out of Stock',
          message: `${item.companyName} - ${item.productType} (${item.colour}, Size ${item.size}) is completely out of stock!`,
        })
      );
      data.matches?.forEach((m) =>
        combined.push({
          type: 'match',
          title: 'Demand Matched!',
          message: `New stock arrived for ${m.product.companyName} ${m.product.productType}! ${m.demandCount} customer inquiries were waiting.`,
        })
      );
      setNotifications(combined);
    } catch (e) {
      // Ignored or handled globally
    }
  }, []);

  useEffect(() => {
    fetchNotifications();
    window.addEventListener('threads:inventory-updated', fetchNotifications);
    return () => window.removeEventListener('threads:inventory-updated', fetchNotifications);
  }, [fetchNotifications]);

  const today = new Date().toLocaleDateString('en-US', {
    weekday: 'short',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });

  return (
    <header className="flex items-center justify-between bg-white border-b border-gray-200 px-6 py-3.5 sticky top-0 z-20 shadow-sm">
      <div className="flex items-center space-x-4 flex-1">
        <h1 className="text-xl font-bold text-gray-900 tracking-tight">{title}</h1>
        <div className="relative max-w-xs w-full hidden sm:block ml-4">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="Search stock, racks, sales..."
            className="w-full pl-9 pr-3 py-1.5 text-sm bg-gray-50 border border-gray-200 rounded-lg text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500"
          />
        </div>
      </div>

      <div className="flex items-center space-x-4">
        <span className="text-xs font-medium text-gray-500 bg-gray-100 px-2.5 py-1 rounded-md hidden md:inline-block">
          {today}
        </span>

        {/* Notifications */}
        <div className="relative">
          <button
            onClick={() => setOpen(!open)}
            className="relative p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition"
            aria-label="Notifications"
          >
            <Bell size={20} />
            {notifications.length > 0 && (
              <span className="absolute top-1 right-1 bg-red-500 text-white font-bold rounded-full text-[10px] w-4 h-4 flex items-center justify-center ring-2 ring-white">
                {notifications.length}
              </span>
            )}
          </button>

          {open && (
            <div className="absolute right-0 top-12 w-80 sm:w-96 bg-white rounded-xl shadow-xl border border-gray-200 z-50 overflow-hidden">
              <div className="px-4 py-3 bg-gray-50 border-b border-gray-200 flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-gray-700">Notifications</span>
                <span className="text-xs bg-amber-100 text-amber-800 font-semibold px-2 py-0.5 rounded-full">
                  {notifications.length} Alerts
                </span>
              </div>
              <div className="max-h-80 overflow-y-auto divide-y divide-gray-100">
                {notifications.length === 0 ? (
                  <p className="p-4 text-center text-sm text-gray-500">All inventory levels healthy. No alerts!</p>
                ) : (
                  notifications.map((n, idx) => (
                    <div key={idx} className="p-3.5 hover:bg-gray-50 flex items-start space-x-3 transition">
                      <div className="shrink-0 mt-0.5">
                        {n.type === 'match' ? (
                          <div className="w-7 h-7 rounded-lg bg-emerald-100 text-emerald-600 flex items-center justify-center">
                            <Sparkles size={16} />
                          </div>
                        ) : n.type === 'out' ? (
                          <div className="w-7 h-7 rounded-lg bg-red-100 text-red-600 flex items-center justify-center">
                            <PackageX size={16} />
                          </div>
                        ) : (
                          <div className="w-7 h-7 rounded-lg bg-amber-100 text-amber-600 flex items-center justify-center">
                            <AlertTriangle size={16} />
                          </div>
                        )}
                      </div>
                      <div className="flex-1">
                        <p className="text-xs font-semibold text-gray-900">{n.title}</p>
                        <p className="text-xs text-gray-600 mt-0.5 leading-relaxed">{n.message}</p>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* User Badge */}
        <div className="flex items-center space-x-3 pl-2 border-l border-gray-200">
          <div className="w-8 h-8 rounded-full bg-slate-900 text-amber-400 font-bold text-xs flex items-center justify-center ring-2 ring-amber-400/20">
            {user?.name ? user.name[0].toUpperCase() : 'A'}
          </div>
          <span className="text-sm font-semibold text-gray-800 hidden sm:inline-block">
            {user?.name || 'Administrator'}
          </span>
        </div>
      </div>
    </header>
  );
}
