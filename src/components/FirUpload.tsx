import React, { useState, useRef } from 'react';
import { 
  FileUp, 
  CheckCircle2, 
  Loader2, 
  FileText, 
  Database,
  Share2,
  Check,
  Plus,
  Sparkles,
  ArrowRight,
  Upload,
  FileSpreadsheet,
  AlertTriangle,
  Quote
} from 'lucide-react';
import { uploadFirFile, FirUploadApiResponse } from '../api/fir';
import { injectDynamicFirGraph, injectExcelGraphData } from '../services/graphService';

interface FirUploadProps {
  onNavigateToGraph: (documentId?: string, documentName?: string) => void;
}


const SAMPLE_FIR_TEXT = `FIRST INFORMATION REPORT (Under Section 154 Cr.P.C.)
PS: Special Cell, Lodhi Colony, New Delhi
FIR No: 104/2026, Dated: 12-05-2026
Under Section: 302, 120B IPC and Sec 25 Arms Act

Brief Statement of Facts:
On reliable secret intelligence, suspect Vikram "Viper" Singh contacted Rajesh Malhotra on mobile number 9811223344.
Vikram Singh instructed Rajesh Malhotra to receive an illicit arms consignment from arms dealer Deepak Sharma at Burari Safehouse in Delhi.
During telephonic surveillance, Rajesh Malhotra transferred money to Anand Roy through hawala counter in Mumbai.
Subject Deepak Sharma supplied weapon country-made pistol to accused shooter Karan Sharma for contract killing.
Accused Karan Sharma fled in vehicle DL-01-AB-4921 registered in the name of Pooja Deshmukh.
All suspects are active operatives of the D-Company Syndicate network.`;

