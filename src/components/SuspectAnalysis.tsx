import React, { useState } from 'react';
import { Sparkles } from 'lucide-react';
import { ResponsiveContainer, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar } from 'recharts';
import { mockSuspects } from '../data/mockIntelligenceData';
import { Suspect } from '../types/intelligence';
import { SuspectRanking } from './SuspectRanking';

export const SuspectAnalysis: React.FC = () => {
  const [selectedSuspect, setSelectedSuspect] = useState<Suspect>(mockSuspects[0]);

  const radarMetrics = [
    { metric: 'Network Imp.', value: selectedSuspect.networkImportance },
    { metric: 'Degree Cent.', value: Math.round(selectedSuspect.degreeCentrality * 100) },
    { metric: 'Betweenness', value: Math.round(selectedSuspect.betweennessCentrality * 100) },
    { metric: 'Risk Score', value: selectedSuspect.riskScore },
    { metric: 'Connections', value: Math.min(selectedSuspect.connectionsCount * 5, 100) },
  ];

  return (
    <div className="p-4 sm:p-5 space-y-4 max-w-[1500px] mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight font-display">Suspect Ranking & Centrality Analysis</h1>
          <p className="text-xs text-slate-500 font-semibold mt-0.5">
            Graph centrality rankings, suspect risk scoring, and multi-dimensional threat analysis.
          </p>
        </div>
      </div>

      {/* Leaderboard Section (7 cols) + Deep Dive Panel (5 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5">
        <div className="lg:col-span-7">
          <SuspectRanking 
            onSelectSuspect={(s) => setSelectedSuspect(s)}
            selectedSuspectId={selectedSuspect.id}
          />
        </div>

        {/* Selected Suspect Deep Dive Panel */}
        <div className="lg:col-span-5 donezo-card p-4 flex flex-col justify-between space-y-4">
          <div className="space-y-3.5">
            <div className="flex items-start justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#BE123C] text-white flex items-center justify-center font-extrabold text-base shadow-sm">
                  #{selectedSuspect.rank}
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-slate-900 font-display">{selectedSuspect.name}</h3>
                  <p className="text-xs font-extrabold text-rose-800">Alias: "{selectedSuspect.alias}" • {selectedSuspect.gang}</p>
                </div>
              </div>

              <div className="text-right font-mono">
                <span className="text-[9px] text-slate-400 font-bold uppercase">NETWORK IMPORTANCE</span>
                <div className="text-lg font-extrabold text-[#BE123C]">{selectedSuspect.networkImportance}/100</div>
              </div>
            </div>

            {/* AI Explanation Box */}
            <div className="p-3 rounded-xl bg-rose-50/90 border border-rose-200 space-y-1">
              <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#BE123C]">
                <Sparkles className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                <span>AI Network Explanation</span>
              </div>
              <p className="text-xs text-slate-800 font-semibold leading-relaxed">
                "{selectedSuspect.aiExplanation}"
              </p>
            </div>

            {/* Radar Chart */}
            <div className="space-y-1.5">
              <span className="text-xs font-extrabold text-slate-800 font-display">Centrality Radar</span>
              <div className="h-44 w-full bg-slate-50 rounded-xl p-1 border border-slate-100">
                <ResponsiveContainer width="100%" height="100%">
                  <RadarChart cx="50%" cy="50%" outerRadius="70%" data={radarMetrics}>
                    <PolarGrid stroke="#E2E8F0" />
                    <PolarAngleAxis dataKey="metric" stroke="#64748B" tick={{ fontSize: 10, fontWeight: 'bold' }} />
                    <PolarRadiusAxis angle={30} domain={[0, 100]} stroke="#CBD5E1" />
                    <Radar name={selectedSuspect.name} dataKey="value" stroke="#E11D48" fill="#E11D48" fillOpacity={0.3} />
                  </RadarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Metrics Breakdown Grid */}
            <div className="grid grid-cols-2 gap-2.5 text-xs font-extrabold">
              <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80">
                <span className="text-slate-400 text-[9px] font-bold uppercase font-mono">Degree Centrality</span>
                <p className="font-extrabold text-slate-900 text-xs font-mono mt-0.5">{selectedSuspect.degreeCentrality}</p>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80">
                <span className="text-slate-400 text-[9px] font-bold uppercase font-mono">Betweenness Centrality</span>
                <p className="font-extrabold text-rose-700 text-xs font-mono mt-0.5">{selectedSuspect.betweennessCentrality}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SuspectAnalysis;
