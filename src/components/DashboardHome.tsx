import React from 'react';
import { 
  ArrowUpRight, 
  Plus, 
  Upload, 
  ChevronRight, 
  FileText, 
  Video
} from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, Cell, Tooltip } from 'recharts';

interface DashboardHomeProps {
  onNavigate: (tab: any) => void;
}

const analyticsBarData = [
  { day: 'S', val: 40, active: false },
  { day: 'M', val: 75, active: false },
  { day: 'T', val: 60, active: true, pct: '74%' },
  { day: 'W', val: 90, active: false },
  { day: 'T', val: 50, active: false },
  { day: 'F', val: 65, active: false },
  { day: 'S', val: 45, active: false },
];

const projectCasesList = [
  { id: 1, name: 'FIR-2026-104: Inter-state Arms Supply', date: 'Due: Aug 28, 2026', iconBg: 'bg-[#E63946]' },
  { id: 2, name: 'FIR-2024-520: Metro Extortion Racket', date: 'Due: Aug 30, 2026', iconBg: 'bg-[#C1121F]' },
  { id: 3, name: 'FIR-2026-090: Tech Park Crypto Siphoning', date: 'Due: Sep 02, 2026', iconBg: 'bg-amber-500' },
  { id: 4, name: 'FIR-2021-312: Armored Truck Robbery', date: 'Due: Sep 05, 2026', iconBg: 'bg-[#780016]' },
  { id: 5, name: 'FIR-2025-115: Maritime Narcotics Infiltration', date: 'Due: Sep 10, 2026', iconBg: 'bg-purple-600' },
];

const officerTeam = [
  { name: 'Officer Alexandra Deff', task: 'Tracking Vikram "Viper" Singh', status: 'Completed', badge: 'bg-rose-100 text-rose-800' },
  { name: 'Inspector Edwin Adenike', task: 'Analyzing Hawala Crypto Tumblers', status: 'In Progress', badge: 'bg-amber-100 text-amber-800' },
  { name: 'Analyst Isaac Oluwatemilorun', task: 'Cross-verifying JNPT Port ANPR Logs', status: 'Pending', badge: 'bg-slate-100 text-slate-800' },
  { name: 'Sub-Inspector David Oshodi', task: 'Mapping Cobra Syndicate Safehouses', status: 'In Progress', badge: 'bg-amber-100 text-amber-800' },
];

