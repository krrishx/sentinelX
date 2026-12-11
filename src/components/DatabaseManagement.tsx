import React, { useState, useRef } from 'react';
import { Database, Upload, RefreshCw, FileSpreadsheet, CheckCircle2, Sparkles, ArrowRight, Plus } from 'lucide-react';
import { mockDatasets } from '../data/mockIntelligenceData';
import { injectExcelGraphData } from '../services/graphService';

interface DatabaseManagementProps {
  onNavigateToGraph?: () => void;
}

export const DatabaseManagement: React.FC<DatabaseManagementProps> = ({ onNavigateToGraph }) => {
  const [datasets, setDatasets] = useState(mockDatasets);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [excelFileName, setExcelFileName] = useState('Suspect_Criminal_Registry_2026.xlsx');
  const [isProcessing, setIsProcessing] = useState(false);
  const [uploadSuccessStats, setUploadSuccessStats] = useState<{ newNodesCount: number; newEdgesCount: number } | null>(null);

  const excelInputRef = useRef<HTMLInputElement>(null);

  const processExcelFile = (fileName: string) => {
    setIsProcessing(true);
    setTimeout(() => {
      const stats = injectExcelGraphData(fileName);

      setUploadSuccessStats({
        newNodesCount: stats.newNodesCount,
        newEdgesCount: stats.newEdgesCount
      });

      const newDataset = {
        id: `ds-${Date.now()}`,
        name: `Excel Import: ${fileName}`,
        recordsCount: 4200,
        fileFormat: 'EXCEL' as const,
        lastUpdated: 'Just now',
        qualityScore: 99.2,
        status: 'ACTIVE' as const
      };

      setDatasets((prev) => [newDataset, ...prev]);
      setIsProcessing(false);
      setShowUploadModal(false);
    }, 1000);
  };

  const handleExcelFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setExcelFileName(file.name);
      processExcelFile(file.name);
    }
  };

  const handleExcelUpload = (e: React.FormEvent) => {
    e.preventDefault();
    processExcelFile(excelFileName);
  };

  return (
    <div className="p-6 space-y-6 max-w-5xl mx-auto">
      {/* Hidden File Input for Native Excel Selection */}
      <input
        type="file"
        ref={excelInputRef}
        onChange={handleExcelFileSelect}
        accept=".xlsx,.xls,.csv"
        className="hidden"
      />

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-800 tracking-tight font-sans">Data Sources & Excel Ingestion</h1>
          <p className="text-xs text-slate-500 font-medium">
            Upload Excel (.xlsx, .xls) & CSV dataset files to automatically parse entities and build knowledge graphs.
          </p>
        </div>

        <button
          onClick={() => excelInputRef.current?.click()}
          className="px-5 py-2.5 rounded-full bg-[#065F46] hover:bg-[#047857] text-white font-bold text-xs shadow-md transition-all flex items-center gap-2"
        >
          <FileSpreadsheet className="w-4 h-4" />
          <span>Upload Excel / CSV Dataset</span>
        </button>
      </div>

      {/* Excel Graph Success Banner */}
      {uploadSuccessStats && (
        <div className="p-4 rounded-2xl bg-gradient-to-r from-emerald-900 to-slate-900 text-white flex flex-col sm:flex-row items-center justify-between gap-3 shadow-md">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-600 flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-5 h-5 text-white" />
            </div>
            <div>
              <h4 className="text-sm font-extrabold font-display">Excel File Processed into Knowledge Graph!</h4>
              <p className="text-xs text-emerald-200 font-semibold mt-0.5">
                Added {uploadSuccessStats.newNodesCount} graph nodes & {uploadSuccessStats.newEdgesCount} relationships from Excel sheet.
              </p>
            </div>
          </div>

          {onNavigateToGraph && (
            <button
              onClick={onNavigateToGraph}
              className="px-5 py-2.5 rounded-full bg-white text-slate-900 hover:bg-emerald-50 text-xs font-black shadow-md flex items-center gap-2 transition-all shrink-0"
            >
              <span>View Generated Graph</span>
              <ArrowRight className="w-4 h-4 text-emerald-700" />
            </button>
          )}
        </div>
      )}

      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="donezo-card p-5 space-y-1">
          <span className="text-xs font-semibold text-slate-400">Total Ingested Records</span>
          <p className="text-3xl font-extrabold text-slate-800 tracking-tight">3,490,090</p>
          <span className="text-[11px] font-semibold text-[#065F46]">Across {datasets.length} active data stores</span>
        </div>
        <div className="donezo-card p-5 space-y-1">
          <span className="text-xs font-semibold text-slate-400">Data Quality Score</span>
          <p className="text-3xl font-extrabold text-emerald-700 tracking-tight">98.4%</p>
          <span className="text-[11px] font-semibold text-slate-500">Excel Schema validated & normalized</span>
        </div>
        <div className="donezo-card p-5 space-y-1">
          <span className="text-xs font-semibold text-slate-400">Encryption Level</span>
          <p className="text-3xl font-extrabold text-slate-800 tracking-tight">AES-256</p>
          <span className="text-[11px] font-semibold text-[#065F46]">FIPS 140-2 Compliant</span>
        </div>
      </div>

      {/* Connected Repositories */}
      <div className="donezo-card p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <h3 className="text-sm font-bold text-slate-800">Connected Repositories & Excel Datasets</h3>
          <div className="flex items-center gap-2">
            <button
              onClick={() => excelInputRef.current?.click()}
              className="px-3.5 py-1.5 rounded-full bg-emerald-100 text-emerald-900 font-extrabold text-xs hover:bg-emerald-200 transition-all flex items-center gap-1.5"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Select File</span>
            </button>
            <span className="text-xs font-semibold text-emerald-800 flex items-center gap-1.5">
              <RefreshCw className="w-3.5 h-3.5 animate-spin" /> Auto-sync active
            </span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left font-sans text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-[10px] font-semibold text-slate-400 uppercase">
                <th className="py-2.5 px-3">Dataset Name</th>
                <th className="py-2.5 px-3">Format</th>
                <th className="py-2.5 px-3">Records Count</th>
                <th className="py-2.5 px-3">Quality Score</th>
                <th className="py-2.5 px-3">Last Synced</th>
                <th className="py-2.5 px-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {datasets.map((ds) => (
                <tr key={ds.id} className="hover:bg-slate-50 transition-colors">
                  <td className="py-3 px-3 font-bold text-slate-800 flex items-center gap-2">
                    {ds.fileFormat === 'EXCEL' ? (
                      <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
                    ) : (
                      <Database className="w-4 h-4 text-[#065F46]" />
                    )}
                    <span>{ds.name}</span>
                  </td>
                  <td className="py-3 px-3">
                    <span className={`px-2.5 py-0.5 text-[10px] font-bold rounded-full ${
                      ds.fileFormat === 'EXCEL' ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-700'
                    }`}>
                      {ds.fileFormat}
                    </span>
                  </td>
                  <td className="py-3 px-3 font-mono font-bold text-slate-800">{ds.recordsCount.toLocaleString()}</td>
                  <td className="py-3 px-3 font-bold text-emerald-700">{ds.qualityScore}%</td>
                  <td className="py-3 px-3 text-slate-500 font-medium">{ds.lastUpdated}</td>
                  <td className="py-3 px-3">
                    <span className="px-2.5 py-0.5 text-[10px] font-bold rounded-full bg-emerald-100 text-[#065F46]">
                      {ds.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Excel Upload Modal */}
      {showUploadModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-5 max-w-md w-full space-y-4 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <div className="flex items-center gap-2">
                <FileSpreadsheet className="w-5 h-5 text-emerald-600" />
                <h3 className="text-base font-extrabold text-slate-900 font-display">Upload Excel / CSV Dataset</h3>
              </div>
              <button onClick={() => setShowUploadModal(false)} className="text-slate-400 hover:text-slate-700 font-bold">✕</button>
            </div>

            <form onSubmit={handleExcelUpload} className="space-y-3.5 text-xs font-bold">
              <div>
                <label className="text-slate-500 block mb-1">Excel File Name (.xlsx / .csv)</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={excelFileName}
                    onChange={(e) => setExcelFileName(e.target.value)}
                    className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 font-mono font-bold"
                    placeholder="e.g. Criminal_Records_2026.xlsx"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => excelInputRef.current?.click()}
                    className="px-3 py-2 rounded-xl bg-slate-200 text-slate-800 font-extrabold shrink-0"
                  >
                    Browse
                  </button>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                <span className="text-slate-700 font-extrabold block">Supported Excel Columns:</span>
                <p className="text-[11px] text-slate-500 font-medium">
                  Suspect Name, Alias, Case Reference, Incident Location, Vehicle Plate, Gang Affiliation.
                </p>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowUploadModal(false)}
                  className="px-4 py-2 rounded-full bg-slate-100 text-slate-700 font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isProcessing}
                  className="px-5 py-2 rounded-full bg-[#065F46] hover:bg-[#047857] text-white font-bold shadow-md flex items-center gap-1.5"
                >
                  {isProcessing ? 'Parsing Excel & Building Graph...' : 'Parse & Generate Graph'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default DatabaseManagement;
