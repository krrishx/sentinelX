import React from 'react';
import { 
  LayoutDashboard, 
  FileUp, 
  Share2, 
  UserSearch, 
  Clock, 
  Users2, 
  FileText, 
  Database, 
  Settings,
  ShieldAlert
} from 'lucide-react';

export type NavTab = 
  | 'dashboard'
  | 'fir-upload'
  | 'network-graph'
  | 'suspect-analysis'
  | 'case-timeline'
  | 'gang-detection'
  | 'ai-reports'
  | 'database'
  | 'settings';

interface SidebarProps {
  activeTab: NavTab;
  setActiveTab: (tab: NavTab) => void;
}

const mainMenuItems: { id: NavTab; label: string; icon: React.FC<{ className?: string }>; count?: string }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'fir-upload', label: 'FIR Intake', icon: FileUp, count: 'NEW' },
  { id: 'network-graph', label: 'Network Graph', icon: Share2 },
  { id: 'suspect-analysis', label: 'Suspect Analysis', icon: UserSearch },
  { id: 'case-timeline', label: 'Case Timeline', icon: Clock },
  { id: 'gang-detection', label: 'Gang Communities', icon: Users2 },
  { id: 'ai-reports', label: 'AI Reports', icon: FileText },
];

const generalMenuItems: { id: NavTab; label: string; icon: React.FC<{ className?: string }> }[] = [
  { id: 'database', label: 'Data Sources', icon: Database },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export const Sidebar: React.FC<SidebarProps> = ({ activeTab, setActiveTab }) => {
  return (
    <aside className="w-60 select-none shrink-0 flex flex-col h-full">
      <div className="bg-white rounded-[24px] border border-slate-200/90 p-4.5 shadow-xs flex-1 flex flex-col justify-between overflow-y-auto space-y-5">
        <div className="space-y-6">
          {/* Brand Logo Header - #E63946 Red Accent */}
          <div className="flex items-center gap-3 px-1 pt-1">
            <div className="w-11 h-11 rounded-2xl bg-[#E63946] flex items-center justify-center text-white shadow-md shrink-0">
              <ShieldAlert className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-extrabold text-slate-900 tracking-tight font-display leading-none">
                Sentinel<span className="text-[#E63946]">X</span>
              </h1>
              <span className="text-[11px] font-mono text-[#E63946] font-extrabold mt-1 block">
                SIH26189 Intel System
              </span>
            </div>
          </div>

          {/* MENU Category */}
          <div className="space-y-1">
            <p className="px-3 text-[11px] font-extrabold text-slate-400 uppercase tracking-widest mb-2 font-mono">
              MENU
            </p>
            {mainMenuItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl transition-all relative ${
                    isActive
                      ? 'bg-rose-50/90 text-[#E63946] font-extrabold'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50 font-bold'
                  }`}
                >
                  {isActive && (
                    <span className="absolute left-0 top-1/2 -translate-y-1/2 w-1.5 h-6 bg-[#E63946] rounded-r-full"></span>
                  )}
                  <div className="flex items-center gap-3 pl-1">
                    <Icon className={`w-4.5 h-4.5 ${isActive ? 'text-[#E63946]' : 'text-slate-400'}`} />
                    <span className="text-sm font-display tracking-tight">{item.label}</span>
                  </div>
                  {item.count && (
                    <span className="px-1.5 py-0.5 text-[10px] font-mono font-extrabold bg-[#E63946] text-white rounded-md">
                      {item.count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* GENERAL Category */}
          <div className="space-y-1">
            <p className="px-3 text-[11px] font-extrabold text-slate-400 uppercase tracking-widest mb-2 font-mono">
              GENERAL
            </p>
            {generalMenuItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all relative ${
                    isActive
                      ? 'bg-rose-50/90 text-[#E63946] font-extrabold'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50 font-bold'
                  }`}
                >
                  {isActive && (
                    <span className="absolute left-0 top-1/2 -translate-y-1/2 w-1.5 h-6 bg-[#E63946] rounded-r-full"></span>
                  )}
                  <Icon className={`w-4.5 h-4.5 ${isActive ? 'text-[#E63946]' : 'text-slate-400'}`} />
                  <span className="text-sm font-display tracking-tight">{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* System Footer Info (Clean & Simple, Download App removed) */}
        <div className="p-3 border-t border-slate-100 text-[11px] text-slate-400 font-mono space-y-1">
          <div className="flex justify-between">
            <span>Graph Engine:</span>
            <span className="text-[#E63946] font-bold">Active v3.4</span>
          </div>
          <div className="flex justify-between">
            <span>Records Indexed:</span>
            <span className="text-slate-700 font-bold">3.48M</span>
          </div>
        </div>
      </div>
    </aside>
  );
};
