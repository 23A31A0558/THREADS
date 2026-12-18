import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Zap } from 'lucide-react';
import api from '../utils/api';
import StatCard from '../components/StatCard';
import LoadingSpinner from '../components/LoadingSpinner';
import Sidebar from '../components/Sidebar';
import TopNav from '../components/TopNav';
import QuickSaleModal from '../components/QuickSaleModal';
import toast from 'react-hot-toast';

export default function Inventory() {
  const [stats, setStats] = useState(null);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [filters, setFilters] = useState({});

  const [error, setError] = useState('');
  const [quickSaleOpen, setQuickSaleOpen] = useState(false);
  const [quickSaleProduct, setQuickSaleProduct] = useState(null);

  const fetchStats = async () => {
    try {
      const { data } = await api.get('/products/stats');
      setStats(data);
    } catch {
      // non-fatal
    }
  };

  const fetchProducts = async (pageNum = 1, filterParams = {}) => {
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get('/products', {
        params: { page: pageNum, limit: 10, ...filterParams },
      });
      setProducts(data.products || []);
      setPage(data.page || 1);
      setPages(data.pages || 1);
    } catch (e) {
      setError('Failed to load inventory products.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
    fetchProducts();
  }, []);

  const handleDelete = async (id, name) => {
    if (!window.confirm(`Delete product "${name}"? This cannot be undone.`)) return;
    await api.delete(`/products/${id}`);
    toast.success('Product deleted');
    fetchStats();
    fetchProducts(page, filters);
  };

  const handlePageChange = (newPage) => {
    fetchProducts(newPage, filters);
  };

  const handleFilterChange = (e) => {
    setFilters({ ...filters, [e.target.name]: e.target.value });
  };

  const applyFilters = () => {
    fetchProducts(1, filters);
  };

  const clearFilters = () => {
    setFilters({});
    fetchProducts(1, {});
  };

  const stockStatusLabel = (item) => {
    if (item.quantity <= 0) {
      return <span className="bg-red-200 text-red-800 px-2 py-1 rounded text-xs">Out of Stock</span>;
    }
    if (item.quantity <= item.minimumStockLevel) {
      return <span className="bg-amber-200 text-amber-800 px-2 py-1 rounded text-xs">Low Stock</span>;
    }
    return <span className="bg-green-200 text-green-800 px-2 py-1 rounded text-xs">In Stock</span>;
  };

  return (
    <div className="flex">
      <Sidebar />
      <div className="flex-1 flex flex-col min-h-screen bg-background">
        <TopNav title="Inventory Management" />
        <main className="p-6 flex-1 overflow-y-auto space-y-6">
          <section className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4">
            <div>
              <h2 className="text-2xl font-semibold text-primaryText">Inventory Management</h2>
              <p className="text-secondaryText">Manage, organise and track your men's clothing stock.</p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setQuickSaleProduct(null);
                  setQuickSaleOpen(true);
                }}
                className="inline-flex items-center space-x-2 bg-[#879078] hover:bg-[#747D66] text-white px-4 py-2 rounded-lg text-sm font-semibold shadow-sm transition"
              >
                <Zap size={16} />
                <span>Quick Sale</span>
              </button>
              <Link
                to="/inventory/add"
                className="bg-[#292B2C] text-white px-4 py-2 rounded-lg text-sm font-medium shadow-sm hover:opacity-90 transition"
              >
                + Add New Stock
              </Link>
            </div>
          </section>

          {/* Summary cards */}
          {stats && (
            <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <StatCard label="Total Products" value={stats.totalProducts} iconName="Package" bgColor="bg-accent" />
              <StatCard label="Total Stock" value={stats.totalQuantity} iconName="Boxes" bgColor="bg-accent" />
              <StatCard label="Low Stock Items" value={stats.lowStock} iconName="AlertTriangle" bgColor="bg-amber-600" />
              <StatCard label="Out of Stock Items" value={stats.outOfStock} iconName="PackageX" bgColor="bg-red-600" />
            </section>
          )}

          {/* Filters */}
          <section className="bg-card rounded-lg p-4 shadow-sm">
            <h3 className="font-medium text-primaryText mb-2">Search & Filters</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-4">
              <input
                name="companyName"
                placeholder="Company Name"
                value={filters.companyName || ''}
                onChange={handleFilterChange}
                className="border border-border rounded p-2"
              />
              <input
                name="productType"
                placeholder="Product Type"
                value={filters.productType || ''}
                onChange={handleFilterChange}
                className="border border-border rounded p-2"
              />
              <input
                name="size"
                placeholder="Size"
                value={filters.size || ''}
                onChange={handleFilterChange}
                className="border border-border rounded p-2"
              />
              <input
                name="colour"
                placeholder="Colour"
                value={filters.colour || ''}
                onChange={handleFilterChange}
                className="border border-border rounded p-2"
              />
              <input
                name="clothingCategory"
                placeholder="Category"
                value={filters.clothingCategory || ''}
                onChange={handleFilterChange}
                className="border border-border rounded p-2"
              />
              <select
                name="stockStatus"
                value={filters.stockStatus || ''}
                onChange={handleFilterChange}
                className="border border-border rounded p-2"
              >
                <option value="">All Stock Status</option>
                <option value="in">In Stock</option>
                <option value="low">Low Stock</option>
                <option value="out">Out of Stock</option>
              </select>
            </div>
            <div className="mt-3 flex space-x-2">
              <button onClick={applyFilters} className="bg-accent text-white px-3 py-1 rounded">Apply</button>
              <button onClick={clearFilters} className="bg-border text-primaryText px-3 py-1 rounded">Clear</button>
            </div>
          </section>

          {/* Table */}
          <section className="bg-card rounded-lg shadow-sm overflow-x-auto">
            {loading ? (
              <LoadingSpinner />
            ) : error ? (
              <div className="p-8 text-center text-red-600 text-sm">
                <p>{error}</p>
                <button
                  onClick={() => fetchProducts(page, filters)}
                  className="mt-3 px-4 py-1.5 bg-accent text-white rounded-md text-xs font-medium"
                >
                  Retry
                </button>
              </div>
            ) : products.length === 0 ? (
              <div className="p-8 text-center text-secondaryText text-sm">
                No matching products found. Try changing your search filters.
              </div>
            ) : (
              <table className="min-w-full table-auto">
                <thead className="bg-background">
                  <tr>
                    <th className="px-3 py-2 text-left text-sm text-secondaryText">ID</th>
                    <th className="px-3 py-2 text-left text-sm text-secondaryText">Company</th>
                    <th className="px-3 py-2 text-left text-sm text-secondaryText">Product</th>
                    <th className="px-3 py-2 text-left text-sm text-secondaryText">Size</th>
                    <th className="px-3 py-2 text-left text-sm text-secondaryText">Colour</th>
                    <th className="px-3 py-2 text-left text-sm text-secondaryText">Price</th>
                    <th className="px-3 py-2 text-left text-sm text-secondaryText">Category</th>
                    <th className="px-3 py-2 text-left text-sm text-secondaryText">Qty</th>
                    <th className="px-3 py-2 text-left text-sm text-secondaryText">Rack</th>
                    <th className="px-3 py-2 text-left text-sm text-secondaryText">Status</th>
                    <th className="px-3 py-2 text-left text-sm text-secondaryText">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {products.map((p) => (
                    <tr key={p._id} className="border-b border-border">
                      <td className="px-3 py-2 text-sm text-primaryText truncate" title={p._id}>
                        {p._id.slice(0, 8)}…
                      </td>
                      <td className="px-3 py-2 text-sm text-primaryText">{p.companyName}</td>
                      <td className="px-3 py-2 text-sm text-primaryText">{p.productType}</td>
                      <td className="px-3 py-2 text-sm text-primaryText">{p.size}</td>
                      <td className="px-3 py-2 text-sm text-primaryText">{p.colour}</td>
                      <td className="px-3 py-2 text-sm text-primaryText">₹{Number(p.price || 0).toLocaleString('en-IN')}</td>
                      <td className="px-3 py-2 text-sm text-primaryText">{p.clothingCategory}</td>
                      <td className="px-3 py-2 text-sm text-primaryText">{p.quantity}</td>
                      <td className="px-3 py-2 text-sm text-primaryText">{p.rackLocation}</td>
                      <td className="px-3 py-2 text-sm">{stockStatusLabel(p)}</td>
                      <td className="px-3 py-2 text-sm space-x-2 whitespace-nowrap">
                        <button
                          type="button"
                          disabled={p.quantity <= 0}
                          onClick={() => {
                            setQuickSaleProduct(p);
                            setQuickSaleOpen(true);
                          }}
                          className="text-[#4A553D] font-semibold hover:underline disabled:opacity-40 disabled:cursor-not-allowed"
                        >
                          Sell
                        </button>
                        <Link to={`/inventory/${p._id}`} className="text-accent hover:underline">View</Link>
                        <Link to={`/inventory/${p._id}/edit`} className="text-accent hover:underline">Edit</Link>
                        <button
                          onClick={() => handleDelete(p._id, p.productType)}
                          className="text-red-600 hover:underline"
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            {/* Pagination */}
            <div className="flex justify-center space-x-2 mt-4">
              <button
                disabled={page <= 1}
                onClick={() => handlePageChange(page - 1)}
                className="px-2 py-1 border rounded disabled:opacity-50"
              >
                Prev
              </button>
              <span className="px-2 py-1">Page {page} of {pages}</span>
              <button
                disabled={page >= pages}
                onClick={() => handlePageChange(page + 1)}
                className="px-2 py-1 border rounded disabled:opacity-50"
              >
                Next
              </button>
            </div>
          </section>
        </main>
      </div>
      <QuickSaleModal
        isOpen={quickSaleOpen}
        initialProduct={quickSaleProduct}
        onClose={() => {
          setQuickSaleOpen(false);
          setQuickSaleProduct(null);
        }}
        onSaleComplete={() => {
          fetchStats();
          fetchProducts(page, filters);
        }}
      />
    </div>
  );
}

