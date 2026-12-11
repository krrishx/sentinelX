import React, { useState, useEffect } from 'react';
import { Search, ShieldAlert, Award, ArrowUpDown, Sparkles, UserCheck } from 'lucide-react';
import { Suspect } from '../types/intelligence';
import { fetchSuspectRankings } from '../services/graphService';

interface SuspectRankingProps {
  onSelectSuspect?: (suspect: Suspect) => void;
  selectedSuspectId?: string;
}

export const SuspectRanking: React.FC<SuspectRankingProps> = ({
  onSelectSuspect,
  selectedSuspectId
}) => {
  const [suspects, setSuspects] = useState<Suspect[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [sortField, setSortField] = useState<'rank' | 'riskScore' | 'betweennessCentrality'>('rank');

  useEffect(() => {
    let isMounted = true;
    fetchSuspectRankings().then((data) => {
      if (isMounted) {
        setSuspects(data);
        setLoading(false);
      }
    });
    return () => { isMounted = false; };
  }, []);

  const filteredSuspects = suspects
    .filter((s) => {
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return (
        s.name.toLowerCase().includes(q) ||
        s.alias.toLowerCase().includes(q) ||
        s.gang.toLowerCase().includes(q)
      );
    })
    .sort((a, b) => {
      if (sortField === 'riskScore') return b.riskScore - a.riskScore;
      if (sortField === 'betweennessCentrality') return b.betweennessCentrality - a.betweennessCentrality;
      return a.rank - b.rank;
    });

  return (
    <div className="donezo-card p-4 space-y-3.5">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-base font-extrabold text-slate-900 font-display">Suspect Intelligence Ranking</h3>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-extrabold bg-rose-100 text-rose-800">
              important_nodes[]
            </span>
          </div>
          <p className="text-xs text-slate-500 font-semibold mt-0.5">
            Key targets prioritized by graph centrality and risk algorithm score.
          </p>
        </div>

        {/* Search & Sort */}
        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search suspect or gang..."
              className="bg-white border border-slate-200 rounded-full pl-9 pr-3 py-1.5 text-xs text-slate-800 font-extrabold placeholder-slate-400 focus:outline-none focus:border-[#E11D48] shadow-xs w-44 sm:w-56"
            />
          </div>

          <button
            onClick={() => setSortField((prev) => (prev === 'rank' ? 'riskScore' : prev === 'riskScore' ? 'betweennessCentrality' : 'rank'))}
            className="flex items-center gap-1 px-3 py-1.5 rounded-full bg-slate-100 hover:bg-slate-200 text-xs font-extrabold text-slate-700 transition-all"
            title="Toggle sort metric"
          >
            <ArrowUpDown className="w-3.5 h-3.5 text-rose-600" />
            <span>Sort: {sortField === 'rank' ? 'Rank' : sortField === 'riskScore' ? 'Risk' : 'Centrality'}</span>
          </button>
        </div>
      </div>

      {/* Leaderboard Table */}
      {loading ? (
        <div className="py-8 text-center text-xs font-bold text-slate-400">Loading suspect rankings...</div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left font-sans text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-[10px] font-extrabold text-slate-400 uppercase font-mono">
                <th className="py-2.5 px-3">Rank</th>
                <th className="py-2.5 px-3">Suspect Name</th>
                <th className="py-2.5 px-3">Risk Score</th>
                <th className="py-2.5 px-3">Connections</th>
                <th className="py-2.5 px-3">Community / Gang</th>
                <th className="py-2.5 px-3">Centrality Score</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredSuspects.map((s) => {
                const isSelected = selectedSuspectId === s.id;
                return (
                  <tr
                    key={s.id}
                    onClick={() => onSelectSuspect && onSelectSuspect(s)}
                    className={`cursor-pointer transition-all ${
                      isSelected
                        ? 'bg-rose-50/90 font-extrabold border-l-4 border-l-[#E11D48]'
                        : 'hover:bg-slate-50'
                    }`}
                  >
                    {/* Rank */}
                    <td className="py-3 px-3">
                      <span className={`inline-flex items-center justify-center w-7 h-7 rounded-lg font-mono font-extrabold text-xs ${
                        s.rank === 1 ? 'bg-rose-600 text-white shadow-xs' :
                        s.rank === 2 ? 'bg-rose-500 text-white' :
                        s.rank === 3 ? 'bg-rose-400 text-white' :
                        'bg-slate-100 text-slate-700'
                      }`}>
                        #{s.rank}
                      </span>
                    </td>

                    {/* Name & Alias */}
                    <td className="py-3 px-3">
                      <div className="text-slate-900 font-extrabold text-sm font-display">{s.name}</div>
                      <div className="text-[10px] text-rose-700 font-extrabold">"{s.alias}"</div>
                    </td>

                    {/* Risk Score */}
                    <td className="py-3 px-3">
                      <div className="flex items-center gap-1.5">
                        <ShieldAlert className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                        <span className="font-mono font-black text-rose-600 text-sm">{s.riskScore}/100</span>
                      </div>
                    </td>

                    {/* Connections */}
                    <td className="py-3 px-3">
                      <div className="space-y-0.5">
                        <div className="font-mono font-extrabold text-slate-800 text-xs">
                          {s.connectionsCount} People
                        </div>
                        <div className="text-[10px] text-slate-500 font-semibold">
                          {s.casesCount} Linked Cases
                        </div>
                      </div>
                    </td>

                    {/* Community / Gang */}
                    <td className="py-3 px-3">
                      <span className="px-2.5 py-1 text-[10px] font-extrabold bg-purple-100 text-purple-800 rounded-full inline-block">
                        {s.gang}
                      </span>
                    </td>

                    {/* Centrality Score */}
                    <td className="py-3 px-3 font-mono">
                      <div className="text-slate-900 font-extrabold text-xs">
                        Deg: <span className="text-slate-800">{s.degreeCentrality}</span>
                      </div>
                      <div className="text-[10px] font-extrabold text-rose-700">
                        Betw: <span>{s.betweennessCentrality}</span>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default SuspectRanking;
