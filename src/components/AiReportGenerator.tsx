import React, { useState } from 'react';
import { Download, Loader2, Sparkles, FileText, CheckCircle2, ShieldAlert } from 'lucide-react';
import { mockInvestigationReports } from '../data/mockIntelligenceData';
import { InvestigationReport } from '../types/intelligence';

export const AiReportGenerator: React.FC = () => {
  const [isGenerating, setIsGenerating] = useState(false);
  const [step, setStep] = useState(0);
  const [report, setReport] = useState<InvestigationReport | null>(mockInvestigationReports[0]);

  const steps = [
    'Parsing multi-source FIR knowledge graphs...',
    'Computing eigenvector centralities and bridge suspect nodes...',
    'Identifying cross-state gang collusion patterns...',
    'Synthesizing tactical law enforcement recommendations...'
  ];

  const handleGenerate = () => {
    setIsGenerating(true);
    setStep(0);
    const interval = setInterval(() => {
      setStep((p) => {
        if (p >= 3) { clearInterval(interval); setIsGenerating(false); setReport(mockInvestigationReports[0]); return 3; }
        return p + 1;
      });
    }, 800);
  };

  return (
    <div className="p-4 sm:p-5 space-y-4 max-w-5xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight font-display">AI Investigation Report Generator</h1>
          <p className="text-xs text-slate-500 font-semibold mt-0.5">Generate standardized intelligence briefs with AI synthesis and graph summaries.</p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            onClick={handleGenerate}
            disabled={isGenerating}
            className="px-4 py-2 rounded-full bg-[#E11D48] hover:bg-[#BE123C] text-white font-extrabold text-xs shadow-xs transition-all disabled:opacity-50 flex items-center gap-2"
          >
            {isGenerating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
            <span>{isGenerating ? 'Synthesizing...' : 'Generate Report'}</span>
          </button>
          {report && !isGenerating && (
            <button
              onClick={() => window.print()}
              className="px-4 py-2 rounded-full bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 font-extrabold text-xs shadow-xs transition-all flex items-center gap-2"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export PDF</span>
            </button>
          )}
        </div>
      </div>

      {isGenerating && (
        <div className="donezo-card p-6 text-center space-y-3">
          <Loader2 className="w-7 h-7 text-[#BE123C] animate-spin mx-auto" />
          <h3 className="text-sm font-extrabold text-slate-900 font-display">AI Intelligence Report Synthesis</h3>
          <p className="text-xs font-bold text-rose-800">{steps[step]}</p>
        </div>
      )}

      {report && !isGenerating && (
        <div className="donezo-card p-6 space-y-5 font-sans print:border-none print:shadow-none">
          <div className="border-b border-slate-200 pb-3 flex justify-between items-start">
            <div>
              <span className="px-2.5 py-0.5 bg-rose-100 text-rose-800 text-[10px] font-extrabold rounded-full">
                {report.classification} // LAW ENFORCEMENT INTELLIGENCE ONLY
              </span>
              <h2 className="text-xl font-extrabold text-slate-900 mt-2 font-display">{report.title}</h2>
              <p className="text-xs text-slate-500 font-semibold mt-0.5">Ref: {report.caseRef} • Generated: {report.generatedDate}</p>
            </div>
          </div>

          <div className="space-y-1.5">
            <h3 className="text-xs font-extrabold text-[#BE123C] uppercase tracking-wider font-mono">1. Executive Summary</h3>
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100 text-xs text-slate-800 leading-relaxed font-semibold">
              {report.executiveSummary}
            </div>
          </div>

          <div className="space-y-1.5">
            <h3 className="text-xs font-extrabold text-[#BE123C] uppercase tracking-wider font-mono">2. Primary Suspects</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
              {report.mainSuspects.map((s, idx) => (
                <div key={idx} className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                  <div className="flex justify-between items-center text-xs font-bold">
                    <span className="text-slate-900">{s.name} ("{s.alias}")</span>
                    <span className="font-mono font-extrabold text-rose-600">{s.riskScore}/100</span>
                  </div>
                  <p className="text-[10px] text-slate-500 font-semibold mt-0.5">{s.role}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <h3 className="text-xs font-extrabold text-[#BE123C] uppercase tracking-wider font-mono">3. Recommended Field Actions</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {report.recommendedActions.map((act, idx) => (
                <div key={idx} className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-950 font-semibold flex items-start gap-2">
                  <span className="font-bold text-[#BE123C] font-mono">{idx + 1}.</span>
                  <span>{act}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
