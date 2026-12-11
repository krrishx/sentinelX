import React, { useState } from 'react';
import { Save, ToggleLeft, ToggleRight, Sliders, ShieldCheck } from 'lucide-react';

export const SettingsModule: React.FC = () => {
  const [similarityThreshold, setSimilarityThreshold] = useState(85);
  const [eigenvectorWeight, setEigenvectorWeight] = useState(70);
  const [autoCluster, setAutoCluster] = useState(true);
  const [savedSuccess, setSavedSuccess] = useState(false);

  const handleSave = () => {
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 2500);
  };

  return (
    <div className="p-6 space-y-6 max-w-4xl mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-800 tracking-tight font-sans">Settings & Thresholds</h1>
          <p className="text-xs text-slate-500 font-medium">Configure entity resolution cutoffs, graph physics, and AI model parameters.</p>
        </div>

        <button
          onClick={handleSave}
          className="px-5 py-2.5 rounded-full bg-[#065F46] hover:bg-[#047857] text-white font-bold text-xs shadow-md transition-all flex items-center gap-2"
        >
          <Save className="w-4 h-4" />
          <span>{savedSuccess ? 'Configurations Saved!' : 'Save Settings'}</span>
        </button>
      </div>

      <div className="donezo-card p-6 space-y-6">
        <h3 className="text-sm font-bold text-slate-800">AI Model Confidence & Threshold Cutoffs</h3>

        <div className="space-y-5 font-sans text-xs">
          <div className="space-y-2">
            <div className="flex justify-between font-bold">
              <span className="text-slate-700">Entity Resolution Match Cutoff:</span>
              <span className="text-[#065F46] font-mono">{similarityThreshold}%</span>
            </div>
            <input
              type="range" min="50" max="99" value={similarityThreshold}
              onChange={(e) => setSimilarityThreshold(Number(e.target.value))}
              className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-[#065F46]"
            />
            <p className="text-[11px] text-slate-500 font-medium">
              Entities with matching similarity above this score auto-merge into single graph nodes.
            </p>
          </div>

          <div className="space-y-2">
            <div className="flex justify-between font-bold">
              <span className="text-slate-700">Eigenvector & Centrality Weighting:</span>
              <span className="text-purple-700 font-mono">{eigenvectorWeight}%</span>
            </div>
            <input
              type="range" min="10" max="100" value={eigenvectorWeight}
              onChange={(e) => setEigenvectorWeight(Number(e.target.value))}
              className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-purple-600"
            />
            <p className="text-[11px] text-slate-500 font-medium">
              Controls bridge node influence on suspect risk score calculations.
            </p>
          </div>
        </div>
      </div>

      <div className="donezo-card p-6 space-y-4">
        <h3 className="text-sm font-bold text-slate-800">System Features</h3>

        <div className="flex items-center justify-between p-3 rounded-2xl bg-slate-50 border border-slate-100">
          <div>
            <p className="text-xs font-bold text-slate-800">Auto Louvain Gang Community Clustering</p>
            <p className="text-[11px] text-slate-500 font-medium">Automatically group dense graph components into gang cards.</p>
          </div>
          <button onClick={() => setAutoCluster(!autoCluster)} className="text-[#065F46]">
            {autoCluster ? <ToggleRight className="w-8 h-8" /> : <ToggleLeft className="w-8 h-8 text-slate-400" />}
          </button>
        </div>
      </div>
    </div>
  );
};
