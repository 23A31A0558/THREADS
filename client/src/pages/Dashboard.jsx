import React, { useEffect, useState, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../utils/api';
import { useAuth } from '../context/AuthContext';
import StatCard from '../components/StatCard';
import LoadingSpinner from '../components/LoadingSpinner';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Legend } from 'recharts';
import { PieChart, Pie, Cell, Tooltip as ReTooltip, ResponsiveContainer as ReResponsiveContainer } from 'recharts';
import { Zap } from 'lucide-react';
import TopNav from '../components/TopNav';
import Sidebar from '../components/Sidebar';
import QuickSaleModal from '../components/QuickSaleModal';

const formatShortDate = (dateValue) => {
  if (!dateValue) return '—';
  const d = new Date(dateValue);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-IN', { month: 'short', day: 'numeric' });
};

export default function Dashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [salesData, setSalesData] = useState([]);
  const [distributionData, setDistributionData] = useState([]);
  const [recentStock, setRecentStock] = useState([]);
  const [lowStock, setLowStock] = useState([]);
  const [topDemands, setTopDemands] = useState([]);
  const [recentSales, setRecentSales] = useState([]);
  const [period, setPeriod] = useState('30days');
  const [quickSaleOpen, setQuickSaleOpen] = useState(false);

  const fetchAll = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const results = await Promise.allSettled([
        api.get('/dashboard/stats'),
        api.get('/dashboard/sales-overview', { params: { period } }),
        api.get('/dashboard/inventory-distribution'),
        api.get('/dashboard/recent-stock'),
        api.get('/dashboard/low-stock'),
        api.get('/dashboard/top-demands'),
        api.get('/dashboard/recent-sales'),
      ]);

      const [
        statsRes,
        salesRes,
        distRes,
        recentRes,
        lowRes,
        demandsRes,
        salesRecentRes,
      ] = results;

      const allFailed = results.every((r) => r.status === 'rejected');
      if (allFailed) {
        setError('Unable to load dashboard data from the server. Please check your connection and retry.');
      }

      if (statsRes.status === 'fulfilled' && statsRes.value?.data) {
        setStats(statsRes.value.data);
      } else {
        setStats({ totalProducts: 0, totalStock: 0, lowStock: 0, outOfStock: 0, totalSales: 0 });
      }

      setSalesData(salesRes.status === 'fulfilled' && Array.isArray(salesRes.value?.data) ? salesRes.value.data : []);
      setDistributionData(distRes.status === 'fulfilled' && Array.isArray(distRes.value?.data) ? distRes.value.data : []);
      setRecentStock(recentRes.status === 'fulfilled' && Array.isArray(recentRes.value?.data) ? recentRes.value.data : []);
      setLowStock(lowRes.status === 'fulfilled' && Array.isArray(lowRes.value?.data) ? lowRes.value.data : []);
      setTopDemands(demandsRes.status === 'fulfilled' && Array.isArray(demandsRes.value?.data) ? demandsRes.value.data : []);
      setRecentSales(salesRecentRes.status === 'fulfilled' && Array.isArray(salesRecentRes.value?.data) ? salesRecentRes.value.data : []);
    } catch (err) {
      setError('Unexpected error while loading dashboard.');
      setStats({ totalProducts: 0, totalStock: 0, lowStock: 0, outOfStock: 0, totalSales: 0 });
    } finally {
      setLoading(false);
    }
  }, [period]);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  if (loading && !stats) {
    return (
      <div className="flex">
        <Sidebar />
        <div className="flex-1 flex flex-col min-h-screen bg-background">
          <TopNav title="Dashboard" />
          <div className="flex-1 flex flex-col items-center justify-center p-6">
            <LoadingSpinner />
            <p className="mt-3 text-sm text-secondaryText">Loading dashboard...</p>
          </div>
        </div>
      </div>
    );
  }

  const COLORS = ['#879078', '#DCE4D8', '#B7A995', '#E9E8E3', '#6E7563'];
  const safeStats = stats || { totalProducts: 0, totalStock: 0, lowStock: 0, outOfStock: 0, totalSales: 0 };

  return (
    <div className="flex">
      <Sidebar />
      <div className="flex-1 flex flex-col min-h-screen bg-background">
        <TopNav title="Dashboard" />
        <main className="p-6 flex-1 overflow-y-auto space-y-6">
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-800 rounded-lg p-4 flex items-center justify-between">
              <span className="text-sm">{error}</span>
              <button
                onClick={fetchAll}
                className="px-3 py-1.5 bg-red-600 text-white text-xs font-medium rounded-md hover:bg-red-700 transition"
              >
                Retry
              </button>
            </div>
          )}

          {/* Welcome section */}
          <section className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h2 className="text-2xl font-semibold text-primaryText">
                Good morning, {safeStats?.userName || user?.name || 'User'}
              </h2>
              <p className="text-secondaryText">Here's what's happening with your store today.</p>
              <p className="text-sm text-secondaryText mt-1">
                {new Date().toLocaleDateString('en-IN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setQuickSaleOpen(true)}
              className="inline-flex items-center justify-center space-x-2 px-5 py-2.5 rounded-xl bg-[#879078] hover:bg-[#747D66] text-white text-sm font-semibold shadow-sm transition self-start sm:self-auto"
            >
              <Zap size={18} />
              <span>Quick Sale</span>
            </button>
          </section>

          {/* Statistic cards */}
          <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            <StatCard label="Total Products" value={safeStats.totalProducts} iconName="Package" bgColor="bg-accent" />
            <StatCard label="Total Stock" value={safeStats.totalStock} iconName="Boxes" bgColor="bg-accent" />
            <StatCard label="Low Stock" value={safeStats.lowStock} iconName="AlertTriangle" bgColor="bg-amber-600" />
            <StatCard label="Out of Stock" value={safeStats.outOfStock} iconName="PackageX" bgColor="bg-red-600" />
            <StatCard label="Total Sales" value={`₹${(Number(safeStats.totalSales) || 0).toLocaleString('en-IN')}`} iconName="TrendingUp" bgColor="bg-accent" />
          </section>

          {/* Sales Overview Chart */}
          <section className="bg-card rounded-lg shadow-sm p-4">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-medium text-primaryText">Sales Overview</h3>
              <select
                value={period}
                onChange={(e) => setPeriod(e.target.value)}
                className="rounded-md border border-border bg-background px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-accent"
              >
                <option value="7days">Last 7 days</option>
                <option value="30days">Last 30 days</option>
                <option value="90days">Last 90 days</option>
                <option value="thisYear">This year</option>
              </select>
            </div>
            {salesData.length === 0 ? (
              <p className="text-center text-secondaryText">No sales data for selected period.</p>
            ) : (
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={salesData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Line type="monotone" dataKey="revenue" stroke="#879078" name="Revenue" />
                  <Line type="monotone" dataKey="transactions" stroke="#B7A995" name="Transactions" />
                </LineChart>
              </ResponsiveContainer>
            )}
          </section>

          {/* Inventory Distribution Donut */}
          <section className="bg-card rounded-lg shadow-sm p-4">
            <h3 className="text-lg font-medium text-primaryText mb-4">Inventory Distribution</h3>
            {distributionData.length === 0 ? (
              <p className="text-center text-secondaryText">No inventory data.</p>
            ) : (
              <ReResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={distributionData}
                    dataKey="count"
                    nameKey="type"
                    innerRadius={60}
                    outerRadius={100}
                    label
                  >
                    {distributionData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <ReTooltip />
                </PieChart>
              </ReResponsiveContainer>
            )}
          </section>

          {/* Recently Added Stock */}
          <section className="bg-card rounded-lg shadow-sm p-4">
            <div className="flex justify-between items-center mb-2">
              <h3 className="text-lg font-medium text-primaryText">Recently Added Stock</h3>
              <Link to="/inventory" className="text-accent hover:underline text-sm">View All</Link>
            </div>
            {recentStock.length === 0 ? (
              <p className="text-center text-secondaryText">No recent stock.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full table-auto">
                  <thead>
                    <tr className="bg-background">
                      <th className="px-2 py-1 text-left text-sm font-medium text-secondaryText">Company</th>
                      <th className="px-2 py-1 text-left text-sm font-medium text-secondaryText">Product</th>
                      <th className="px-2 py-1 text-left text-sm font-medium text-secondaryText">Size</th>
                      <th className="px-2 py-1 text-left text-sm font-medium text-secondaryText">Colour</th>
                      <th className="px-2 py-1 text-left text-sm font-medium text-secondaryText">Qty</th>
                      <th className="px-2 py-1 text-left text-sm font-medium text-secondaryText">Price</th>
                      <th className="px-2 py-1 text-left text-sm font-medium text-secondaryText">Added</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentStock.map((item) => (
                      <tr key={item._id} className="border-b border-border">
                        <td className="px-2 py-1 text-sm text-primaryText">{item.companyName}</td>
                        <td className="px-2 py-1 text-sm text-primaryText">{item.productType}</td>
                        <td className="px-2 py-1 text-sm text-primaryText">{item.size}</td>
                        <td className="px-2 py-1 text-sm text-primaryText">{item.colour}</td>
                        <td className="px-2 py-1 text-sm text-primaryText">{item.quantity}</td>
                        <td className="px-2 py-1 text-sm text-primaryText">₹{Number(item.price || 0).toLocaleString('en-IN')}</td>
                        <td className="px-2 py-1 text-sm text-primaryText">{formatShortDate(item.createdAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* Low Stock Overview */}
          <section className="bg-card rounded-lg shadow-sm p-4">
            <div className="flex justify-between items-center mb-2">
              <h3 className="text-lg font-medium text-primaryText">Stock Needs Attention</h3>
              <Link to="/alerts" className="text-accent hover:underline text-sm">View All Alerts</Link>
            </div>
            {lowStock.length === 0 ? (
              <p className="text-center text-secondaryText">All items are sufficiently stocked.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full table-auto">
                  <thead>
                    <tr className="bg-background">
                      <th className="px-2 py-1 text-left text-sm font-medium text-secondaryText">Company</th>
                      <th className="px-2 py-1 text-left text-sm font-medium text-secondaryText">Product</th>
                      <th className="px-2 py-1 text-left text-sm font-medium text-secondaryText">Size</th>
                      <th className="px-2 py-1 text-left text-sm font-medium text-secondaryText">Colour</th>
                      <th className="px-2 py-1 text-left text-sm font-medium text-secondaryText">Qty</th>
                      <th className="px-2 py-1 text-left text-sm font-medium text-secondaryText">Min</th>
                      <th className="px-2 py-1 text-left text-sm font-medium text-secondaryText">Rack</th>
                    </tr>
                  </thead>
                  <tbody>
                    {lowStock.map((item) => (
                      <tr key={item._id} className="border-b border-border">
                        <td className="px-2 py-1 text-sm text-primaryText">{item.companyName}</td>
                        <td className="px-2 py-1 text-sm text-primaryText">{item.productType}</td>
                        <td className="px-2 py-1 text-sm text-primaryText">{item.size}</td>
                        <td className="px-2 py-1 text-sm text-primaryText">{item.colour}</td>
                        <td className="px-2 py-1 text-sm text-primaryText">{item.quantity}</td>
                        <td className="px-2 py-1 text-sm text-primaryText">{item.minimumStockLevel}</td>
                        <td className="px-2 py-1 text-sm text-primaryText">{item.rackLocation}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* Customer Demand Insights */}
          <section className="bg-card rounded-lg shadow-sm p-4">
            <div className="flex justify-between items-center mb-2">
              <h3 className="text-lg font-medium text-primaryText">What Customers Are Looking For</h3>
              <Link to="/demands" className="text-accent hover:underline text-sm">View All Demands</Link>
            </div>
            {topDemands.length === 0 ? (
              <p className="text-center text-secondaryText">No customer demand records.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full table-auto">
                  <thead>
                    <tr className="bg-background">
                      <th className="px-2 py-1 text-left text-sm font-medium text-secondaryText">Company</th>
                      <th className="px-2 py-1 text-left text-sm font-medium text-secondaryText">Product</th>
                      <th className="px-2 py-1 text-left text-sm font-medium text-secondaryText">Size</th>
                      <th className="px-2 py-1 text-left text-sm font-medium text-secondaryText">Colour</th>
                      <th className="px-2 py-1 text-left text-sm font-medium text-secondaryText">Category</th>
                      <th className="px-2 py-1 text-left text-sm font-medium text-secondaryText">Count</th>
                    </tr>
                  </thead>
                  <tbody>
                    {topDemands.map((d) => (
                      <tr key={d._id} className="border-b border-border">
                        <td className="px-2 py-1 text-sm text-primaryText">{d.companyName}</td>
                        <td className="px-2 py-1 text-sm text-primaryText">{d.productType}</td>
                        <td className="px-2 py-1 text-sm text-primaryText">{d.size}</td>
                        <td className="px-2 py-1 text-sm text-primaryText">{d.colour}</td>
                        <td className="px-2 py-1 text-sm text-primaryText">{d.clothingCategory}</td>
                        <td className="px-2 py-1 text-sm text-primaryText font-medium">{d.demandCount}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* Recent Sales */}
          <section className="bg-card rounded-lg shadow-sm p-4">
            <div className="flex justify-between items-center mb-2">
              <h3 className="text-lg font-medium text-primaryText">Recent Sales</h3>
              <Link to="/sales" className="text-accent hover:underline text-sm">View All Sales</Link>
            </div>
            {recentSales.length === 0 ? (
              <p className="text-center text-secondaryText">No recent sales.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full table-auto">
                  <thead>
                    <tr className="bg-background">
                      <th className="px-2 py-1 text-left text-sm font-medium text-secondaryText">Product</th>
                      <th className="px-2 py-1 text-left text-sm font-medium text-secondaryText">Company</th>
                      <th className="px-2 py-1 text-left text-sm font-medium text-secondaryText">Qty</th>
                      <th className="px-2 py-1 text-left text-sm font-medium text-secondaryText">Unit Price</th>
                      <th className="px-2 py-1 text-left text-sm font-medium text-secondaryText">Total</th>
                      <th className="px-2 py-1 text-left text-sm font-medium text-secondaryText">Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentSales.map((s) => {
                      const prodId = s.productId?._id;
                      const prodType = s.productId?.productType || s.productSnapshot?.productType || 'Product';
                      const compName = s.productId?.companyName || s.productSnapshot?.companyName || '—';
                      return (
                        <tr key={s._id} className="border-b border-border">
                          <td className="px-2 py-1 text-sm text-primaryText">
                            <span
                              className={prodId ? 'underline cursor-pointer' : ''}
                              onClick={() => prodId && navigate(`/inventory/${prodId}`)}
                            >
                              {prodType}
                            </span>
                            {s.saleSource === 'QUICK_SALE' && (
                              <span className="ml-2 inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-semibold bg-[#DCE4D8] text-[#4A553D]">
                                Quick Sale
                              </span>
                            )}
                          </td>
                          <td className="px-2 py-1 text-sm text-primaryText">{compName}</td>
                          <td className="px-2 py-1 text-sm text-primaryText">{s.quantitySold}</td>
                          <td className="px-2 py-1 text-sm text-primaryText">₹{Number(s.unitPrice || 0).toLocaleString('en-IN')}</td>
                          <td className="px-2 py-1 text-sm text-primaryText">₹{Number(s.totalAmount || 0).toLocaleString('en-IN')}</td>
                          <td className="px-2 py-1 text-sm text-primaryText">{formatShortDate(s.saleDate)}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </main>
      </div>
      <QuickSaleModal
        isOpen={quickSaleOpen}
        onClose={() => setQuickSaleOpen(false)}
        onSaleComplete={fetchAll}
      />
    </div>
  );
}

