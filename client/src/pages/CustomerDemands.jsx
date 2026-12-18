import React, { useState, useEffect } from 'react';
import Sidebar from '../components/Sidebar';
import TopNav from '../components/TopNav';
import api from '../utils/api';
import toast from 'react-hot-toast';
import { Users, Plus, Trash2, TrendingUp, Sparkles } from 'lucide-react';

export default function CustomerDemands() {
  const [demands, setDemands] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    companyName: '',
    productType: '',
    size: '',
    colour: '',
    clothingCategory: 'Formal',
  });
  const [submitting, setSubmitting] = useState(false);

  const fetchDemands = async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get('/demands');
      setDemands(Array.isArray(data) ? data : []);
    } catch (err) {
      setError('Could not load demands list.');
      toast.error('Could not load demands list');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDemands();
  }, []);

  const handleRecordDemand = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.post('/demands', formData);
      toast.success('Customer demand logged! Notifications will alert you when stock arrives.');
      setModalOpen(false);
      setFormData({
        companyName: '',
        productType: '',
        size: '',
        colour: '',
        clothingCategory: 'Formal',
      });
      fetchDemands();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to record demand');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteDemand = async (id) => {
    if (!window.confirm('Remove this demand item?')) return;
    try {
      await api.delete(`/demands/${id}`);
      toast.success('Demand entry removed');
      fetchDemands();
    } catch (err) {
      toast.error('Failed to remove demand');
    }
  };

  return (
    <div className="flex bg-slate-50 min-h-screen">
      <Sidebar />
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <TopNav title="Customer Demands" />
        <main className="flex-1 p-6 lg:p-8 max-w-7xl mx-auto w-full">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
            <div>
              <h2 className="text-2xl font-bold text-gray-900">Customer Clothing Demands</h2>
              <p className="text-xs text-gray-500 mt-1">
                Log requested items out of stock. When garments arrive, auto-notifications notify staff.
              </p>
            </div>
            <button
              onClick={() => setModalOpen(true)}
              className="inline-flex items-center space-x-2 px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-amber-400 font-semibold rounded-xl text-sm transition shadow-sm"
            >
              <Plus size={18} />
              <span>+ Log Customer Demand</span>
            </button>
          </div>

          {/* Demands Table */}
          <div className="bg-white border border-gray-200 rounded-2xl shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
              <h3 className="text-sm font-bold text-gray-900 uppercase tracking-wider">Demanded Garments</h3>
              <span className="text-xs text-gray-500">{demands.length} items requested</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm text-gray-600">
                <thead className="bg-gray-50 text-xs uppercase tracking-wider text-gray-500 border-b border-gray-200">
                  <tr>
                    <th className="px-6 py-3.5">Brand / Company</th>
                    <th className="px-6 py-3.5">Garment Type</th>
                    <th className="px-6 py-3.5">Size</th>
                    <th className="px-6 py-3.5">Colour / Shade</th>
                    <th className="px-6 py-3.5">Category</th>
                    <th className="px-6 py-3.5">Customer Inquiries</th>
                    <th className="px-6 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {loading ? (
                    <tr>
                      <td colSpan="7" className="text-center py-8 text-gray-400">
                        Loading customer demands...
                      </td>
                    </tr>
                  ) : error ? (
                    <tr>
                      <td colSpan="7" className="text-center py-8 text-red-600">
                        <span>{error} </span>
                        <button onClick={fetchDemands} className="underline font-semibold ml-2">
                          Retry
                        </button>
                      </td>
                    </tr>
                  ) : demands.length === 0 ? (
                    <tr>
                      <td colSpan="7" className="text-center py-8 text-gray-400">
                        No pending customer demands recorded.
                      </td>
                    </tr>
                  ) : (
                    demands.map((d) => (
                      <tr key={d._id} className="hover:bg-gray-50 transition">
                        <td className="px-6 py-4 font-bold text-gray-900">{d.companyName}</td>
                        <td className="px-6 py-4">{d.productType}</td>
                        <td className="px-6 py-4 font-semibold text-gray-900">{d.size}</td>
                        <td className="px-6 py-4">{d.colour}</td>
                        <td className="px-6 py-4">
                          <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-700">
                            {d.clothingCategory}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-100 text-amber-800">
                            <Sparkles size={12} className="mr-1" />
                            {d.demandCount} Customers Asked
                          </span>
                        </td>
                        <td className="px-6 py-4 text-right">
                          <button
                            onClick={() => handleDeleteDemand(d._id)}
                            className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition"
                          >
                            <Trash2 size={16} />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Modal */}
          {modalOpen && (
            <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
              <div className="bg-white rounded-2xl shadow-2xl border border-gray-200 max-w-md w-full p-6">
                <div className="flex items-center justify-between pb-4 border-b border-gray-200">
                  <h3 className="text-lg font-bold text-gray-900">Log Missing Garment Demand</h3>
                  <button onClick={() => setModalOpen(false)} className="text-gray-400 hover:text-gray-700 text-sm font-bold">
                    ✕
                  </button>
                </div>

                <form onSubmit={handleRecordDemand} className="mt-4 space-y-3.5">
                  <div>
                    <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">
                      Brand / Company
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Peter England, Zara, Raymond"
                      value={formData.companyName}
                      onChange={(e) => setFormData({ ...formData, companyName: e.target.value })}
                      className="w-full px-3 py-2 text-sm bg-gray-50 border border-gray-200 rounded-lg text-gray-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">
                      Garment Type
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Formal Blazer, Slim Jeans"
                      value={formData.productType}
                      onChange={(e) => setFormData({ ...formData, productType: e.target.value })}
                      className="w-full px-3 py-2 text-sm bg-gray-50 border border-gray-200 rounded-lg text-gray-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">
                        Size
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. 42, 34W, XL"
                        value={formData.size}
                        onChange={(e) => setFormData({ ...formData, size: e.target.value })}
                        className="w-full px-3 py-2 text-sm bg-gray-50 border border-gray-200 rounded-lg text-gray-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">
                        Colour
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. Olive Green"
                        value={formData.colour}
                        onChange={(e) => setFormData({ ...formData, colour: e.target.value })}
                        className="w-full px-3 py-2 text-sm bg-gray-50 border border-gray-200 rounded-lg text-gray-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">
                      Category
                    </label>
                    <select
                      value={formData.clothingCategory}
                      onChange={(e) => setFormData({ ...formData, clothingCategory: e.target.value })}
                      className="w-full px-3 py-2 text-sm bg-gray-50 border border-gray-200 rounded-lg text-gray-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
                    >
                      <option value="Formal">Formal</option>
                      <option value="Casual">Casual</option>
                      <option value="Denim">Denim</option>
                      <option value="Partywear">Partywear</option>
                      <option value="Ethnic">Ethnic</option>
                    </select>
                  </div>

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
                      disabled={submitting}
                      className="px-5 py-2 bg-slate-900 hover:bg-slate-800 text-amber-400 font-semibold rounded-xl text-xs transition disabled:opacity-50"
                    >
                      {submitting ? 'Recording...' : 'Record Demand'}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