export const DashboardHome: React.FC<DashboardHomeProps> = ({ onNavigate }) => {
  return (
    <div className="p-5 sm:p-6 space-y-5 w-full mx-auto">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight font-display">Dashboard</h1>
          <p className="text-xs sm:text-sm text-slate-500 font-semibold mt-1">
            Plan, prioritize, and accomplish criminal network analysis with ease.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => onNavigate('fir-upload')}
            className="px-5 py-2.5 rounded-full bg-[#E63946] hover:bg-[#C1121F] text-white font-extrabold text-xs transition-all shadow-sm flex items-center gap-2"
          >
            <Plus className="w-4 h-4" />
            <span>Add Project Case</span>
          </button>
          <button
            onClick={() => onNavigate('fir-upload')}
            className="px-5 py-2.5 rounded-full bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 font-extrabold text-xs transition-all shadow-xs flex items-center gap-2"
          >
            <Upload className="w-4 h-4 text-slate-500" />
            <span>Import Case Data</span>
          </button>
        </div>
      </div>

      {/* Top 4 Display Metric Cards Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Rich #E63946 Red */}
        <div className="donezo-card-red p-5 flex flex-col justify-between space-y-4 relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs sm:text-sm font-extrabold text-rose-100 font-display">Total Projects Analyzed</span>
            <button 
              onClick={() => onNavigate('network-graph')}
              className="w-8 h-8 rounded-full bg-white/20 hover:bg-white/30 text-white flex items-center justify-center transition-all"
            >
              <ArrowUpRight className="w-4 h-4" />
            </button>
          </div>
          <div>
            <div className="text-4xl font-extrabold text-white tracking-tight font-mono">24</div>
            <div className="mt-3 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 text-xs font-extrabold text-rose-100">
              <span className="w-4 h-4 rounded-full bg-white text-[#E63946] flex items-center justify-center font-extrabold text-[9px]">↑</span>
              <span>Increased from last month</span>
            </div>
          </div>
        </div>

        {/* Card 2: Ended Projects */}
        <div className="donezo-card p-5 flex flex-col justify-between space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs sm:text-sm font-extrabold text-slate-600 font-display">Ended Projects (Solved)</span>
            <button 
              onClick={() => onNavigate('case-timeline')}
              className="w-8 h-8 rounded-full border border-slate-200 hover:bg-slate-100 text-slate-700 flex items-center justify-center transition-all"
            >
              <ArrowUpRight className="w-4 h-4" />
            </button>
          </div>
          <div>
            <div className="text-4xl font-extrabold text-slate-900 tracking-tight font-mono">10</div>
            <div className="mt-3 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 border border-slate-200 text-xs font-extrabold text-slate-700">
              <span className="w-4 h-4 rounded-full bg-slate-200 text-slate-700 flex items-center justify-center font-extrabold text-[9px]">↑</span>
              <span>Increased from last month</span>
            </div>
          </div>
        </div>

        {/* Card 3: Running Projects */}
        <div className="donezo-card p-5 flex flex-col justify-between space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs sm:text-sm font-extrabold text-slate-600 font-display">Running Projects</span>
            <button 
              onClick={() => onNavigate('fir-upload')}
              className="w-8 h-8 rounded-full border border-slate-200 hover:bg-slate-100 text-slate-700 flex items-center justify-center transition-all"
            >
              <ArrowUpRight className="w-4 h-4" />
            </button>
          </div>
          <div>
            <div className="text-4xl font-extrabold text-slate-900 tracking-tight font-mono">12</div>
            <div className="mt-3 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 border border-slate-200 text-xs font-extrabold text-slate-700">
              <span className="w-4 h-4 rounded-full bg-slate-200 text-slate-700 flex items-center justify-center font-extrabold text-[9px]">2</span>
              <span>Increased from last month</span>
            </div>
          </div>
        </div>

        {/* Card 4: Pending Project Links */}
        <div className="donezo-card p-5 flex flex-col justify-between space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs sm:text-sm font-extrabold text-slate-600 font-display">Pending Project Links</span>
            <button 
              onClick={() => onNavigate('suspect-analysis')}
              className="w-8 h-8 rounded-full border border-slate-200 hover:bg-slate-100 text-slate-700 flex items-center justify-center transition-all"
            >
              <ArrowUpRight className="w-4 h-4" />
            </button>
          </div>
          <div>
            <div className="text-4xl font-extrabold text-slate-900 tracking-tight font-mono">2</div>
            <div className="mt-3 inline-flex items-center gap-1 px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-xs font-extrabold text-amber-800">
              <span>On Discuss / Officer Review</span>
            </div>
          </div>
        </div>
      </div>

      {/* Middle Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Project Analytics Bar Chart (5 cols) */}
        <div className="lg:col-span-5 donezo-card p-5 space-y-4 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <h3 className="text-base sm:text-lg font-extrabold text-slate-900 font-display">Project Analytics</h3>
            <span className="text-xs text-slate-500 font-extrabold">Weekly Case Influx</span>
          </div>

          <div className="h-40 w-full pt-1">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analyticsBarData} margin={{ top: 5, right: 0, left: 0, bottom: 0 }}>
                <Tooltip 
                  contentStyle={{ backgroundColor: '#E63946', borderRadius: '8px', color: '#fff', fontSize: '11px', fontWeight: 'bold' }} 
                />
                <Bar dataKey="val" radius={[20, 20, 20, 20]}>
                  {analyticsBarData.map((entry, index) => (
                    <Cell 
                      key={`cell-${index}`} 
                      fill={index === 2 ? '#E63946' : index === 3 ? '#C1121F' : '#FAD2E1'} 
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="flex justify-between px-2 text-xs font-mono font-extrabold text-slate-400">
            <span>S</span><span>M</span><span>T</span><span>W</span><span>T</span><span>F</span><span>S</span>
          </div>
        </div>

        {/* Reminders Action Card (3 cols) */}
        <div className="lg:col-span-3 donezo-card p-5 flex flex-col justify-between space-y-4">
          <div className="space-y-2">
            <span className="text-xs font-extrabold text-slate-400 font-display">Reminders / Field Briefing</span>
            <h3 className="text-base font-extrabold text-slate-900 leading-snug font-display">
              Meeting with Anti-Terrorism Squad (ATS) Cell
            </h3>
            <p className="text-xs text-slate-500 font-extrabold">
              Time: 02.00 pm - 04.00 pm
            </p>
          </div>

          <button 
            onClick={() => onNavigate('ai-reports')}
            className="w-full py-2.5 rounded-full bg-[#E63946] hover:bg-[#C1121F] text-white font-extrabold text-xs transition-all shadow-sm flex items-center justify-center gap-2"
          >
            <Video className="w-4 h-4" />
            <span>Start Meeting Brief</span>
          </button>
        </div>

        {/* Priority Project Cases List (4 cols) */}
        <div className="lg:col-span-4 donezo-card p-5 space-y-3">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 className="text-base font-extrabold text-slate-900 font-display">Project Case Files</h3>
            <button 
              onClick={() => onNavigate('fir-upload')}
              className="px-3 py-1 rounded-full border border-slate-300 text-xs font-extrabold text-slate-800 hover:bg-slate-50 flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" /> New
            </button>
          </div>

          <div className="space-y-2.5">
            {projectCasesList.map((item) => (
              <div key={item.id} className="flex items-center justify-between p-2 rounded-xl hover:bg-slate-50 transition-all cursor-pointer" onClick={() => onNavigate('network-graph')}>
                <div className="flex items-center gap-3">
                  <div className={`w-8 h-8 rounded-lg ${item.iconBg} text-white flex items-center justify-center font-extrabold text-xs shrink-0 shadow-xs`}>
                    <FileText className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-xs font-extrabold text-slate-900 leading-tight">{item.name}</h4>
                    <p className="text-[11px] text-slate-500 font-semibold mt-0.5">{item.date}</p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-400" />
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom Grid: Balanced 7 cols + 5 cols layout (Time Tracker widget removed) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Team Collaboration (7 cols) */}
        <div className="lg:col-span-7 donezo-card p-5 space-y-3">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 className="text-base font-extrabold text-slate-900 font-display">Team Collaboration</h3>
            <button 
              onClick={() => onNavigate('suspect-analysis')}
              className="px-3 py-1 rounded-full border border-slate-300 text-xs font-extrabold text-slate-800 hover:bg-slate-50 flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" /> Add Member
            </button>
          </div>

          <div className="space-y-2.5">
            {officerTeam.map((member, i) => (
              <div key={i} className="flex items-center justify-between p-2 rounded-xl hover:bg-slate-50 transition-all">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-slate-200 flex items-center justify-center font-extrabold text-xs text-slate-900 border border-slate-300 shadow-xs">
                    {member.name.split(' ')[1]?.charAt(0) || 'O'}
                  </div>
                  <div>
                    <h4 className="text-xs font-extrabold text-slate-900 leading-tight">{member.name}</h4>
                    <p className="text-[11px] text-slate-500 font-semibold mt-0.5">Working on <span className="font-extrabold text-slate-800">{member.task}</span></p>
                  </div>
                </div>
                <span className={`px-2.5 py-0.5 text-[10px] font-extrabold rounded-full ${member.badge}`}>
                  {member.status}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Project Progress Ring (5 cols) */}
        <div className="lg:col-span-5 donezo-card p-5 flex flex-col justify-between space-y-4">
          <h3 className="text-base font-extrabold text-slate-900 font-display">Project Progress</h3>

          <div className="flex flex-col items-center justify-center py-2 relative">
            <div className="w-44 h-22 overflow-hidden relative flex items-end justify-center">
              <div className="w-44 h-44 rounded-full border-[18px] border-[#E63946] border-b-transparent border-l-transparent -rotate-45"></div>
            </div>
            <div className="text-center mt-[-10px]">
              <span className="text-3xl font-extrabold text-slate-900 font-display">41%</span>
              <p className="text-xs font-bold text-slate-400">Project Ended Coverage</p>
            </div>
          </div>

          <div className="flex justify-center items-center gap-4 text-xs font-extrabold text-slate-700 pt-2.5 border-t border-slate-100">
            <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-[#E63946]"></span> Completed</span>
            <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-[#C1121F]"></span> In Progress</span>
            <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-slate-300"></span> Pending</span>
          </div>
        </div>
      </div>
    </div>
  );
};
