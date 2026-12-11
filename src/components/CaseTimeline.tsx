import React, { useState } from 'react';
import { Search, Calendar, MapPin, Sparkles, UserCheck, AlertTriangle, History } from 'lucide-react';
import { mockTimelineEvents } from '../data/mockIntelligenceData';
import { TimelineEvent } from '../types/intelligence';

export const CaseTimeline: React.FC = () => {
  const [selectedYear, setSelectedYear] = useState<number | 'ALL'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  const filteredEvents = mockTimelineEvents.filter((ev) => {
    if (selectedYear !== 'ALL' && ev.year !== selectedYear) return false;
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      ev.caseTitle.toLowerCase().includes(q) ||
      ev.caseId.toLowerCase().includes(q) ||
      ev.crimeType.toLowerCase().includes(q) ||
      ev.suspectsInvolved.some((s) => s.name.toLowerCase().includes(q) || s.alias.toLowerCase().includes(q))
    );
  });

  const availableYears = Array.from(new Set(mockTimelineEvents.map((e) => e.year))).sort();

  return (
    <div className="p-4 sm:p-5 space-y-4 max-w-5xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight font-display">Case Timeline & Historical Analysis</h1>
          <p className="text-xs text-slate-500 font-semibold mt-0.5">
            Chronological crime timeline tracking repeat suspects and historical cross-case links.
          </p>
        </div>

        {/* Filter Controls */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-1 bg-white border border-slate-200 p-1 rounded-full text-xs font-bold shadow-xs">
            <button
              onClick={() => setSelectedYear('ALL')}
              className={`px-3 py-1 rounded-full transition-all ${
                selectedYear === 'ALL' ? 'bg-[#E11D48] text-white shadow-xs font-extrabold' : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              All Years
            </button>
            {availableYears.map((yr) => (
              <button
                key={yr}
                onClick={() => setSelectedYear(yr)}
                className={`px-3 py-1 rounded-full transition-all ${
                  selectedYear === yr ? 'bg-[#E11D48] text-white shadow-xs font-extrabold' : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                {yr}
              </button>
            ))}
          </div>

          <div className="relative w-48">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search case or suspect..."
              className="w-full bg-white border border-slate-200 rounded-full pl-9 pr-3 py-1.5 text-xs text-slate-800 font-bold placeholder-slate-400 focus:outline-none focus:border-[#E11D48] shadow-xs"
            />
          </div>
        </div>
      </div>

      {/* Timeline Vertical Stream */}
      <div className="relative pl-7 border-l-2 border-slate-200 space-y-5 my-4">
        {filteredEvents.map((ev) => {
          const hasRepeatOffenders = ev.suspectsInvolved.some((s) => s.isRepeatOffender);

          return (
            <div key={ev.id} className="relative">
              {/* Timeline Bullet Node */}
              <div className={`absolute -left-[37px] top-2 w-7 h-7 rounded-full border-2 flex items-center justify-center font-bold text-xs ${
                hasRepeatOffenders 
                  ? 'bg-[#E11D48] border-white text-white shadow-md ring-2 ring-rose-400/40' 
                  : 'bg-slate-800 border-white text-white shadow-xs'
              }`}>
                <Calendar className="w-3.5 h-3.5" />
              </div>

              {/* Event Card */}
              <div className="donezo-card p-4.5 space-y-3.5">
                {/* Case Info Header */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
                  <div className="flex items-center gap-2.5">
                    <span className="px-3 py-1 text-xs font-black bg-[#E11D48] text-white rounded-full font-mono shadow-xs">
                      {ev.year}
                    </span>
                    <span className="text-xs font-bold text-slate-500 font-mono">{ev.date}</span>
                    <span className="text-xs font-extrabold text-slate-900 font-mono bg-slate-100 px-2 py-0.5 rounded-md">
                      {ev.caseId}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700 bg-slate-100 px-3 py-1 rounded-full">
                    <MapPin className="w-3.5 h-3.5 text-[#E11D48]" />
                    <span>{ev.location}</span>
                  </div>
                </div>

                {/* Case Title & Summary */}
                <div>
                  <h3 className="text-base font-extrabold text-slate-900 font-display">{ev.caseTitle}</h3>
                  <span className="inline-block px-2.5 py-0.5 text-[10px] font-extrabold text-rose-800 bg-rose-50 rounded-full font-mono mt-1">
                    {ev.crimeType}
                  </span>
                  <p className="text-xs text-slate-700 mt-1.5 leading-relaxed font-semibold">{ev.summary}</p>
                </div>

                {/* Historical Connection Highlight Banner */}
                {ev.historicalConnectionNote && (
                  <div className="p-3.5 rounded-xl bg-amber-50/90 border border-amber-200/90 flex items-start gap-3 shadow-xs">
                    <Sparkles className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                    <div>
                      <span className="text-xs font-black text-amber-900 tracking-wider font-mono uppercase block">
                        HISTORICAL CONNECTION FOUND
                      </span>
                      <p className="text-xs text-slate-800 font-semibold mt-0.5">
                        {ev.historicalConnectionNote}
                      </p>
                    </div>
                  </div>
                )}

                {/* Repeated Suspects Identified */}
                <div className="space-y-1.5 pt-1">
                  <span className="text-[11px] font-extrabold text-slate-400 uppercase tracking-wider block font-mono">
                    Suspects Identified & Repeat Entity Badges
                  </span>

                  <div className="flex flex-wrap items-center gap-2">
                    {ev.suspectsInvolved.map((sus) => (
                      <div 
                        key={sus.id} 
                        className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold border transition-all ${
                          sus.isRepeatOffender 
                            ? 'bg-rose-100/90 text-rose-900 border-rose-300 shadow-xs' 
                            : 'bg-slate-100 text-slate-800 border-slate-200'
                        }`}
                      >
                        <UserCheck className="w-3.5 h-3.5 text-rose-600" />
                        <span>{sus.name} ("{sus.alias}")</span>
                        
                        {sus.isRepeatOffender && (
                          <span className="px-2 py-0.2 text-[9px] bg-rose-600 text-white font-mono font-extrabold rounded-full flex items-center gap-0.5">
                            <History className="w-2.5 h-2.5 inline" /> {sus.appearanceCount} FIRs
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default CaseTimeline;
