import React from 'react';
import Sidebar from '../components/Sidebar';
import TopNav from '../components/TopNav';
import { useAuth } from '../context/AuthContext';
import { Settings as SettingsIcon, User, Store, Shield, Database, Check } from 'lucide-react';

export default function Settings() {
  const { user } = useAuth();

  return (
    <div className="flex bg-slate-50 min-h-screen">
      <Sidebar />
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <TopNav title="Store Settings" />
        <main className="flex-1 p-6 lg:p-8 max-w-4xl mx-auto w-full">
          <div className="mb-6">
            <h2 className="text-2xl font-bold text-gray-900">System & Store Preferences</h2>
            <p className="text-xs text-gray-500 mt-1">
              Store configuration, threshold alerts, and operator profiles.
            </p>
          </div>

          <div className="space-y-6">
            <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm">
              <h3 className="text-sm font-bold text-gray-900 uppercase tracking-wider mb-4 flex items-center space-x-2">
                <Store size={18} className="text-amber-500" />
                <span>Store Profile</span>
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1">Store Name</label>
                  <p className="font-bold text-gray-900">THREADS – Men's Wear Boutique</p>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1">Active Operator</label>
                  <p className="font-bold text-gray-900">{user?.name || 'Administrator'} ({user?.email})</p>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1">Role Permission</label>
                  <p className="font-bold text-amber-600 capitalize">{user?.role || 'Store Owner'}</p>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1">Currency</label>
                  <p className="font-bold text-gray-900">INR (₹)</p>
                </div>
              </div>
            </div>

            <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm">
              <h3 className="text-sm font-bold text-gray-900 uppercase tracking-wider mb-4 flex items-center space-x-2">
                <Database size={18} className="text-blue-500" />
                <span>System Architecture Status</span>
              </h3>
              <div className="space-y-3">
                <div className="flex items-center justify-between p-3 bg-emerald-50 border border-emerald-200 rounded-xl">
                  <div className="flex items-center space-x-2">
                    <Check size={16} className="text-emerald-600" />
                    <span className="text-xs font-bold text-emerald-900">Backend API</span>
                  </div>
                  <span className="text-xs font-mono font-semibold text-emerald-700">http://localhost:5000</span>
                </div>
                <div className="flex items-center justify-between p-3 bg-emerald-50 border border-emerald-200 rounded-xl">
                  <div className="flex items-center space-x-2">
                    <Check size={16} className="text-emerald-600" />
                    <span className="text-xs font-bold text-emerald-900">Frontend Client</span>
                  </div>
                  <span className="text-xs font-mono font-semibold text-emerald-700">http://localhost:5173</span>
                </div>
                <div className="flex items-center justify-between p-3 bg-emerald-50 border border-emerald-200 rounded-xl">
                  <div className="flex items-center space-x-2">
                    <Check size={16} className="text-emerald-600" />
                    <span className="text-xs font-bold text-emerald-900">Database Engine</span>
                  </div>
                  <span className="text-xs font-semibold text-emerald-700">MongoDB Active & Connected</span>
                </div>
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}

