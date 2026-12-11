import React, { useState } from 'react';
import { 
  X, 
  ShieldAlert, 
  Sparkles, 
  Activity, 
  FileText, 
  Users, 
  RefreshCw,
  AlertCircle,
  TrendingUp,
  TrendingDown,
  Info,
  Layers,
  Link2,
  Calendar,
  MapPin,
  CheckCircle2,
  HelpCircle,
  Clock,
  Car,
  Phone,
  Radio
} from 'lucide-react';
import { ApiNode, ApiEdge } from '../types/graph';

interface SuspectDrawerProps {
  nodeId: string | null;
  nodeData?: ApiNode | null;
  details?: any | null;
  allNodes?: ApiNode[];
  allEdges?: ApiEdge[];
  isLoading: boolean;
  isError: boolean;
  error?: any;
  onClose: () => void;
  onRetry?: () => void;
}

export const SuspectDrawer: React.FC<SuspectDrawerProps> = ({
  nodeId,
  nodeData,
  details,
  allNodes = [],
  allEdges = [],
  isLoading,
  isError,
  error,
  onClose,
  onRetry,
}) => {
  const [activeTab, setActiveTab] = useState<'profile' | 'current_fir' | 'historical' | 'resolution'>('profile');

  if (!nodeId) return null;

  // Merge nodeData and fetched details
  const merged: any = { ...(nodeData?.properties || {}), ...(nodeData || {}), ...(details || {}) };

  const name = merged.name || merged.label || `Node ${nodeId}`;
  const rawType = (merged.type || 'person').toLowerCase();
  const alias = merged.alias || (merged.aliases && merged.aliases[0]) || 'None';
  const riskScore = merged.riskScore ?? merged.risk_score ?? 50;
  const riskTier = merged.riskTier || merged.risk_tier || (riskScore >= 75 ? 'CRITICAL' : riskScore >= 55 ? 'HIGH' : riskScore >= 35 ? 'MODERATE' : 'LOW');
  const gang = merged.gang || (merged.community_id ? `Community #${merged.community_id}` : 'Independent');
  const degreeCentrality = merged.degreeCentrality ?? merged.degree_centrality ?? 0;
  const betweennessCentrality = merged.betweennessCentrality ?? merged.betweenness ?? 0;
  const keyRiskDrivers: string[] = merged.keyRiskDrivers || merged.key_risk_drivers || [];
  const shapExplanation = merged.shapExplanation || merged.shap_explanation;

  const provenance = merged.provenance || (merged.is_current_fir ? 'current_fir' : merged.is_historical ? 'historical_database' : 'current_fir');
  const isCurrentFir = Boolean(merged.is_current_fir || provenance === 'current_fir');
  const isHistorical = Boolean(merged.is_historical || provenance === 'historical_database');
  const matchStatus = merged.match_status || merged.historical_match?.match_status;
  const historicalMatch = merged.historical_match;

  // Compute connected current FIR edges vs historical edges for this node
  const connectedEdges = allEdges.filter(
    (e) => String(e.source) === String(nodeId) || String(e.target) === String(nodeId)
  );

  const currentFirEdges = connectedEdges.filter((e) => !e.is_historical && !e.is_bridge);
  const historicalEdges = connectedEdges.filter((e) => e.is_historical);
  const bridgeEdges = connectedEdges.filter((e) => e.is_bridge);

  const getTierBadgeColor = (tier: string) => {
    switch (tier.toUpperCase()) {
      case 'CRITICAL': return 'bg-rose-600 text-white';
      case 'HIGH': return 'bg-amber-500 text-white';
      case 'MODERATE': return 'bg-blue-600 text-white';
      case 'LOW': return 'bg-emerald-600 text-white';
      default: return 'bg-slate-700 text-white';
    }
  };

  const getNodeLabel = (id: string) => {
    const found = allNodes.find((n) => String(n.id) === String(id));
    return found?.label || id;
  };

  const renderTypeIcon = () => {
    if (rawType.includes('case')) return <FileText className="w-5 h-5 text-blue-500" />;
    if (rawType.includes('veh')) return <Car className="w-5 h-5 text-amber-500" />;
    if (rawType.includes('phone')) return <Phone className="w-5 h-5 text-cyan-500" />;
    if (rawType.includes('loc')) return <MapPin className="w-5 h-5 text-emerald-500" />;
    if (rawType.includes('gang')) return <Radio className="w-5 h-5 text-purple-500" />;
    return <Users className="w-5 h-5 text-rose-500" />;
  };

  return (
    <div className="h-full bg-white/95 backdrop-blur-md border border-slate-200 shadow-xl rounded-2xl flex flex-col overflow-hidden text-slate-900 animate-in slide-in-from-right duration-200">
      {/* Header */}
      <div className="p-4 border-b border-slate-100 flex items-start justify-between bg-slate-50/80">
        <div className="space-y-1">
          <div className="flex items-center gap-1.5 flex-wrap">
            {rawType.includes('person') ? (
              <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider ${getTierBadgeColor(riskTier)} shadow-xs`}>
                {riskTier} TIER
              </span>
            ) : (
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-slate-900 text-white shadow-xs">
                {rawType.toUpperCase()}
              </span>
            )}

            {isCurrentFir && (
              <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold font-mono bg-rose-100 text-rose-800 border border-rose-200">
                CURRENT FIR
              </span>
            )}
            {isHistorical && (
              <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold font-mono bg-blue-100 text-blue-800 border border-blue-200">
                HISTORICAL DB
              </span>
            )}
            {matchStatus === 'confirmed' && (
              <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold font-mono bg-emerald-100 text-emerald-800 border border-emerald-300 flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                CONFIRMED MATCH
              </span>
            )}
            {matchStatus === 'possible' && (
              <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold font-mono bg-amber-100 text-amber-800 border border-amber-300 flex items-center gap-1">
                <HelpCircle className="w-3 h-3 text-amber-600" />
                POSSIBLE MATCH
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 pt-0.5">
            {renderTypeIcon()}
            <h2 className="text-lg font-extrabold text-slate-900 tracking-tight font-display">{name}</h2>
          </div>

          {rawType.includes('person') && (
            <p className="text-xs font-bold text-rose-700">Alias: "{alias}" • {gang}</p>
          )}
          {rawType.includes('case') && merged.crime_type && (
            <p className="text-xs font-bold text-slate-600">{merged.crime_type}</p>
          )}
        </div>

        <button
          onClick={onClose}
          className="p-1.5 text-slate-400 hover:text-slate-800 hover:bg-slate-200/60 rounded-full transition-all cursor-pointer"
          title="Close Panel"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Tabs */}
      <div className="flex items-center border-b border-slate-200 bg-slate-100/70 p-1 text-xs font-black">
        <button
          onClick={() => setActiveTab('profile')}
          className={`flex-1 py-1.5 px-2 rounded-lg text-center transition-all cursor-pointer ${
            activeTab === 'profile' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-900'
          }`}
        >
          Profile
        </button>
        <button
          onClick={() => setActiveTab('current_fir')}
          className={`flex-1 py-1.5 px-2 rounded-lg text-center transition-all cursor-pointer ${
            activeTab === 'current_fir' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-900'
          }`}
        >
          FIR Links ({currentFirEdges.length})
        </button>
        <button
          onClick={() => setActiveTab('historical')}
          className={`flex-1 py-1.5 px-2 rounded-lg text-center transition-all cursor-pointer ${
            activeTab === 'historical' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-900'
          }`}
        >
          History ({historicalEdges.length + bridgeEdges.length})
        </button>
        {(historicalMatch || matchStatus) && (
          <button
            onClick={() => setActiveTab('resolution')}
            className={`flex-1 py-1.5 px-2 rounded-lg text-center transition-all cursor-pointer ${
              activeTab === 'resolution' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            Resolution
          </button>
        )}
      </div>

      {/* Loading State */}
      {isLoading && (
        <div className="flex-1 flex flex-col items-center justify-center p-6 space-y-3">
          <RefreshCw className="w-8 h-8 text-[#E11D48] animate-spin" />
          <p className="text-xs font-extrabold text-slate-600">Loading intelligence data & TreeSHAP...</p>
        </div>
      )}

      {/* Error State */}
      {!isLoading && isError && (
        <div className="flex-1 flex flex-col items-center justify-center p-6 text-center space-y-3">
          <AlertCircle className="w-10 h-10 text-rose-500" />
          <div>
            <h4 className="text-sm font-extrabold text-slate-900">Failed to Load Node Details</h4>
            <p className="text-xs text-slate-500 mt-1 font-semibold">
              {error?.message || 'Unable to communicate with backend service.'}
            </p>
          </div>
          {onRetry && (
            <button
              onClick={onRetry}
              className="px-4 py-1.5 rounded-full bg-[#E11D48] hover:bg-rose-700 text-white text-xs font-extrabold flex items-center gap-1.5 transition-all shadow-sm cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Retry Fetch</span>
            </button>
          )}
        </div>
      )}

      {/* Main Details Body */}
      {!isLoading && !isError && (
        <div className="flex-1 overflow-y-auto p-4 space-y-4 font-sans text-xs">

          {/* TAB: PROFILE */}
          {activeTab === 'profile' && (
            <div className="space-y-4">
              {/* If Case node */}
              {rawType.includes('case') ? (
                <div className="p-3.5 rounded-2xl bg-slate-900 text-white space-y-3 shadow-md">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-mono font-bold uppercase text-slate-400">Case Record</span>
                    <FileText className="w-4 h-4 text-blue-400" />
                  </div>
                  <div className="space-y-1.5">
                    <div className="text-lg font-black text-white">{name}</div>
                    {merged.crime_type && (
                      <p className="text-xs font-semibold text-blue-300">{merged.crime_type}</p>
                    )}
                    {merged.case_date && (
                      <div className="flex items-center gap-1.5 text-xs text-slate-400">
                        <Calendar className="w-3.5 h-3.5 text-slate-500" />
                        <span>Registered Date: <strong className="text-white">{merged.case_date}</strong></span>
                      </div>
                    )}
                    {merged.location && (
                      <div className="flex items-center gap-1.5 text-xs text-slate-400">
                        <MapPin className="w-3.5 h-3.5 text-slate-500" />
                        <span>Incident Jurisdiction: <strong className="text-white">{merged.location}</strong></span>
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                /* Person Risk Card */
                <div className="p-3.5 rounded-2xl bg-gradient-to-br from-slate-900 via-slate-850 to-slate-900 text-white space-y-2 shadow-md">
                  <div className="flex items-center justify-between text-slate-300">
                    <span className="text-[10px] font-extrabold uppercase font-mono tracking-wider">Analytical Model Risk Estimate</span>
                    <ShieldAlert className="w-4 h-4 text-rose-400" />
                  </div>
                  <div className="flex items-baseline gap-2">
                    <div className="text-3xl font-black font-mono text-rose-400">
                      {Math.round(riskScore)}
                    </div>
                    <span className="text-xs font-bold text-slate-400">/ 100</span>
                    <span className={`ml-auto px-2.5 py-0.5 rounded text-[10px] font-extrabold ${getTierBadgeColor(riskTier)}`}>
                      {riskTier}
                    </span>
                  </div>
                  <p className="text-[10px] text-slate-400 leading-tight">
                    Derived from topological features and intelligence attributes. Neutral analytical assessment.
                  </p>
                </div>
              )}

              {/* Historical Attributes if present */}
              {(merged.address || merged.age) && (
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1 text-slate-700 font-semibold">
                  <div className="text-[10px] uppercase font-mono text-slate-400 font-bold">Historical Record Profile</div>
                  {merged.age && <div>Age: <strong className="text-slate-900">{merged.age} yrs</strong></div>}
                  {merged.address && <div>Known Address: <strong className="text-slate-900">{merged.address}</strong></div>}
                </div>
              )}

              {/* Centrality Metrics */}
              <div className="space-y-1.5">
                <div className="flex items-center gap-1.5 text-slate-800 font-extrabold font-display">
                  <Activity className="w-4 h-4 text-[#E63946]" />
                  <span>Network Topology Metrics</span>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80">
                    <div className="text-[9px] font-bold text-slate-400 uppercase font-mono">Degree Centrality</div>
                    <div className="text-base font-black font-mono text-slate-900 mt-0.5">{degreeCentrality}</div>
                    <p className="text-[9px] text-slate-500 font-medium mt-0.5">Direct connections ratio</p>
                  </div>

                  <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80">
                    <div className="text-[9px] font-bold text-slate-400 uppercase font-mono">Betweenness Centrality</div>
                    <div className="text-base font-black font-mono text-[#BE123C] mt-0.5">{betweennessCentrality}</div>
                    <p className="text-[9px] text-slate-500 font-medium mt-0.5">Bridge influence score</p>
                  </div>
                </div>
              </div>

              {/* Key Risk Drivers */}
              {keyRiskDrivers.length > 0 && (
                <div className="p-3 rounded-xl bg-rose-50/80 border border-rose-200 space-y-1.5">
                  <div className="flex items-center gap-1.5 text-xs font-extrabold text-rose-900 font-display">
                    <Info className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                    <span>Primary Risk Factors</span>
                  </div>
                  <ul className="space-y-1 text-slate-700 text-[11px] font-semibold">
                    {keyRiskDrivers.map((driver, i) => (
                      <li key={i} className="flex items-start gap-1.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-rose-600 shrink-0 mt-1"></span>
                        <span>{driver}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* TreeSHAP Feature Attribution Chart */}
              {shapExplanation?.features && shapExplanation.features.length > 0 && (
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5 text-xs font-extrabold text-slate-900 font-display">
                      <Sparkles className="w-3.5 h-3.5 text-rose-600" />
                      <span>TreeSHAP Feature Attributions</span>
                    </div>
                    <span className="text-[9px] font-mono text-slate-400">Base: {shapExplanation.base_value}</span>
                  </div>

                  <div className="space-y-2">
                    {shapExplanation.features.map((feat: any, idx: number) => {
                      const isPositive = feat.shap_value > 0;
                      const absVal = Math.abs(feat.shap_value);
                      const barWidth = Math.min(100, Math.max(10, absVal * 12));

                      return (
                        <div key={idx} className="space-y-0.5">
                          <div className="flex items-center justify-between text-[10px] font-bold">
                            <span className="text-slate-700 truncate max-w-[170px]" title={feat.feature}>
                              {feat.feature}
                            </span>
                            <span className={`font-mono flex items-center gap-0.5 ${isPositive ? 'text-rose-600' : 'text-emerald-600'}`}>
                              {isPositive ? <TrendingUp className="w-2.5 h-2.5" /> : <TrendingDown className="w-2.5 h-2.5" />}
                              {feat.shap_value > 0 ? `+${feat.shap_value}` : feat.shap_value}
                            </span>
                          </div>
                          <div className="h-1.5 w-full bg-slate-200 rounded-full overflow-hidden flex">
                            <div
                              className={`h-full rounded-full ${isPositive ? 'bg-rose-500' : 'bg-emerald-500'}`}
                              style={{ width: `${barWidth}%` }}
                            ></div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB: CURRENT FIR CONNECTIONS */}
          {activeTab === 'current_fir' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-extrabold text-slate-900 text-xs">Current FIR Relationships</span>
                <span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 font-mono text-[10px] font-bold">
                  {currentFirEdges.length} links
                </span>
              </div>

              {currentFirEdges.length === 0 ? (
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-center text-slate-500">
                  No direct current FIR relationships found for this node.
                </div>
              ) : (
                <div className="space-y-2">
                  {currentFirEdges.map((edge, idx) => {
                    const otherId = String(edge.source) === String(nodeId) ? edge.target : edge.source;
                    const otherLabel = getNodeLabel(otherId);

                    return (
                      <div key={idx} className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="font-mono text-[10px] font-bold text-rose-600 uppercase">
                            {edge.relation}
                          </span>
                          <span className="text-[10px] font-mono text-slate-400">
                            {Math.round(edge.weight * 100)}% conf
                          </span>
                        </div>
                        <div className="font-bold text-slate-900 text-xs flex items-center gap-1">
                          <span>Connected to:</span>
                          <span className="text-slate-900 bg-white px-2 py-0.5 rounded border border-slate-200">{otherLabel}</span>
                        </div>
                        {edge.reason && (
                          <p className="text-[11px] text-slate-600 italic border-l-2 border-rose-400 pl-2 mt-1">
                            "{edge.reason}"
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* TAB: HISTORICAL CONNECTIONS */}
          {activeTab === 'historical' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-extrabold text-slate-900 text-xs">Documented Historical Database Links</span>
                <span className="px-2 py-0.5 rounded-full bg-blue-100 text-blue-800 font-mono text-[10px] font-bold">
                  {historicalEdges.length + bridgeEdges.length} links
                </span>
              </div>

              {/* Bridge Link Information */}
              {bridgeEdges.map((bridge, idx) => (
                <div key={idx} className="p-3 rounded-xl bg-amber-50 border border-amber-200 space-y-1">
                  <div className="flex items-center gap-1.5 text-amber-900 font-extrabold text-xs">
                    <Link2 className="w-4 h-4 text-amber-600" />
                    <span>Historical Entity Resolution Bridge</span>
                  </div>
                  <p className="text-[11px] text-amber-800 font-medium">
                    {bridge.reason || 'Connected to historical record profile.'}
                  </p>
                </div>
              ))}

              {historicalEdges.length === 0 && bridgeEdges.length === 0 ? (
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-center text-slate-500">
                  No historical database connections documented for this entity.
                </div>
              ) : (
                <div className="space-y-2">
                  {historicalEdges.map((edge, idx) => {
                    const otherId = String(edge.source) === String(nodeId) ? edge.target : edge.source;
                    const otherLabel = getNodeLabel(otherId);

                    return (
                      <div key={idx} className="p-3 rounded-xl bg-blue-50/60 border border-blue-200 space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="font-mono text-[10px] font-bold text-blue-700 uppercase">
                            {edge.relation}
                          </span>
                          <span className="text-[10px] font-mono text-slate-500">
                            Weight: {edge.weight}
                          </span>
                        </div>
                        <div className="font-bold text-slate-900 text-xs flex items-center gap-1">
                          <span>Historical Node:</span>
                          <span className="text-blue-900 bg-white px-2 py-0.5 rounded border border-blue-200">{otherLabel}</span>
                        </div>
                        {edge.reason && (
                          <p className="text-[11px] text-slate-700 border-l-2 border-blue-400 pl-2 mt-1">
                            {edge.reason}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* TAB: ENTITY RESOLUTION DETAILS */}
          {activeTab === 'resolution' && (
            <div className="space-y-3">
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[10px] font-bold uppercase text-slate-500">Match Status</span>
                  <span className={`px-2 py-0.5 rounded-full font-mono text-[10px] font-black uppercase ${
                    matchStatus === 'confirmed' ? 'bg-emerald-100 text-emerald-800 border border-emerald-300' :
                    matchStatus === 'possible' ? 'bg-amber-100 text-amber-800 border border-amber-300' :
                    'bg-slate-200 text-slate-700'
                  }`}>
                    {matchStatus || 'NO MATCH'}
                  </span>
                </div>

                {historicalMatch && (
                  <div className="space-y-2 pt-2 border-t border-slate-200">
                    <div>
                      <div className="text-[10px] text-slate-500 font-bold uppercase font-mono">Matched Historical Record</div>
                      <div className="text-sm font-extrabold text-slate-900">{historicalMatch.historical_label} ({historicalMatch.historical_entity_id})</div>
                    </div>

                    <div>
                      <div className="text-[10px] text-slate-500 font-bold uppercase font-mono">Matching Factors</div>
                      <div className="flex flex-wrap gap-1 mt-1">
                        {historicalMatch.matched_by?.map((f: string, idx: number) => (
                          <span key={idx} className="px-2 py-0.5 rounded-md bg-slate-200 text-slate-800 font-mono text-[10px] font-bold">
                            {f}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div>
                      <div className="text-[10px] text-slate-500 font-bold uppercase font-mono">Evidence Used</div>
                      <p className="text-xs text-slate-700 font-medium mt-0.5">
                        {historicalMatch.matching_evidence}
                      </p>
                    </div>

                    <div>
                      <div className="text-[10px] text-slate-500 font-bold uppercase font-mono">Provenance & Source</div>
                      <p className="text-xs font-mono text-slate-600">
                        {historicalMatch.provenance || 'historical_database'}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

        </div>
      )}
    </div>
  );
};

export default SuspectDrawer;
