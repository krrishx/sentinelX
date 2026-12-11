import React, { useState, useEffect } from 'react';
import { Users, Share2, Sparkles, MapPin, ShieldAlert, ArrowUpRight, CheckCircle2 } from 'lucide-react';
import { GangCluster, Suspect } from '../types/intelligence';
import { fetchCommunities, fetchSuspectRankings } from '../services/graphService';

export const GangDetection: React.FC = () => {
  const [communities, setCommunities] = useState<GangCluster[]>([]);
  const [suspects, setSuspects] = useState<Suspect[]>([]);
  const [selectedGang, setSelectedGang] = useState<GangCluster | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    let isMounted = true;
    Promise.all([fetchCommunities(), fetchSuspectRankings()]).then(([commsData, suspectsData]) => {
      if (isMounted) {
        setCommunities(commsData);
        setSuspects(suspectsData);
        if (commsData.length > 0) {
          setSelectedGang(commsData[0]);
        }
        setLoading(false);
      }
    });
    return () => { isMounted = false; };
  }, []);

  const membersList = suspects.filter(
    (s) => selectedGang && s.gang.toLowerCase().includes(selectedGang.name.toLowerCase())
  );

  return (
    <div className="p-4 sm:p-5 space-y-4 max-w-[1500px] mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight font-display">Gang Communities & Detection</h1>
          <p className="text-xs text-slate-500 font-semibold mt-0.5">
            Louvain community detection algorithm classifying organized syndicates and member clusters.
          </p>
        </div>

        <div className="flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-rose-50 border border-rose-200 text-xs font-extrabold text-rose-900">
          <Sparkles className="w-3.5 h-3.5 text-rose-600" />
          <span>{communities.length} COMMUNITIES DETECTED</span>
        </div>
      </div>

      {/* Gang Community Cards */}
      {loading ? (
        <div className="py-8 text-center text-xs font-bold text-slate-400">Loading gang communities...</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {communities.map((gang) => {
            const isSelected = selectedGang?.id === gang.id;
            return (
              <div
                key={gang.id}
                onClick={() => setSelectedGang(gang)}
                className={`donezo-card p-5 cursor-pointer transition-all space-y-3.5 ${
                  isSelected ? 'border-[#E11D48] ring-2 ring-[#E11D48]/10 bg-rose-50/20' : 'hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                  <div>
                    <h3 className="text-base font-extrabold text-slate-900 font-display">{gang.name}</h3>
                    <span className="text-xs font-mono font-extrabold text-rose-700">Gang ID: {gang.id} ({gang.codeName})</span>
                  </div>
                  <span className={`px-2.5 py-0.5 text-xs font-extrabold rounded-full ${
                    gang.threatLevel === 'CRITICAL' ? 'bg-rose-100 text-rose-800' : 'bg-amber-100 text-amber-800'
                  }`}>
                    {gang.threatLevel}
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="p-2 rounded-xl bg-slate-50 border border-slate-100">
                    <span className="text-[9px] font-bold text-slate-400 uppercase">Members</span>
                    <div className="text-base font-extrabold text-slate-900 font-mono mt-0.5">{gang.membersCount}</div>
                  </div>
                  <div className="p-2 rounded-xl bg-slate-50 border border-slate-100">
                    <span className="text-[9px] font-bold text-slate-400 uppercase">Connected Cases</span>
                    <div className="text-base font-extrabold text-[#BE123C] font-mono mt-0.5">{gang.casesCount}</div>
                  </div>
                  <div className="p-2 rounded-xl bg-slate-50 border border-slate-100">
                    <span className="text-[9px] font-bold text-slate-400 uppercase font-mono">Risk Score</span>
                    <div className="text-base font-extrabold text-rose-600 font-mono mt-0.5">{gang.riskScore}/100</div>
                  </div>
                </div>

                <div className="space-y-1 text-xs font-semibold text-slate-700">
                  <div className="flex justify-between">
                    <span>Key Leader:</span>
                    <span className="font-extrabold text-rose-700">{gang.leader}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Territory:</span>
                    <span className="font-extrabold text-slate-900 truncate max-w-[150px]">{gang.primaryTerritory}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Selected Gang Detailed View */}
      {selectedGang && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Members List */}
          <div className="lg:col-span-7 donezo-card p-4 space-y-3">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <div>
                <h3 className="text-sm font-extrabold text-slate-900 font-display">
                  {selectedGang.name} — Identifiable Members List
                </h3>
                <span className="text-xs text-slate-500 font-semibold">
                  Detected suspects associated with Gang ID: {selectedGang.id}
                </span>
              </div>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-extrabold bg-purple-100 text-purple-800 font-mono">
                {membersList.length} Key Suspects
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left font-sans text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-[10px] font-extrabold text-slate-400 uppercase font-mono">
                    <th className="py-2 px-2.5">Suspect Name</th>
                    <th className="py-2 px-2.5">Alias</th>
                    <th className="py-2 px-2.5">Risk Score</th>
                    <th className="py-2 px-2.5">Connected Cases</th>
                    <th className="py-2 px-2.5">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {membersList.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-4 text-center text-slate-400 font-semibold">
                        No specific suspects cataloged for this community yet.
                      </td>
                    </tr>
                  ) : (
                    membersList.map((m) => (
                      <tr key={m.id} className="hover:bg-slate-50">
                        <td className="py-2.5 px-2.5 font-extrabold text-slate-900 font-display">{m.name}</td>
                        <td className="py-2.5 px-2.5 font-mono text-rose-700 font-extrabold">"{m.alias}"</td>
                        <td className="py-2.5 px-2.5 font-mono text-rose-600 font-extrabold">{m.riskScore}/100</td>
                        <td className="py-2.5 px-2.5 font-mono text-slate-800 font-bold">{m.casesCount} Cases</td>
                        <td className="py-2.5 px-2.5">
                          <span className={`px-2 py-0.5 text-[9px] font-extrabold rounded-full ${
                            m.status === 'MOST WANTED' ? 'bg-rose-100 text-rose-800' :
                            m.status === 'ACTIVE' ? 'bg-amber-100 text-amber-800' :
                            'bg-slate-100 text-slate-700'
                          }`}>
                            {m.status}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Key Activities & Gang Intel */}
          <div className="lg:col-span-5 donezo-card p-4 space-y-3">
            <div className="border-b border-slate-100 pb-2">
              <h3 className="text-base font-extrabold text-slate-900 font-display">{selectedGang.name} Intelligence</h3>
              <p className="text-xs text-slate-500 font-semibold mt-0.5">{selectedGang.primaryTerritory}</p>
            </div>

            <div className="space-y-2">
              <span className="text-xs font-extrabold text-slate-800 font-display block">Primary Activities</span>
              <div className="space-y-1.5 font-semibold text-xs">
                {selectedGang.keyActivities.map((act, i) => (
                  <div key={i} className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 text-slate-800 flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-[#E11D48] shrink-0"></span>
                    <span className="font-extrabold text-slate-900">{act}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Inter-gang Alliances */}
            <div className="space-y-2 pt-1">
              <span className="text-xs font-extrabold text-slate-800 font-display block">Cross-Network Relations</span>
              <div className="space-y-1 text-xs">
                {selectedGang.associatedGangs.map((rel, idx) => (
                  <div key={idx} className="p-2 rounded-lg bg-slate-50 flex items-center justify-between border border-slate-100">
                    <span className="font-extrabold text-slate-900">{rel.name}</span>
                    <span className={`px-2 py-0.5 text-[9px] font-extrabold rounded-full ${
                      rel.relation === 'ALLIED' ? 'bg-emerald-100 text-emerald-800' :
                      rel.relation === 'RIVAL' ? 'bg-rose-100 text-rose-800' :
                      'bg-amber-100 text-amber-800'
                    }`}>
                      {rel.relation}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default GangDetection;
