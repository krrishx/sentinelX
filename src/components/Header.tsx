import React, { useState } from 'react';
import { Search, Bell, Mail, Command } from 'lucide-react';

interface HeaderProps {
  onSearch?: (query: string) => void;
}

export const Header: React.FC<HeaderProps> = ({ onSearch }) => {
  const [searchQuery, setSearchQuery] = useState('');

  return (
    <header className="h-16 px-5 flex items-center justify-between gap-4 select-none shrink-0">
      {/* Search Input Bar */}
      <div className="flex-1 max-w-md">
        <div className="relative w-full">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              if (onSearch) onSearch(e.target.value);
            }}
            placeholder="Search FIR, suspect, vehicle or gang..."
            className="w-full bg-white border border-slate-200/90 rounded-full pl-11 pr-11 py-2 text-xs font-semibold text-slate-800 placeholder-slate-400 focus:outline-none focus:border-[#E63946] focus:ring-2 focus:ring-[#E63946]/10 shadow-xs transition-all"
          />
          <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-0.5 px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200 text-[11px] font-mono text-slate-500 font-bold">
            <Command className="w-3 h-3" />
            <span>F</span>
          </div>
        </div>
      </div>

      {/* Right Icons & User Profile */}
      <div className="flex items-center gap-3">
        {/* System Live Badge - #E63946 Red */}
        <div className="hidden lg:flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-rose-50 border border-rose-200/90 text-[#E63946] text-xs font-extrabold tracking-tight">
          <span className="w-2.5 h-2.5 rounded-full bg-[#E63946] animate-pulse"></span>
          <span>SentinelX AI Core</span>
        </div>

        {/* Mail Button */}
        <button 
          className="w-9 h-9 rounded-full bg-white border border-slate-200/90 flex items-center justify-center text-slate-600 hover:text-[#E63946] hover:border-rose-300 shadow-xs transition-all"
          title="Messages"
        >
          <Mail className="w-4 h-4" />
        </button>

        {/* Notification Bell */}
        <button 
          className="relative w-9 h-9 rounded-full bg-white border border-slate-200/90 flex items-center justify-center text-slate-600 hover:text-[#E63946] hover:border-rose-300 shadow-xs transition-all"
          title="Alerts"
        >
          <Bell className="w-4 h-4" />
          <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-[#E63946] rounded-full"></span>
        </button>

        {/* User Profile */}
        <div className="flex items-center gap-3 pl-2">
          <div className="w-9.5 h-9.5 rounded-full bg-gradient-to-br from-[#E63946] to-[#C1121F] text-white flex items-center justify-center font-extrabold text-xs shadow-sm border border-white">
            KS
          </div>
          <div className="hidden sm:block text-left">
            <p className="text-xs font-extrabold text-slate-900 leading-tight">Officer K. Sharma</p>
            <p className="text-[11px] text-slate-500 font-semibold leading-tight mt-0.5">ksharma@intel.gov.in</p>
          </div>
        </div>
      </div>
    </header>
  );
};
