import React, { useState, useEffect } from 'react';
import Sidebar from '../components/Sidebar';
import TopNav from '../components/TopNav';
import api from '../utils/api';
import toast from 'react-hot-toast';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { BarChart3, TrendingUp, DollarSign, Package, Download } from 'lucide-react';

const COLORS = ['#d97706', '#2563eb', '#10b981', '#8b5cf6', '#ec4899', '#64748b'];

export default function Reports() {
  const [salesOverview, setSalesOverview] = useState([]);
  const [inventoryDist, setInventoryDist] = useState([]);
  const [stats, setStats] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadAnalytics = async () => {
    setLoading(true);
    setError('');
    try {
      const [salesRes, distRes, statsRes] = await Promise.all([
        api.get('/dashboard/sales-overview', { params: { period: '30days' } }),
        api.get('/dashboard/inventory-distribution'),
        api.get('/dashboard/stats'),
      ]);
      setSalesOverview(Array.isArray(salesRes.data) ? salesRes.data : []);
      setInventoryDist(Array.isArray(distRes.data) ? distRes.data : []);
      setStats(statsRes.data || {});
    } catch (e) {
      setError('Failed to load analytical reports.');
      toast.error('Failed to load analytical reports');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAnalytics();
  }, []);

  return (
    <div className="flex bg-slate-50 min-h-screen">
      <Sidebar />
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <TopNav title="Reports & Analytics" />
        <main className="flex-1 p-6 lg:p-8 max-w-7xl mx-auto w-full">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-2xl font-bold text-gray-900">Store Performance & Inventory Reports</h2>
              <p className="text-xs text-gray-500 mt-1">
                Visual analysis of sales volume, revenue, and category distribution.
              </p>
            </div>
            <button
              onClick={() => window.print()}
              className="inline-flex items-center space-x-2 px-4 py-2 border border-gray-300 rounded-xl text-xs font-semibold text-gray-700 hover:bg-white bg-gray-50 shadow-sm"
            >
              <Download size={15} />
              <span>Print / Export PDF</span>
            </button>
          </div>

          {error && (
            <div className="mb-6 bg-red-50 border border-red-200 text-red-800 rounded-xl p-4 flex items-center justify-between">
              <span className="text-sm">{error}</span>
              <button
                onClick={loadAnalytics}
                className="px-3 py-1.5 bg-red-600 text-white text-xs font-semibold rounded-lg hover:bg-red-700"
              >
                Retry
              </button>
            </div>
          )}

          {loading ? (
            <div className="bg-white border border-gray-200 rounded-2xl p-12 text-center text-sm text-gray-500">
              Loading analytical reports...
            </div>
          ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
            {/* Sales Volume / Revenue Chart */}
            <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm">
              <h3 className="text-sm font-bold text-gray-900 uppercase tracking-wider mb-4 flex items-center space-x-2">
                <TrendingUp size={16} className="text-amber-500" />
                <span>Sales Revenue Trend (Last 30 Days)</span>
              </h3>
              <div className="h-72 w-full flex items-center justify-center">
                {salesOverview.length === 0 ? (
                  <p className="text-sm text-gray-400">No sales recorded in this period.</p>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={salesOverview}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                      <XAxis dataKey="date" stroke="#94a3b8" fontSize={11} />
                      <YAxis stroke="#94a3b8" fontSize={11} />
                      <Tooltip
                        contentStyle={{ backgroundColor: '#0f172a', borderRadius: '8px', color: '#fff', fontSize: '12px' }}
                      />
                      <Bar dataKey="revenue" fill="#d97706" radius={[6, 6, 0, 0]} name="Revenue (₹)" />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>

            {/* Inventory Distribution */}
            <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm">
              <h3 className="text-sm font-bold text-gray-900 uppercase tracking-wider mb-4 flex items-center space-x-2">
                <Package size={16} className="text-blue-500" />
                <span>Inventory by Product Type</span>
              </h3>
              <div className="h-72 w-full flex items-center justify-center">
                {inventoryDist.length === 0 ? (
                  <p className="text-sm text-gray-400">No inventory distribution data available.</p>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={inventoryDist}
                        dataKey="count"
                        nameKey="type"
                        cx="50%"
                        cy="50%"
                        outerRadius={95}
                        label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                        labelLine={false}
                      >
                        {inventoryDist.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>
          </div>
          )}
        </main>
      </div>
    </div>
  );
}

