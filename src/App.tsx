import React, { useState } from 'react';
import { Header } from './components/Header';
import { Sidebar, NavTab } from './components/Sidebar';
import { DashboardHome } from './components/DashboardHome';
import { FirUpload } from './components/FirUpload';
import { NetworkGraph } from './components/NetworkGraph';
import { SuspectAnalysis } from './components/SuspectAnalysis';
import { CaseTimeline } from './components/CaseTimeline';
import { GangDetection } from './components/GangDetection';
import { AiReportGenerator } from './components/AiReportGenerator';
import { DatabaseManagement } from './components/DatabaseManagement';
import { SettingsModule } from './components/SettingsModule';

export function App() {
  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [activeFirDocumentId, setActiveFirDocumentId] = useState<string | null>(null);
  const [activeFirDocumentName, setActiveFirDocumentName] = useState<string | null>(null);

  const handleNavigateToFirGraph = (documentId?: string, documentName?: string) => {
    if (documentId) {
      setActiveFirDocumentId(documentId);
      setActiveFirDocumentName(documentName || documentId);
    }
    setActiveTab('network-graph');
  };

  const handleClearFirDocument = () => {
    setActiveFirDocumentId(null);
    setActiveFirDocumentName(null);
  };

  const renderModule = () => {
    switch (activeTab) {
      case 'dashboard': return <DashboardHome onNavigate={setActiveTab} />;
      case 'fir-upload': return <FirUpload onNavigateToGraph={handleNavigateToFirGraph} />;
      case 'network-graph': return (
        <NetworkGraph
          activeFirDocumentId={activeFirDocumentId}
          activeFirDocumentName={activeFirDocumentName}
          onClearFirDocument={handleClearFirDocument}
        />
      );
      case 'suspect-analysis': return <SuspectAnalysis />;
      case 'case-timeline': return <CaseTimeline />;
      case 'gang-detection': return <GangDetection />;
      case 'ai-reports': return <AiReportGenerator />;
      case 'database': return (
        <DatabaseManagement
          onNavigateToGraph={() => {
            handleClearFirDocument();
            setActiveTab('network-graph');
          }}
        />
      );
      case 'settings': return <SettingsModule />;
      default: return <DashboardHome onNavigate={setActiveTab} />;
    }
  };


  return (
    <div className="h-screen bg-[#ECEFEF] text-slate-900 flex flex-col font-body overflow-hidden">
      <Header />
      <div className="flex flex-1 min-h-0 px-3 pb-3 gap-3">
        <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} />
        <main className="flex-1 bg-white/70 backdrop-blur-sm rounded-[20px] border border-slate-200/90 overflow-y-auto min-w-0 shadow-sm">
          {renderModule()}
        </main>
      </div>
    </div>
  );
}

export default App;