export const FirUpload: React.FC<FirUploadProps> = ({ onNavigateToGraph }) => {
  const [isDragging, setIsDragging] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const [completed, setCompleted] = useState(false);
  const [selectedFileName, setSelectedFileName] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [extractedData, setExtractedData] = useState<FirUploadApiResponse | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Custom FIR Form State
  const [showCustomModal, setShowCustomModal] = useState(false);
  const [customTitle, setCustomTitle] = useState('Inter-state Arms Supply & Money Laundering');
  const [customText, setCustomText] = useState(SAMPLE_FIR_TEXT);

  const steps = [
    { step: 1, title: 'Document Upload', desc: 'PDF / TXT parsed by PyMuPDF' },
    { step: 2, title: 'NLP Extraction', desc: 'spaCy NER & regex patterns' },
    { step: 3, title: 'Relation Mapping', desc: 'Contextual evidence extraction' },
    { step: 4, title: 'NetworkX Graph', desc: 'Graph centralities & communities' },
    { step: 5, title: 'ML & TreeSHAP', desc: 'XGBoost risk & feature attribution' }
  ];

  const handleProcessDocument = async (file?: File, rawText?: string, title?: string) => {
    const name = file ? file.name : (title || 'FIR_Document.txt');
    setSelectedFileName(name);
    setIsProcessing(true);
    setCurrentStep(1);
    setCompleted(false);
    setErrorMessage(null);

    // Step progression animation while awaiting server
    const interval = setInterval(() => {
      setCurrentStep((prev) => (prev < 4 ? prev + 1 : prev));
    }, 450);

    try {
      if (file && (file.name.endsWith('.xlsx') || file.name.endsWith('.xls') || file.name.endsWith('.csv'))) {
        // Excel handler
        clearInterval(interval);
        setCurrentStep(5);
        const stats = injectExcelGraphData(file.name);
        setIsProcessing(false);
        setCompleted(true);
        return;
      }

      // Real PDF / Text FastAPI endpoint
      const response = await uploadFirFile(file, rawText, title);
      clearInterval(interval);
      setCurrentStep(5);
      setIsProcessing(false);

      if (response.status === 'scanned_ocr_required') {
        setErrorMessage(response.message || 'Scanned or image-only PDF detected. Text extraction requires Optical Character Recognition (OCR).');
        return;
      }

      setExtractedData(response);
      setCompleted(true);

      // Inject dynamically into Cytoscape Graph State
      if (response.graph) {
        injectDynamicFirGraph(response.graph);
      }
    } catch (err: any) {
      clearInterval(interval);
      setIsProcessing(false);
      const detail = err.response?.data?.detail || err.message || 'Failed to process FIR document with FastAPI backend.';
      setErrorMessage(detail);
    }
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      handleProcessDocument(file);
    }
  };

  const triggerFileBrowser = (e: React.MouseEvent) => {
    e.stopPropagation();
    fileInputRef.current?.click();
  };

  const handleCustomSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setShowCustomModal(false);
    handleProcessDocument(undefined, customText, customTitle);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files?.[0]) {
      handleProcessDocument(e.dataTransfer.files[0]);
    }
  };

  return (
    <div className="p-4 sm:p-5 space-y-4 max-w-5xl mx-auto">
      {/* Hidden File Input */}
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileInputChange}
        accept=".pdf,.xlsx,.xls,.csv,.txt"
        className="hidden"
      />

      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight font-display">FIR Document Intake & Graph Pipeline</h1>
          <p className="text-xs text-slate-500 font-semibold mt-0.5">
            Upload PDF FIRs to automatically extract entities, contextual relationships with source evidence, and compute XGBoost/TreeSHAP analytical risk.
          </p>
        </div>

        <button
          onClick={() => setShowCustomModal(true)}
          className="px-3.5 py-2 rounded-full bg-slate-900 hover:bg-slate-800 text-white text-xs font-extrabold shadow-xs flex items-center gap-1.5 transition-all self-start sm:self-auto"
        >
          <Plus className="w-4 h-4 text-rose-500" />
          <span>Custom FIR Text Entry</span>
        </button>
      </div>

      {/* Upload Zone */}
      <div
        onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        onClick={triggerFileBrowser}
        className={`donezo-card p-8 flex flex-col items-center justify-center text-center cursor-pointer transition-all ${
          isDragging ? 'border-[#E63946] bg-rose-50/50' : 'hover:border-[#E63946]/60 hover:bg-slate-50/50'
        }`}
      >
        <div className="w-12 h-12 rounded-2xl bg-rose-50 border border-rose-200 text-[#E63946] flex items-center justify-center mb-3 shadow-xs">
          <FileUp className="w-6 h-6" />
        </div>
        <h3 className="text-base font-extrabold text-slate-900 font-display">
          {selectedFileName ? `Selected File: ${selectedFileName}` : 'Click to Browse File or Drag & Drop PDF FIR'}
        </h3>
        <p className="text-xs text-slate-500 font-semibold mt-1 max-w-sm">
          Accepts police FIR PDFs, text affidavits, and criminal intelligence case sheets.
        </p>

        <div className="flex flex-wrap items-center gap-2 mt-4">
          <button
            onClick={triggerFileBrowser}
            className="px-4 py-2 rounded-full bg-[#E63946] text-white text-xs font-extrabold shadow-xs hover:bg-[#C1121F] transition-all flex items-center gap-1.5"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Select PDF File</span>
          </button>

          <button
            onClick={(e) => {
              e.stopPropagation();
              handleProcessDocument(undefined, SAMPLE_FIR_TEXT, 'FIR_104_2026_Special_Cell_Arms.txt');
            }}
            className="px-3.5 py-2 rounded-full bg-slate-100 text-slate-700 hover:bg-slate-200 text-xs font-extrabold transition-all"
          >
            Load Sample FIR (Arms & Hawala)
          </button>
        </div>
      </div>

      {/* Error / Scanned PDF Alert */}
      {errorMessage && (
        <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <h4 className="text-xs font-extrabold uppercase tracking-wide text-amber-800">Processing Alert</h4>
            <p className="text-xs font-semibold">{errorMessage}</p>
          </div>
        </div>
      )}

      {/* Processing Pipeline Bar */}
      {(isProcessing || completed) && (
        <div className="donezo-card p-4 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2">
            <h3 className="text-sm font-extrabold text-slate-900 font-display">AI Ingestion & Analysis Pipeline</h3>
            {completed && (
              <span className="px-3 py-1 bg-emerald-100 text-emerald-800 text-xs font-black rounded-full flex items-center gap-1">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Graph & TreeSHAP Ready!
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-5 gap-2.5">
            {steps.map((s) => {
              const isDone = currentStep > s.step || completed;
              const isCurrent = currentStep === s.step && isProcessing;

              return (
                <div
                  key={s.step}
                  className={`p-3 rounded-xl border transition-all ${
                    isDone 
                      ? 'bg-rose-50/80 border-rose-200 text-slate-800' 
                      : isCurrent 
                      ? 'bg-white border-[#E63946] text-rose-900 shadow-xs' 
                      : 'bg-slate-50 border-slate-200 text-slate-400'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-[9px] font-mono font-bold px-1.5 py-0.2 rounded bg-slate-200 text-slate-700">
                      STEP 0{s.step}
                    </span>
                    {isDone ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#E63946]" />
                    ) : isCurrent ? (
                      <Loader2 className="w-3.5 h-3.5 text-rose-600 animate-spin" />
                    ) : null}
                  </div>
                  <h4 className="text-xs font-extrabold text-slate-800 font-display">{s.title}</h4>
                  <p className="text-[10px] text-slate-500 font-semibold mt-0.5">{s.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Callout Banner: Graph Ready & Navigation Button */}
      {completed && extractedData && (
        <div className="p-4 rounded-2xl bg-gradient-to-r from-rose-900 via-slate-900 to-slate-900 text-white flex flex-col sm:flex-row items-center justify-between gap-3 shadow-md">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-rose-600 flex items-center justify-center shrink-0">
              <Sparkles className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h4 className="text-sm font-extrabold font-display">
                  {extractedData.document_name}
                </h4>
                <span className="px-2 py-0.5 rounded bg-rose-800/80 border border-rose-600/50 text-rose-200 font-mono text-[10px] font-bold">
                  {extractedData.document_id}
                </span>
                <span className="px-2 py-0.5 rounded bg-emerald-800/80 border border-emerald-600/50 text-emerald-200 font-mono text-[10px] font-bold uppercase">
                  Extraction: {extractedData.status}
                </span>
              </div>
              <p className="text-xs text-rose-200 font-semibold mt-0.5">
                {extractedData.entities_count} Entities • {extractedData.relationships_count} Contextual Relationships • NetworkX Graph & TreeSHAP Ready
              </p>
            </div>
          </div>

          <button
            onClick={() => onNavigateToGraph(extractedData.document_id, extractedData.document_name)}
            className="px-5 py-2.5 rounded-full bg-white text-slate-900 hover:bg-rose-50 text-xs font-black shadow-md flex items-center gap-2 transition-all shrink-0 cursor-pointer"
          >
            <span>View FIR Network</span>
            <ArrowRight className="w-4 h-4 text-rose-600" />
          </button>
        </div>
      )}


      {/* Extracted Relationships with Evidence Quotes Table */}
      {completed && extractedData && extractedData.graph?.edges?.length > 0 && (
        <div className="donezo-card p-4 space-y-3">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2">
            <div>
              <h3 className="text-sm font-extrabold text-slate-900 font-display">Extracted Relationships with Sentence-Level Evidence</h3>
              <p className="text-xs text-slate-500 font-semibold">Every relationship is strictly backed by verbatim FIR text evidence.</p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left font-sans text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-[10px] font-extrabold text-slate-400 uppercase font-mono">
                  <th className="py-2.5 px-3">Source Entity</th>
                  <th className="py-2.5 px-3">Relationship Type</th>
                  <th className="py-2.5 px-3">Target Entity</th>
                  <th className="py-2.5 px-3">Confidence</th>
                  <th className="py-2.5 px-3">Supporting FIR Evidence</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {extractedData.graph.edges.map((edge: any, idx: number) => {
                  const srcNode = extractedData.graph.nodes.find(n => n.id === edge.source);
                  const tgtNode = extractedData.graph.nodes.find(n => n.id === edge.target);
                  return (
                    <tr key={edge.id || idx} className="hover:bg-slate-50 transition-colors">
                      <td className="py-2.5 px-3 font-extrabold text-slate-900 font-display">
                        {srcNode?.label || edge.source}
                      </td>
                      <td className="py-2.5 px-3">
                        <span className="px-2.5 py-0.5 text-[9px] font-mono font-black uppercase rounded-full bg-rose-100 text-rose-800">
                          {edge.type || edge.relationship_type}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 font-extrabold text-slate-900 font-display">
                        {tgtNode?.label || edge.target}
                      </td>
                      <td className="py-2.5 px-3 font-mono font-bold text-slate-700">
                        {Math.round((edge.confidence || 0.85) * 100)}%
                      </td>
                      <td className="py-2.5 px-3 text-slate-600 font-semibold italic flex items-start gap-1">
                        <Quote className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                        <span>"{edge.evidence}"</span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Extracted Entities Table */}
      {completed && extractedData && extractedData.graph?.nodes?.length > 0 && (
        <div className="donezo-card p-4 space-y-3">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2">
            <div>
              <h3 className="text-sm font-extrabold text-slate-900 font-display">Extracted Intelligence Entities & Centralities</h3>
              <p className="text-xs text-slate-500 font-semibold">{extractedData.document_name} • Topological metrics computed by NetworkX</p>
            </div>
            <button
              onClick={() => onNavigateToGraph(extractedData.document_id, extractedData.document_name)}
              className="px-4 py-2 rounded-full bg-[#E63946] text-white text-xs font-extrabold shadow-xs hover:bg-[#C1121F] transition-all flex items-center gap-1.5 cursor-pointer"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>Open in Network Graph</span>
            </button>

          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left font-sans text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-[10px] font-extrabold text-slate-400 uppercase font-mono">
                  <th className="py-2.5 px-3">Entity Name</th>
                  <th className="py-2.5 px-3">Type</th>
                  <th className="py-2.5 px-3">Degree</th>
                  <th className="py-2.5 px-3">Betweenness</th>
                  <th className="py-2.5 px-3">PageRank</th>
                  <th className="py-2.5 px-3">Model Risk Estimate</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {extractedData.graph.nodes.map((node: any) => (
                  <tr key={node.id} className="hover:bg-slate-50 transition-colors">
                    <td className="py-2.5 px-3 font-extrabold text-slate-900 font-display">
                      {node.label}
                      {node.aliases?.length > 0 && (
                        <span className="text-slate-400 text-[10px] block font-normal">Alias: "{node.aliases.join(', ')}"</span>
                      )}
                    </td>
                    <td className="py-2.5 px-3">
                      <span className={`px-2.5 py-0.5 text-[9px] font-extrabold rounded-full uppercase ${
                        node.type === 'person' ? 'bg-rose-100 text-rose-800' :
                        node.type === 'location' ? 'bg-emerald-100 text-emerald-800' :
                        node.type === 'vehicle' ? 'bg-amber-100 text-amber-800' :
                        node.type === 'gang' ? 'bg-purple-100 text-purple-800' :
                        node.type === 'case' ? 'bg-sky-100 text-sky-800' :
                        'bg-slate-100 text-slate-700'
                      }`}>
                        {node.type}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 font-mono font-bold text-slate-800">{node.degree || 1}</td>
                    <td className="py-2.5 px-3 font-mono font-bold text-slate-800">{node.betweenness || 0}</td>
                    <td className="py-2.5 px-3 font-mono font-bold text-slate-800">{node.pagerank || 0}</td>
                    <td className="py-2.5 px-3 font-mono font-extrabold">
                      {node.type === 'person' ? (
                        <span className={`px-2 py-0.5 rounded text-[10px] ${
                          (node.risk_score || 50) >= 75 ? 'bg-rose-100 text-rose-800' :
                          (node.risk_score || 50) >= 55 ? 'bg-amber-100 text-amber-800' :
                          'bg-slate-100 text-slate-700'
                        }`}>
                          {node.risk_score || 50} / 100 ({node.risk_tier || 'LOW'})
                        </span>
                      ) : (
                        <span className="text-slate-400 font-normal italic">N/A (Non-Person)</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal for Custom FIR Entry */}
      {showCustomModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-5 max-w-lg w-full space-y-4 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <h3 className="text-base font-extrabold text-slate-900 font-display">Custom FIR Text Ingestion</h3>
              <button onClick={() => setShowCustomModal(false)} className="text-slate-400 hover:text-slate-700 font-bold">✕</button>
            </div>

            <form onSubmit={handleCustomSubmit} className="space-y-3 text-xs font-bold">
              <div>
                <label className="text-slate-500 block mb-1">Document Title / FIR ID</label>
                <input
                  type="text"
                  value={customTitle}
                  onChange={(e) => setCustomTitle(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 font-bold"
                  required
                />
              </div>

              <div>
                <label className="text-slate-500 block mb-1">FIR Narrative & Facts of Case</label>
                <textarea
                  value={customText}
                  onChange={(e) => setCustomText(e.target.value)}
                  rows={8}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-slate-900 font-sans font-normal leading-relaxed resize-none"
                  required
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCustomModal(false)}
                  className="px-4 py-2 rounded-full bg-slate-100 text-slate-700 font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-full bg-[#E63946] text-white font-bold shadow-xs hover:bg-[#C1121F]"
                >
                  Run Extraction Pipeline
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default FirUpload;
