import React from 'react';
import * as Icons from 'lucide-react';

export default function StatCard({ label, value, iconName, bgColor = 'bg-indigo-600', trend }) {
  const IconComponent = Icons[iconName] || Icons['Package'] || Icons['Box'];

  return (
    <div className="bg-white border border-gray-100 rounded-xl p-5 shadow-sm hover:shadow-md transition-shadow">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-gray-500">{label}</p>
          <p className="text-2xl font-bold text-gray-900 mt-1">{value ?? 0}</p>
          {trend && (
            <p className="text-xs text-emerald-600 font-medium mt-1">
              {trend}
            </p>
          )}
        </div>
        <div className={`w-12 h-12 rounded-xl flex items-center justify-center text-white ${bgColor}`}>
          {IconComponent && <IconComponent size={22} />}
        </div>
      </div>
    </div>
  );
}
