import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import Sidebar from '../components/Sidebar';
import TopNav from '../components/TopNav';
import LoadingSpinner from '../components/LoadingSpinner';
import api from '../utils/api';
import toast from 'react-hot-toast';
import { ArrowLeft, Save } from 'lucide-react';

export default function EditStock() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    companyName: '',
    productType: '',
    size: '',
    colour: '',
    price: '',
    clothingCategory: '',
    rackLocation: '',
    minimumStockLevel: 5,
  });
  const [currentQuantity, setCurrentQuantity] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadProduct = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get(`/products/${id}`);
      setFormData({
        companyName: data.companyName || '',
        productType: data.productType || '',
        size: data.size || '',
        colour: data.colour || '',
        price: data.price ?? '',
        clothingCategory: data.clothingCategory || '',
        rackLocation: data.rackLocation || '',
        minimumStockLevel: data.minimumStockLevel ?? 5,
      });
      setCurrentQuantity(data.quantity ?? 0);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load product.');
      toast.error('Could not load product for editing');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadProduct();
  }, [loadProduct]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const numericPrice = parseFloat(formData.price);
    if (Number.isNaN(numericPrice) || numericPrice <= 0) {
      toast.error('Price must be a positive number');
      return;
    }
    setSubmitting(true);
    try {
      await api.put(`/products/${id}`, {
        ...formData,
        price: numericPrice,
        minimumStockLevel: parseInt(formData.minimumStockLevel, 10) || 5,
      });
      toast.success('Product updated successfully!');
      navigate(`/inventory/${id}`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update product');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex bg-[#FAF9F6] min-h-screen">
      <Sidebar />
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <TopNav title="Edit Product" />
        <main className="flex-1 p-6 lg:p-8 max-w-4xl mx-auto w-full">
          <div className="flex items-center space-x-3 mb-6">
            <button
              onClick={() => navigate('/inventory')}
              className="p-1.5 rounded-lg text-[#77736D] hover:text-[#292B2C] hover:bg-[#F5F2EC] transition"
            >
              <ArrowLeft size={18} />
            </button>
            <div>
              <h2 className="text-2xl font-bold text-[#292B2C]">Edit Product Details</h2>
              <p className="text-xs text-[#77736D]">
                Available quantity ({currentQuantity} units) is preserved when editing details.
              </p>
            </div>
          </div>

          {loading ? (
            <div className="bg-white border border-[#E9E8E3] rounded-2xl p-12 flex flex-col items-center">
              <LoadingSpinner />
              <p className="mt-3 text-sm text-[#77736D]">Loading product...</p>
            </div>
          ) : error ? (
            <div className="bg-white border border-red-200 rounded-2xl p-8 text-center">
              <p className="text-red-600 text-sm">{error}</p>
              <button
                onClick={loadProduct}
                className="mt-4 px-4 py-2 bg-[#879078] text-white rounded-lg text-xs font-medium"
              >
                Retry
              </button>
            </div>
          ) : (
            <div className="bg-white border border-[#E9E8E3] rounded-2xl shadow-sm p-6 sm:p-8">
              <form onSubmit={handleSubmit} className="space-y-5">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-xs font-semibold text-[#292B2C] uppercase tracking-wider mb-1.5">
                      Company Name *
                    </label>
                    <input
                      type="text"
                      name="companyName"
                      required
                      value={formData.companyName}
                      onChange={handleChange}
                      className="w-full px-3.5 py-2 text-sm bg-[#FAF9F6] border border-[#E9E8E3] rounded-lg text-[#292B2C] focus:outline-none focus:ring-2 focus:ring-[#879078]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#292B2C] uppercase tracking-wider mb-1.5">
                      Product Type *
                    </label>
                    <input
                      type="text"
                      name="productType"
                      required
                      value={formData.productType}
                      onChange={handleChange}
                      className="w-full px-3.5 py-2 text-sm bg-[#FAF9F6] border border-[#E9E8E3] rounded-lg text-[#292B2C] focus:outline-none focus:ring-2 focus:ring-[#879078]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#292B2C] uppercase tracking-wider mb-1.5">
                      Size *
                    </label>
                    <input
                      type="text"
                      name="size"
                      required
                      value={formData.size}
                      onChange={handleChange}
                      className="w-full px-3.5 py-2 text-sm bg-[#FAF9F6] border border-[#E9E8E3] rounded-lg text-[#292B2C] focus:outline-none focus:ring-2 focus:ring-[#879078]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#292B2C] uppercase tracking-wider mb-1.5">
                      Colour *
                    </label>
                    <input
                      type="text"
                      name="colour"
                      required
                      value={formData.colour}
                      onChange={handleChange}
                      className="w-full px-3.5 py-2 text-sm bg-[#FAF9F6] border border-[#E9E8E3] rounded-lg text-[#292B2C] focus:outline-none focus:ring-2 focus:ring-[#879078]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#292B2C] uppercase tracking-wider mb-1.5">
                      Price (₹) *
                    </label>
                    <input
                      type="number"
                      name="price"
                      min="1"
                      step="0.01"
                      required
                      value={formData.price}
                      onChange={handleChange}
                      className="w-full px-3.5 py-2 text-sm bg-[#FAF9F6] border border-[#E9E8E3] rounded-lg text-[#292B2C] focus:outline-none focus:ring-2 focus:ring-[#879078]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#292B2C] uppercase tracking-wider mb-1.5">
                      Clothing Category *
                    </label>
                    <input
                      type="text"
                      name="clothingCategory"
                      required
                      value={formData.clothingCategory}
                      onChange={handleChange}
                      className="w-full px-3.5 py-2 text-sm bg-[#FAF9F6] border border-[#E9E8E3] rounded-lg text-[#292B2C] focus:outline-none focus:ring-2 focus:ring-[#879078]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#292B2C] uppercase tracking-wider mb-1.5">
                      Rack Location
                    </label>
                    <input
                      type="text"
                      name="rackLocation"
                      value={formData.rackLocation}
                      onChange={handleChange}
                      className="w-full px-3.5 py-2 text-sm bg-[#FAF9F6] border border-[#E9E8E3] rounded-lg text-[#292B2C] focus:outline-none focus:ring-2 focus:ring-[#879078]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#292B2C] uppercase tracking-wider mb-1.5">
                      Minimum Stock Level
                    </label>
                    <input
                      type="number"
                      name="minimumStockLevel"
                      min="0"
                      value={formData.minimumStockLevel}
                      onChange={handleChange}
                      className="w-full px-3.5 py-2 text-sm bg-[#FAF9F6] border border-[#E9E8E3] rounded-lg text-[#292B2C] focus:outline-none focus:ring-2 focus:ring-[#879078]"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-end space-x-3 pt-4 border-t border-[#E9E8E3]">
                  <button
                    type="button"
                    onClick={() => navigate('/inventory')}
                    className="px-4 py-2 border border-[#E9E8E3] rounded-lg text-sm font-medium text-[#292B2C] hover:bg-[#F5F2EC]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex items-center space-x-2 px-5 py-2 bg-[#879078] text-white rounded-lg text-sm font-medium hover:opacity-90 disabled:opacity-50"
                  >
                    <Save size={15} />
                    <span>{submitting ? 'Saving...' : 'Save Changes'}</span>
                  </button>
                </div>
              </form>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

