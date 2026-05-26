import React, { useState, useEffect, useRef, useMemo } from 'react';
import { ClipboardList, Bell, Wine, Utensils, Hotel, Coffee, FileUp, BookOpen, LayoutGrid, Beaker, AlertTriangle, CheckSquare, Sparkles } from 'lucide-react';
import { InventoryItem, CatalogItem, SavedInventory, Department } from './types';
import { getModules, ModuleProps } from './registry';
import { parseCSV, ParseIssue, ParseResult } from './utils/csvParser';

// Load modules so they self-register
import './modules/Saisie';
import './modules/Trames';
import './modules/Archives';

const DEPARTMENTS: Department[] = ['Réception', 'Bar', 'Cuisine', 'Étage', 'Petit Déjeuner'];

const DEPT_COLORS: Record<Department, string> = {
  'Réception': '#6366f1',
  'Bar': '#f59e0b',
  'Cuisine': '#ef4444',
  'Étage': '#10b981',
  'Petit Déjeuner': '#ec4899'
};

const DEPT_ICONS: Record<Department, React.ReactNode> = {
  'Réception': <Bell size={16} />,
  'Bar': <Wine size={16} />,
  'Cuisine': <Utensils size={16} />,
  'Étage': <Hotel size={16} />,
  'Petit Déjeuner': <Coffee size={16} />
};

