import React, { useState, useEffect } from 'react';
import Sidebar from '../components/Sidebar';
import TopNav from '../components/TopNav';
import api from '../utils/api';
import toast from 'react-hot-toast';
import { Bell, AlertTriangle, PackageX, Sparkles, Plus, Check } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export default function StockAlerts() {
  const navigate = useNavigate();
  const [alerts, setAlerts] = useState({ lowStock: [], outOfStock: [], matches: [] });
  const [loading, setLoading] = useState(true);

  const fetchAlerts = async () => {
    try {
      const { data } = await api.get('/dashboard/notifications');
      setAlerts(data || { lowStock: [], outOfStock: [], matches: [] });
    } catch (err) {
      toast.error('Failed to load alert notifications');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAlerts();
  }, []);

  return (
    <div className="flex bg-slate-50 min-h-screen">
      <Sidebar />
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <TopNav title="Stock Alerts" />
        <main className="flex-1 p-6 lg:p-8 max-w-7xl mx-auto w-full">
          <div className="mb-6">
            <h2 className="text-2xl font-bold text-gray-900">Inventory Alerts & Restock Signals</h2>
            <p className="text-xs text-gray-500 mt-1">
              Active low-stock warnings, zero-inventory shortages, and satisfied customer demands.
            </p>
          </div>

          <div className="space-y-6">
            {/* Matches */}
            {alerts.matches?.length > 0 && (
              <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-6">
                <div className="flex items-center space-x-2 text-emerald-800 font-bold mb-3">
                  <Sparkles size={18} />
                  <h3 className="text-sm uppercase tracking-wider">Demand Matches (Garments Arrived)</h3>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {alerts.matches.map((m, idx) => (
                    <div key={idx} className="bg-white rounded-xl p-4 border border-emerald-200/80 shadow-sm flex items-center justify-between">
                      <div>
                        <p className="text-sm font-bold text-gray-900">
                          {m.product.companyName} - {m.product.productType}
                        </p>
                        <p className="text-xs text-gray-500">
                          Size {m.product.size}, {m.product.colour} | Location: {m.product.rackLocation}
                        </p>
                      </div>
                      <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800">
                        {m.demandCount} Customers Waiting
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Out of Stock */}
            <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center space-x-2 text-red-600 font-bold">
                  <PackageX size={18} />
                  <h3 className="text-sm uppercase tracking-wider">Out of Stock (Zero Inventory)</h3>
                </div>
                <span className="text-xs px-2.5 py-0.5 rounded-full bg-red-100 text-red-800 font-bold">
                  {alerts.outOfStock?.length || 0} Critical
                </span>
              </div>
              <div className="divide-y divide-gray-100">
                {alerts.outOfStock?.length === 0 ? (
                  <p className="text-xs text-gray-400 py-3">No products are completely out of stock.</p>
                ) : (
                  alerts.outOfStock.map((item) => (
                    <div key={item._id} className="py-3.5 flex items-center justify-between">
                      <div>
                        <p className="text-sm font-bold text-gray-900">
                          {item.companyName} {item.productType}
                        </p>
                        <p className="text-xs text-gray-500">
                          Size: {item.size} | Color: {item.colour}
                        </p>
                      </div>
                      <button
                        onClick={() => navigate('/inventory/add')}
                        className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-amber-400 rounded-lg text-xs font-semibold flex items-center space-x-1"
                      >
                        <Plus size={14} />
                        <span>Restock</span>
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Low Stock */}
            <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center space-x-2 text-amber-600 font-bold">
                  <AlertTriangle size={18} />
                  <h3 className="text-sm uppercase tracking-wider">Low Stock Warnings</h3>
                </div>
                <span className="text-xs px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 font-bold">
                  {alerts.lowStock?.length || 0} Low Stock
                </span>
              </div>
              <div className="divide-y divide-gray-100">
                {alerts.lowStock?.length === 0 ? (
                  <p className="text-xs text-gray-400 py-3">All inventory items are well stocked above threshold.</p>
                ) : (
                  alerts.lowStock.map((item) => (
                    <div key={item._id} className="py-3.5 flex items-center justify-between">
                      <div>
                        <p className="text-sm font-bold text-gray-900">
                          {item.companyName} {item.productType}
                        </p>
                        <p className="text-xs text-gray-500">
                          Size: {item.size} | Colour: {item.colour} | Minimum Threshold: {item.minimumStockLevel || 5}
                        </p>
                      </div>
                      <div className="flex items-center space-x-3">
                        <span className="text-xs font-bold text-amber-700 bg-amber-50 px-2.5 py-1 rounded-lg border border-amber-200">
                          Only {item.quantity} left
                        </span>
                        <button
                          onClick={() => navigate('/inventory/add')}
                          className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg text-xs font-semibold"
                        >
                          Add More
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}

