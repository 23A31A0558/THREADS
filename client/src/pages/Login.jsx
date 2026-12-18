import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Shirt, Lock, Mail, ArrowRight } from 'lucide-react';

export default function Login() {
  const [email, setEmail] = useState('admin@threads.com');
  const [password, setPassword] = useState('password123');
  const [submitting, setSubmitting] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    const res = await login(email, password);
    setSubmitting(false);
    if (res.success) {
      navigate('/dashboard');
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-2xl shadow-xl border border-gray-200 overflow-hidden">
        {/* Brand Banner */}
        <div className="bg-slate-900 px-8 py-8 text-center text-white relative">
          <div className="w-14 h-14 bg-amber-500/20 border border-amber-500/30 rounded-2xl mx-auto flex items-center justify-center text-amber-400 mb-3 shadow-inner">
            <Shirt size={28} />
          </div>
          <h2 className="text-2xl font-extrabold tracking-wider text-amber-400">THREADS</h2>
          <p className="text-xs uppercase tracking-widest text-slate-400 mt-1">
            Smart Men's Wear Inventory & Retail Management
          </p>
        </div>

        {/* Form Body */}
        <div className="p-8">
          <h3 className="text-lg font-bold text-gray-900">Sign In to Your Store</h3>
          <p className="text-xs text-gray-500 mt-1">Enter your manager credentials to access the terminal.</p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1">
                Email Address
              </label>
              <div className="relative">
                <Mail size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="manager@threads.com"
                  className="w-full pl-9 pr-3 py-2 text-sm bg-gray-50 border border-gray-200 rounded-lg text-gray-900 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1">
                Password
              </label>
              <div className="relative">
                <Lock size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-9 pr-3 py-2 text-sm bg-gray-50 border border-gray-200 rounded-lg text-gray-900 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500"
                />
              </div>
            </div>

            {/* Quick Demo Credential Pill */}
            <div className="p-3 bg-amber-50 border border-amber-200/60 rounded-xl text-xs text-amber-900">
              <span className="font-bold">Default Demo Login:</span>
              <div className="mt-1 flex items-center justify-between font-mono text-[11px]">
                <span>admin@threads.com</span>
                <span>password123</span>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 px-4 bg-slate-900 hover:bg-slate-800 text-amber-400 font-semibold rounded-xl text-sm transition flex items-center justify-center space-x-2 shadow-md hover:shadow-lg disabled:opacity-50"
            >
              <span>{submitting ? 'Authenticating...' : 'Enter Dashboard'}</span>
              <ArrowRight size={16} />
            </button>
          </form>

          <div className="mt-6 text-center text-xs text-gray-500">
            Need an employee account?{' '}
            <Link to="/register" className="font-semibold text-slate-900 hover:text-amber-600 underline">
              Register here
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

