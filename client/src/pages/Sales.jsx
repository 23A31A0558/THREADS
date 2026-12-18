import React, { useState, useEffect } from 'react';
import Sidebar from '../components/Sidebar';
import TopNav from '../components/TopNav';
import StatCard from '../components/StatCard';
import QuickSaleModal from '../components/QuickSaleModal';
import api from '../utils/api';
import toast from 'react-hot-toast';
import {
  ShoppingCart,
  DollarSign,
  TrendingUp,
  Search,
  Plus,
  RotateCcw,
  Ban,
  CheckCircle2,
  Calendar,
  Zap,
} from 'lucide-react';

export default function Sales() {
  const [sales, setSales] = useState([]);
  const [stats, setStats] = useState({
    todaySales: 0,
    todayRevenue: 0,
    totalSales: 0,
    totalRevenue: 0,
    monthRevenue: 0,
  });
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [quickSaleOpen, setQuickSaleOpen] = useState(false);

  // New sale state
  const [products, setProducts] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [quantitySold, setQuantitySold] = useState(1);
  const [submitting, setSubmitting] = useState(false);

  const fetchSalesData = async () => {
    try {
      const [salesRes, statsRes] = await Promise.all([
        api.get('/sales'),
        api.get('/sales/stats'),
      ]);
      setSales(salesRes.data?.sales || salesRes.data || []);
      setStats(statsRes.data || {});
    } catch (err) {
      toast.error('Failed to load sales information');
    } finally {
      setLoading(false);
    }
  };

  const searchProducts = async (q) => {
    setSearchQuery(q);
    try {
      const params = { limit: 8 };
      if (q && q.trim()) params.q = q.trim();
      const { data } = await api.get('/products', { params });
      setProducts(data.products || []);
    } catch (e) {
      // Ignore
    }
  };

  useEffect(() => {
    fetchSalesData();
  }, []);

  const handleRecordSale = async (e) => {
    e.preventDefault();
    if (!selectedProduct) {
      toast.error('Please search and select a garment first');
      return;
    }
    if (quantitySold > selectedProduct.quantity) {
      toast.error(`Only ${selectedProduct.quantity} units available in stock!`);
      return;
    }

    setSubmitting(true);
    try {
      await api.post('/sales', {
        productId: selectedProduct._id,
        quantitySold: parseInt(quantitySold, 10),
        saleSource: 'STANDARD',
      });
      toast.success('Sale transaction recorded and inventory deducted!');
      window.dispatchEvent(new CustomEvent('threads:inventory-updated'));
      setModalOpen(false);
      setSelectedProduct(null);
      setQuantitySold(1);
      setSearchQuery('');
      setProducts([]);
      fetchSalesData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not record sale');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancelSale = async (saleId) => {
    if (!window.confirm('Cancel this sale transaction?')) return;
    try {
      await api.post(`/sales/${saleId}/cancel`);
      toast.success('Sale cancelled');
      fetchSalesData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to cancel sale');
    }
  };

  const handleReturnSale = async (saleId) => {
    if (!window.confirm('Process return and restock garment?')) return;
    try {
      await api.post(`/sales/${saleId}/return`, { condition: 'good' });
      toast.success('Sale returned and item restocked into inventory');
      fetchSalesData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to process return');
    }
  };

  return (
    <div className="flex bg-slate-50 min-h-screen">
      <Sidebar />
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <TopNav title="Sales Management" />
        <main className="flex-1 p-6 lg:p-8 max-w-7xl mx-auto w-full">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
            <div>
              <h2 className="text-2xl font-bold text-gray-900">Sales Transactions & POS</h2>
              <p className="text-xs text-gray-500 mt-1">
                Record transactions, generate bills, and automatically adjust inventory stock.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => setQuickSaleOpen(true)}
                className="inline-flex items-center space-x-2 px-4 py-2.5 bg-[#879078] hover:bg-[#747D66] text-white font-semibold rounded-xl text-sm transition shadow-sm"
              >
                <Zap size={17} />
                <span>Quick Sale</span>
              </button>
              <button
                onClick={() => {
                  setModalOpen(true);
                  searchProducts('');
                }}
                className="inline-flex items-center space-x-2 px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-amber-400 font-semibold rounded-xl text-sm transition shadow-sm"
              >
                <Plus size={18} />
                <span>+ Record New Sale</span>
              </button>
            </div>
          </div>

          {/* Metric Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            <StatCard
              label="Sales Today"
              value={stats.todaySales || 0}
              iconName="ShoppingCart"
              bgColor="bg-blue-600"
            />
            <StatCard
              label="Revenue Today"
              value={`₹${(stats.todayRevenue || 0).toLocaleString()}`}
              iconName="DollarSign"
              bgColor="bg-emerald-600"
            />
            <StatCard
              label="Total Transactions"
              value={stats.totalSales || sales.length}
              iconName="TrendingUp"
              bgColor="bg-indigo-600"
            />
            <StatCard
              label="Revenue This Month"
              value={`₹${(stats.monthRevenue || stats.totalRevenue || 0).toLocaleString()}`}
              iconName="Calendar"
              bgColor="bg-amber-600"
            />
          </div>

          {/* Sales History Table */}
          <div className="bg-white border border-gray-200 rounded-2xl shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
              <h3 className="text-sm font-bold text-gray-900 uppercase tracking-wider">Recent Sales Receipts</h3>
              <span className="text-xs text-gray-500">{sales.length} records logged</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm text-gray-600">
                <thead className="bg-gray-50 text-xs uppercase tracking-wider text-gray-500 border-b border-gray-200">
                  <tr>
                    <th className="px-5 py-3.5">Product &amp; Category</th>
                    <th className="px-5 py-3.5">Size / Colour</th>
                    <th className="px-5 py-3.5">Qty Sold</th>
                    <th className="px-5 py-3.5">Unit Price</th>
                    <th className="px-5 py-3.5">Total Amount</th>
                    <th className="px-5 py-3.5">Date &amp; Time</th>
                    <th className="px-5 py-3.5">Source / Status</th>
                    <th className="px-5 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {sales.length === 0 ? (
                    <tr>
                      <td colSpan="8" className="text-center py-8 text-gray-400">
                        No sales recorded yet. Click "Quick Sale" or "+ Record New Sale" to start billing!
                      </td>
                    </tr>
                  ) : (
                    sales.map((sale) => {
                      const snap = sale.productSnapshot || {};
                      const prod = sale.productId || {};
                      const companyName = snap.companyName || prod.companyName || 'Stock Garment';
                      const productType = snap.productType || prod.productType || "Men's Wear";
                      const size = snap.size || prod.size || 'N/A';
                      const colour = snap.colour || prod.colour || '—';
                      const category = snap.clothingCategory || prod.clothingCategory || '—';
                      const totalAmt = Number(sale.totalAmount ?? sale.quantitySold * sale.unitPrice ?? 0);
                      const saleTime = sale.saleDate || sale.createdAt;
                      return (
                        <tr key={sale._id} className="hover:bg-gray-50/80 transition">
                          <td className="px-5 py-4">
                            <div className="font-semibold text-gray-900">
                              {companyName}{' '}
                              <span className="text-xs font-normal text-gray-500">
                                — {productType}
                              </span>
                            </div>
                            <span className="inline-block mt-0.5 text-[11px] text-gray-500">
                              {category}
                            </span>
                          </td>
                          <td className="px-5 py-4 text-xs text-gray-700">
                            Size {size}, {colour}
                          </td>
                          <td className="px-5 py-4 font-bold text-gray-900">{sale.quantitySold}</td>
                          <td className="px-5 py-4">₹{Number(sale.unitPrice || 0).toLocaleString('en-IN')}</td>
                          <td className="px-5 py-4 font-bold text-emerald-700">
                            ₹{totalAmt.toLocaleString('en-IN')}
                          </td>
                          <td className="px-5 py-4 text-xs text-gray-500 whitespace-nowrap">
                            {saleTime
                              ? new Date(saleTime).toLocaleString('en-IN', {
                                  day: '2-digit',
                                  month: 'short',
                                  year: 'numeric',
                                  hour: '2-digit',
                                  minute: '2-digit',
                                })
                              : '—'}
                          </td>
                          <td className="px-5 py-4">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span
                                className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold ${
                                  sale.status === 'completed'
                                    ? 'bg-emerald-100 text-emerald-800'
                                    : sale.status === 'returned'
                                    ? 'bg-amber-100 text-amber-800'
                                    : 'bg-red-100 text-red-800'
                                }`}
                              >
                                {sale.status || 'completed'}
                              </span>
                              {sale.saleSource === 'QUICK_SALE' && (
                                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#DCE4D8] text-[#4A553D]">
                                  QUICK_SALE
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="px-5 py-4 text-right space-x-2 whitespace-nowrap">
                            {sale.status === 'completed' && (
                              <>
                                <button
                                  onClick={() => handleReturnSale(sale._id)}
                                  title="Process return & restock"
                                  className="p-1.5 text-gray-500 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition"
                                >
                                  <RotateCcw size={16} />
                                </button>
                                <button
                                  onClick={() => handleCancelSale(sale._id)}
                                  title="Cancel receipt"
                                  className="p-1.5 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition"
                                >
                                  <Ban size={16} />
                                </button>
                              </>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Record Sale Modal */}
          {modalOpen && (
            <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
              <div className="bg-white rounded-2xl shadow-2xl border border-gray-200 max-w-xl w-full p-6 max-h-[90vh] overflow-y-auto">
                <div className="flex items-center justify-between pb-4 border-b border-gray-200">
                  <h3 className="text-lg font-bold text-gray-900">Record Store Sale (POS)</h3>
                  <button
                    onClick={() => setModalOpen(false)}
                    className="text-gray-400 hover:text-gray-700 text-sm font-bold"
                  >
                    ✕
                  </button>
                </div>

                <form onSubmit={handleRecordSale} className="mt-4 space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">
                      Search Stock by Brand, Type or Size
                    </label>
                    <div className="relative">
                      <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                      <input
                        type="text"
                        placeholder="Type 'CnC', 'Shirt', 'Raymond', or '32'..."
                        value={searchQuery}
                        onChange={(e) => searchProducts(e.target.value)}
                        className="w-full pl-9 pr-3 py-2 text-sm bg-gray-50 border border-gray-200 rounded-lg text-gray-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
                      />
                    </div>
                  </div>

                  {/* Matching Products List */}
                  {products.length > 0 && (
                    <div className="border border-gray-200 rounded-xl max-h-48 overflow-y-auto divide-y divide-gray-100 bg-gray-50/50">
                      {products.map((p) => (
                        <div
                          key={p._id}
                          onClick={() => {
                            setSelectedProduct(p);
                            setProducts([]);
                          }}
                          className={`p-3 cursor-pointer hover:bg-amber-50/60 transition flex items-center justify-between ${
                            selectedProduct?._id === p._id ? 'bg-amber-100/60 font-semibold' : ''
                          }`}
                        >
                          <div>
                            <p className="text-xs font-bold text-gray-900">
                              {p.companyName} - {p.productType}
                            </p>
                            <p className="text-[11px] text-gray-500">
                              Size: {p.size} | Color: {p.colour} | Rack: {p.rackLocation}
                            </p>
                          </div>
                          <div className="text-right">
                            <p className="text-xs font-bold text-emerald-600">₹{p.price}</p>
                            <p className="text-[10px] text-gray-500">{p.quantity} in stock</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Selected Garment Card */}
                  {selectedProduct && (
                    <div className="p-4 bg-amber-50/80 border border-amber-200 rounded-xl">
                      <span className="text-[10px] uppercase font-bold tracking-wider text-amber-800">
                        Garment Selected for Billing
                      </span>
                      <div className="mt-1 flex items-center justify-between">
                        <div>
                          <p className="text-sm font-bold text-gray-900">
                            {selectedProduct.companyName} {selectedProduct.productType}
                          </p>
                          <p className="text-xs text-gray-600">
                            Size: {selectedProduct.size} | Shade: {selectedProduct.colour} | Rack: {selectedProduct.rackLocation}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="text-base font-extrabold text-gray-900">₹{selectedProduct.price}</p>
                          <p className="text-xs font-medium text-emerald-700">{selectedProduct.quantity} Available</p>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Quantity */}
                  <div>
                    <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">
                      Quantity to Sell
                    </label>
                    <input
                      type="number"
                      min="1"
                      max={selectedProduct?.quantity || 100}
                      value={quantitySold}
                      onChange={(e) => setQuantitySold(Math.max(1, parseInt(e.target.value) || 1))}
                      className="w-full px-3 py-2 text-sm bg-gray-50 border border-gray-200 rounded-lg text-gray-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
                    />
                  </div>

                  {/* Total Calculation */}
                  {selectedProduct && (
                    <div className="p-3 bg-gray-50 rounded-xl flex items-center justify-between text-sm">
                      <span className="font-semibold text-gray-600">Total Payable:</span>
                      <span className="text-lg font-extrabold text-emerald-600">
                        ₹{(selectedProduct.price * quantitySold).toLocaleString()}
                      </span>
                    </div>
                  )}

                  <div className="flex items-center justify-end space-x-3 pt-4 border-t border-gray-200">
                    <button
                      type="button"
                      onClick={() => setModalOpen(false)}
                      className="px-4 py-2 border border-gray-300 rounded-xl text-xs font-semibold text-gray-700 hover:bg-gray-100"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={submitting || !selectedProduct}
                      className="px-5 py-2 bg-slate-900 hover:bg-slate-800 text-amber-400 font-semibold rounded-xl text-xs transition disabled:opacity-50"
                    >
                      {submitting ? 'Processing Sale...' : 'Confirm Sale & Deduct Stock'}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </main>
      </div>
      <QuickSaleModal
        isOpen={quickSaleOpen}
        onClose={() => setQuickSaleOpen(false)}
        onSaleComplete={fetchSalesData}
      />
    </div>
  );
}

