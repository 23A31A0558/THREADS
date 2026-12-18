import React, { useEffect, useState, useCallback } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import Sidebar from '../components/Sidebar';
import TopNav from '../components/TopNav';
import LoadingSpinner from '../components/LoadingSpinner';
import api from '../utils/api';
import toast from 'react-hot-toast';
import { ArrowLeft, Edit, MapPin, Package, History } from 'lucide-react';

export default function ProductDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [product, setProduct] = useState(null);
  const [movements, setMovements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchDetails = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [prodRes, movRes] = await Promise.all([
        api.get(`/products/${id}`),
        api.get(`/products/${id}/movements`),
      ]);
      setProduct(prodRes.data);
      setMovements(Array.isArray(movRes.data) ? movRes.data : []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load product details.');
      toast.error('Could not load product details');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchDetails();
  }, [fetchDetails]);

  const statusBadge = (item) => {
    if (item.quantity <= 0) {
      return <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-red-100 text-red-800">Out of Stock</span>;
    }
    if (item.quantity <= item.minimumStockLevel) {
      return <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-100 text-amber-800">Low Stock</span>;
    }
    return <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800">In Stock</span>;
  };

  return (
    <div className="flex bg-[#FAF9F6] min-h-screen">
      <Sidebar />
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <TopNav title="Product Details" />
        <main className="flex-1 p-6 lg:p-8 max-w-5xl mx-auto w-full space-y-6">
          <div className="flex items-center justify-between">
            <button
              onClick={() => navigate('/inventory')}
              className="inline-flex items-center space-x-2 text-sm text-[#77736D] hover:text-[#292B2C]"
            >
              <ArrowLeft size={16} />
              <span>Back to Inventory</span>
            </button>
            {product && (
              <Link
                to={`/inventory/${product._id}/edit`}
                className="inline-flex items-center space-x-2 px-4 py-2 rounded-lg bg-[#879078] text-white text-sm font-medium hover:opacity-90 transition"
              >
                <Edit size={15} />
                <span>Edit Product</span>
              </Link>
            )}
          </div>

          {loading ? (
            <div className="bg-white border border-[#E9E8E3] rounded-2xl p-12 flex flex-col items-center">
              <LoadingSpinner />
              <p className="mt-3 text-sm text-[#77736D]">Loading product details...</p>
            </div>
          ) : error || !product ? (
            <div className="bg-white border border-red-200 rounded-2xl p-8 text-center">
              <p className="text-red-600 text-sm">{error || 'Product not found.'}</p>
              <button
                onClick={fetchDetails}
                className="mt-4 px-4 py-2 bg-[#879078] text-white rounded-lg text-xs font-medium"
              >
                Retry
              </button>
            </div>
          ) : (
            <>
              <div className="bg-white border border-[#E9E8E3] rounded-2xl p-6 shadow-sm">
                <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-[#E9E8E3]">
                  <div>
                    <p className="text-xs uppercase tracking-wider text-[#77736D]">
                      ID: {product._id}
                    </p>
                    <h2 className="text-2xl font-bold text-[#292B2C] mt-1">
                      {product.companyName} — {product.productType}
                    </h2>
                    <p className="text-sm text-[#77736D] mt-1">
                      {product.clothingCategory} • Size {product.size} • {product.colour}
                    </p>
                  </div>
                  <div className="flex items-center space-x-3">
                    {statusBadge(product)}
                    <span className="inline-flex items-center space-x-1 px-3 py-1 rounded-full text-xs font-semibold bg-[#F5F2EC] text-[#292B2C] border border-[#E9E8E3]">
                      <MapPin size={13} />
                      <span>Rack {product.rackLocation || 'Unassigned'}</span>
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-6 pt-5">
                  <div>
                    <p className="text-xs text-[#77736D] uppercase tracking-wider">Unit Price</p>
                    <p className="text-xl font-bold text-[#292B2C] mt-1">
                      ₹{Number(product.price || 0).toLocaleString('en-IN')}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-[#77736D] uppercase tracking-wider">Available Qty</p>
                    <p className="text-xl font-bold text-[#292B2C] mt-1">{product.quantity}</p>
                  </div>
                  <div>
                    <p className="text-xs text-[#77736D] uppercase tracking-wider">Min Stock Level</p>
                    <p className="text-xl font-bold text-[#292B2C] mt-1">{product.minimumStockLevel}</p>
                  </div>
                  <div>
                    <p className="text-xs text-[#77736D] uppercase tracking-wider">Last Updated</p>
                    <p className="text-sm font-medium text-[#292B2C] mt-2">
                      {product.updatedAt ? new Date(product.updatedAt).toLocaleDateString('en-IN') : '—'}
                    </p>
                  </div>
                </div>
              </div>

              <div className="bg-white border border-[#E9E8E3] rounded-2xl p-6 shadow-sm">
                <div className="flex items-center space-x-2 mb-4">
                  <History size={18} className="text-[#879078]" />
                  <h3 className="text-base font-semibold text-[#292B2C]">Recent Stock Movements</h3>
                </div>
                {movements.length === 0 ? (
                  <p className="text-sm text-[#77736D] py-4 text-center">No stock movements recorded yet.</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="min-w-full text-sm">
                      <thead className="bg-[#FAF9F6] text-xs uppercase text-[#77736D]">
                        <tr>
                          <th className="px-3 py-2 text-left">Type</th>
                          <th className="px-3 py-2 text-left">Change</th>
                          <th className="px-3 py-2 text-left">Previous</th>
                          <th className="px-3 py-2 text-left">New Qty</th>
                          <th className="px-3 py-2 text-left">Reason</th>
                          <th className="px-3 py-2 text-left">Date</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E9E8E3]">
                        {movements.map((m) => (
                          <tr key={m._id}>
                            <td className="px-3 py-2 font-medium text-[#292B2C]">{m.movementType}</td>
                            <td className={`px-3 py-2 font-semibold ${m.quantityChanged >= 0 ? 'text-emerald-700' : 'text-red-600'}`}>
                              {m.quantityChanged >= 0 ? `+${m.quantityChanged}` : m.quantityChanged}
                            </td>
                            <td className="px-3 py-2 text-[#77736D]">{m.previousQuantity}</td>
                            <td className="px-3 py-2 text-[#292B2C]">{m.newQuantity}</td>
                            <td className="px-3 py-2 text-[#77736D]">{m.reason || '—'}</td>
                            <td className="px-3 py-2 text-[#77736D]">
                              {m.createdAt ? new Date(m.createdAt).toLocaleString('en-IN') : '—'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </>
          )}
        </main>
      </div>
    </div>
  );
}