export default function App() {
  const [activeTab, setActiveTab] = useState<string>('inventory');

  // Shared States and Local Storage Persistence
  const [items, setItems] = useState<InventoryItem[]>(() => {
    const saved = localStorage.getItem('active_inventory');
    return saved ? JSON.parse(saved) : [];
  });
  
  const [catalog, setCatalog] = useState<CatalogItem[]>(() => {
    const saved = localStorage.getItem('inventory_catalog');
    return saved ? JSON.parse(saved) : [];
  });

  const [history, setHistory] = useState<SavedInventory[]>(() => {
    const saved = localStorage.getItem('inventory_history');
    return saved ? JSON.parse(saved) : [];
  });

  // Import & Diagnostic States
  const [pendingImportData, setPendingImportData] = useState<string | null>(null);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [diagnosticResult, setDiagnosticResult] = useState<ParseResult | null>(null);
  const [selectedImportDept, setSelectedImportDept] = useState<Department>('Cuisine');
  const [selectedImportTarget, setSelectedImportTarget] = useState<'inventory' | 'catalog'>('inventory');

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Sync to local storage
  useEffect(() => { localStorage.setItem('active_inventory', JSON.stringify(items)); }, [items]);
  useEffect(() => { localStorage.setItem('inventory_history', JSON.stringify(history)); }, [history]);
  useEffect(() => { localStorage.setItem('inventory_catalog', JSON.stringify(catalog)); }, [catalog]);

  const onFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const result = event.target?.result;
      if (typeof result === 'string') {
        setPendingImportData(result);
        setIsImportModalOpen(true);
      }
    };
    reader.readAsText(file);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const liveDiagnostic = useMemo(() => {
    if (!pendingImportData) return null;
    return parseCSV(pendingImportData, selectedImportDept, selectedImportTarget);
  }, [pendingImportData, selectedImportDept, selectedImportTarget]);

  const applyImport = () => {
    if (!liveDiagnostic || !liveDiagnostic.success) return;

    if (selectedImportTarget === 'inventory') {
      setItems(prev => [...prev, ...(liveDiagnostic.items as InventoryItem[])]);
      setActiveTab('inventory');
    } else {
      const merged = [...catalog];
      (liveDiagnostic.items as CatalogItem[]).forEach(newItem => {
        const idx = merged.findIndex(m => m.name === newItem.name && m.department === newItem.department);
        if (idx > -1) merged[idx] = newItem;
        else merged.push(newItem);
      });
      setCatalog(merged);
      setActiveTab('catalog');
    }

    setPendingImportData(null);
    setIsImportModalOpen(false);
  };

  // Find active module config
  const modules = getModules();
  const activeModule = modules.find(m => m.id === activeTab) || modules[0];

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col pb-20 md:pb-0 font-sans">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 py-4 flex flex-col md:flex-row justify-between items-center gap-4">
          <div className="flex items-center gap-3">
            <div className="bg-indigo-600 p-2 rounded-xl text-white shadow-lg shadow-indigo-100">
              <ClipboardList size={24} />
            </div>
            <div>
              <h1 className="text-xl font-black text-slate-900 tracking-tight">Inventaire Pro</h1>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em]">Hôtellerie-Restauration</p>
            </div>
          </div>
          
          <div className="flex items-center gap-3">
            <nav className="flex bg-slate-100 p-1 rounded-2xl">
              {modules.map(mod => (
                <button 
                  id={`nav-tab-${mod.id}`}
                  key={mod.id} 
                  onClick={() => setActiveTab(mod.id)} 
                  className={`flex items-center gap-2 px-6 py-2 rounded-xl text-xs font-black transition-all ${
                    activeTab === mod.id ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'
                  }`}
                >
                  {mod.icon} {mod.label}
                </button>
              ))}
            </nav>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 max-w-7xl mx-auto w-full px-4 py-6">
        {activeModule && (
          <activeModule.Component
            items={items}
            setItems={setItems}
            catalog={catalog}
            setCatalog={setCatalog}
            history={history}
            setHistory={setHistory}
            activeTab={activeTab}
            setActiveTab={setActiveTab}
            fileInputRef={fileInputRef}
            pendingImportData={pendingImportData}
            setPendingImportData={setPendingImportData}
            isImportModalOpen={isImportModalOpen}
            setIsImportModalOpen={setIsImportModalOpen}
            DEPARTMENTS={DEPARTMENTS}
            DEPT_COLORS={DEPT_COLORS}
            DEPT_ICONS={DEPT_ICONS}
          />
        )}
      </main>

      {/* Invisible CSV File Input */}
      <input 
        type="file" 
        ref={fileInputRef} 
        className="hidden" 
        accept=".csv" 
        onChange={onFileChange} 
      />

      {/* General Import Choice & Testing Sandbox Modal */}
      {isImportModalOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/80 backdrop-blur-md p-4 overflow-y-auto animate-in fade-in">
          <div className="bg-white rounded-[2.5rem] w-full max-w-2xl p-8 space-y-6 shadow-2xl relative my-8 animate-in zoom-in-95">
            
            <div className="flex justify-between items-start">
              <div>
                <h3 className="text-2xl font-black text-slate-900 flex items-center gap-2">
                  <Sparkles size={24} className="text-indigo-600" /> Diagnostic & Importation de Fichier
                </h3>
                <p className="text-sm text-slate-500 mt-1 font-medium font-sans">Vérification de la structure et configuration de la destination de votre fichier.</p>
              </div>
              <button 
                onClick={() => {
                  setPendingImportData(null);
                  setIsImportModalOpen(false);
                }} 
                className="p-1 text-slate-400 hover:text-slate-600 font-bold font-sans"
              >
                ✕
              </button>
            </div>

            {/* Configuration of targets */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">1. Choisir le Pôle de destination :</label>
                <select 
                  className="w-full px-3 py-3 bg-slate-50 border border-slate-200 rounded-xl font-bold text-xs outline-none focus:ring-2 focus:ring-indigo-600 transition-all"
                  value={selectedImportDept}
                  onChange={e => setSelectedImportDept(e.target.value as Department)}
                >
                  {DEPARTMENTS.map(d => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">2. Type de chargement :</label>
                <div className="flex bg-slate-100 p-1 rounded-xl">
                  <button 
                    onClick={() => setSelectedImportTarget('inventory')}
                    className={`flex-1 py-2 rounded-lg text-xs font-black transition-all ${selectedImportTarget === 'inventory' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                  >
                    Saisie Active
                  </button>
                  <button 
                    onClick={() => setSelectedImportTarget('catalog')}
                    className={`flex-1 py-2 rounded-lg text-xs font-black transition-all ${selectedImportTarget === 'catalog' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                  >
                    Trame de Réf.
                  </button>
                </div>
              </div>
            </div>

            {/* Diagnostic Result */}
            {liveDiagnostic && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">3. Diagnostic de structure (Dépistage)</span>
                  <div className="flex gap-2">
                    <span className="text-[10px] bg-indigo-50 text-indigo-700 font-bold px-2 py-1 rounded-lg">
                      {liveDiagnostic.stats.parsedCount} Produits valides
                    </span>
                    {liveDiagnostic.stats.warningCount > 0 && (
                      <span className="text-[10px] bg-amber-50 text-amber-700 font-bold px-2 py-1 rounded-lg">
                        {liveDiagnostic.stats.warningCount} Index suspect(s)
                      </span>
                    )}
                    {liveDiagnostic.stats.errorCount > 0 && (
                      <span className="text-[10px] bg-red-50 text-red-700 font-bold px-2 py-1 rounded-lg">
                        {liveDiagnostic.stats.errorCount} Erreurs critiques
                      </span>
                    )}
                  </div>
                </div>

                <div className="max-h-[160px] overflow-y-auto border border-slate-200 rounded-2xl bg-slate-50/50 p-4 space-y-2 text-xs">
                  {liveDiagnostic.issues.length === 0 ? (
                    <p className="text-emerald-600 font-black flex items-center gap-2">
                      ✓ Aucun avertissement. Structure parfaite. Ready !
                    </p>
                  ) : (
                    liveDiagnostic.issues.map((issue, idx) => (
                      <div key={idx} className={`p-2.5 rounded-xl border flex items-start gap-2.5 ${
                        issue.type === 'error' ? 'bg-red-50 border-red-100 text-red-800' :
                        issue.type === 'warning' ? 'bg-amber-50 border-amber-100 text-amber-800' :
                        'bg-indigo-50 border-indigo-100 text-indigo-900'
                      }`}>
                        <div className="mt-0.5">
                          {issue.type === 'error' ? <AlertTriangle size={14} className="text-red-600" /> :
                           issue.type === 'warning' ? <AlertTriangle size={14} className="text-amber-500" /> :
                           <Beaker size={14} className="text-indigo-500" />}
                        </div>
                        <div>
                          <p className="font-bold">Ligne {issue.line} : {issue.text}</p>
                          {issue.rowText && (
                            <code className="text-[10px] opacity-70 bg-black/5 px-1 py-0.5 rounded font-mono block mt-1">
                              Brut: {issue.rowText}
                            </code>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {/* Validation */}
            <div className="flex gap-3 pt-2">
              <button 
                onClick={() => {
                  setPendingImportData(null);
                  setIsImportModalOpen(false);
                }} 
                className="flex-1 py-3.5 bg-slate-100 text-slate-600 rounded-xl font-black uppercase text-[10px] tracking-widest hover:bg-slate-200 transition-colors"
              >
                Tout Annuler
              </button>
              <button 
                onClick={applyImport}
                disabled={!liveDiagnostic || liveDiagnostic.items.length === 0}
                className={`flex-1 py-3.5 text-white rounded-xl font-black uppercase text-[10px] tracking-widest shadow-lg transition-all ${
                  liveDiagnostic && liveDiagnostic.items.length > 0
                    ? 'bg-indigo-600 hover:bg-indigo-700 hover:shadow-indigo-100'
                    : 'bg-slate-200 text-slate-400 cursor-not-allowed shadow-none'
                }`}
              >
                Confirmer l'import ({liveDiagnostic?.items.length || 0} Produits)
              </button>
            </div>

          </div>
        </div>
      )}
    </div>
  );
}
