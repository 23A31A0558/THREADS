import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Sidebar from '../components/Sidebar';
import TopNav from '../components/TopNav';
import api from '../utils/api';
import toast from 'react-hot-toast';
import { PlusCircle, ArrowLeft, Layers, MapPin, Tag, Sparkles } from 'lucide-react';

export default function AddStock() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    companyName: '',
    productType: '',
    size: '',
    colour: '',
    price: '',
    clothingCategory: '',
    quantity: '',
    rackLocation: '',
    minimumStockLevel: 5,
  });
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.post('/products', {
        ...formData,
        price: parseFloat(formData.price),
        quantity: parseInt(formData.quantity, 10),
        minimumStockLevel: parseInt(formData.minimumStockLevel, 10) || 5,
      });
      toast.success('Stock added and inventory updated successfully!');
      navigate('/inventory');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add stock item');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex bg-slate-50 min-h-screen">
      <Sidebar />
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <TopNav title="Add New Stock" />
        <main className="flex-1 p-6 lg:p-8 max-w-5xl mx-auto w-full">
          {/* Header */}
          <div className="flex items-center justify-between mb-6">
            <div>
              <div className="flex items-center space-x-2">
                <button
                  onClick={() => navigate('/inventory')}
                  className="p-1.5 rounded-lg text-gray-500 hover:text-gray-900 hover:bg-gray-200 transition"
                >
                  <ArrowLeft size={18} />
                </button>
                <h2 className="text-2xl font-bold text-gray-900">Add New Stock Item</h2>
              </div>
              <p className="text-xs text-gray-500 mt-1 ml-8">
                Register new men's garments into physical rack storage.
              </p>
            </div>
          </div>

          <div className="bg-white border border-gray-200 rounded-2xl shadow-sm p-6 sm:p-8">
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-2">
                    Brand / Company Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    name="companyName"
                    required
                    placeholder="e.g., CnC, Raymond, Peter England"
                    value={formData.companyName}
                    onChange={handleChange}
                    className="w-full px-3.5 py-2.5 text-sm bg-gray-50 border border-gray-200 rounded-xl text-gray-900 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-2">
                    Product Type <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    name="productType"
                    required
                    placeholder="e.g., Shirt, Trouser, Blazer, Kurta"
                    value={formData.productType}
                    onChange={handleChange}
                    className="w-full px-3.5 py-2.5 text-sm bg-gray-50 border border-gray-200 rounded-xl text-gray-900 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-2">
                    Size <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    name="size"
                    required
                    placeholder="e.g., 38, 40, 42, 32W, XL"
                    value={formData.size}
                    onChange={handleChange}
                    className="w-full px-3.5 py-2.5 text-sm bg-gray-50 border border-gray-200 rounded-xl text-gray-900 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-2">
                    Colour / Shade <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    name="colour"
                    required
                    placeholder="e.g., White, Navy Blue, Charcoal"
                    value={formData.colour}
                    onChange={handleChange}
                    className="w-full px-3.5 py-2.5 text-sm bg-gray-50 border border-gray-200 rounded-xl text-gray-900 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-2">
                    Category <span className="text-red-500">*</span>
                  </label>
                  <select
                    name="clothingCategory"
                    required
                    value={formData.clothingCategory}
                    onChange={handleChange}
                    className="w-full px-3.5 py-2.5 text-sm bg-gray-50 border border-gray-200 rounded-xl text-gray-900 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500"
                  >
                    <option value="">Select Category</option>
                    <option value="Formal">Formal</option>
                    <option value="Casual">Casual</option>
                    <option value="Denim">Denim</option>
                    <option value="Partywear">Partywear</option>
                    <option value="Ethnic">Ethnic</option>
                    <option value="Sportswear">Sportswear</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-2">
                    Retail Price (₹) <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="number"
                    name="price"
                    step="0.01"
                    min="1"
                    required
                    placeholder="799"
                    value={formData.price}
                    onChange={handleChange}
                    className="w-full px-3.5 py-2.5 text-sm bg-gray-50 border border-gray-200 rounded-xl text-gray-900 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-2">
                    Stock Quantity <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="number"
                    name="quantity"
                    min="1"
                    required
                    placeholder="50"
                    value={formData.quantity}
                    onChange={handleChange}
                    className="w-full px-3.5 py-2.5 text-sm bg-gray-50 border border-gray-200 rounded-xl text-gray-900 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-2">
                    Rack / Shelf Location <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    name="rackLocation"
                    required
                    placeholder="e.g., B2, Rack-4, Section-A"
                    value={formData.rackLocation}
                    onChange={handleChange}
                    className="w-full px-3.5 py-2.5 text-sm bg-gray-50 border border-gray-200 rounded-xl text-gray-900 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500"
                  />
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center justify-end space-x-3 pt-6 border-t border-gray-200">
                <button
                  type="button"
                  onClick={() => navigate('/inventory')}
                  className="px-5 py-2.5 border border-gray-300 rounded-xl text-sm font-semibold text-gray-700 hover:bg-gray-100 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-6 py-2.5 bg-slate-900 hover:bg-slate-800 text-amber-400 font-semibold rounded-xl text-sm transition flex items-center space-x-2 shadow-sm disabled:opacity-50"
                >
                  <PlusCircle size={18} />
                  <span>{submitting ? 'Saving Stock...' : 'Save & Add to Inventory'}</span>
                </button>
              </div>
            </form>
          </div>
        </main>
      </div>
    </div>
  );
}

