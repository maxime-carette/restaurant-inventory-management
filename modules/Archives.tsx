import React from 'react';
import { History, Trash2 } from 'lucide-react';
import { registerModule, ModuleProps } from '../registry';

function ArchivesComponent({
  setItems,
  history,
  setHistory,
  setActiveTab
}: ModuleProps) {

  const handleRecharge = (entry: any) => {
    if (confirm("Écraser l'inventaire actuel avec cette archive ?")) {
      setItems(entry.items);
      setActiveTab('inventory');
    }
  };

  const handleDeleteArchive = (id: string) => {
    if (confirm("Supprimer cette archive ?")) {
      setHistory(history.filter(h => h.id !== id));
    }
  };

  return (
    <div className="max-w-3xl mx-auto w-full space-y-8 animate-in fade-in duration-300">
      <div className="flex items-center gap-3">
        <div className="p-3 bg-indigo-100 text-indigo-600 rounded-2xl">
          <History size={24} />
        </div>
        <div>
          <h2 className="text-2xl font-black text-slate-900">Archives</h2>
          <p className="text-sm text-slate-500 font-medium">Consultez l'historique de vos inventaires clôturés.</p>
        </div>
      </div>

      <div className="space-y-4">
        {history.length === 0 ? (
          <div className="py-20 text-center">
            <p className="text-slate-400 font-bold">Aucun inventaire archivé.</p>
          </div>
        ) : (
          history.map(entry => (
            <div 
              key={entry.id} 
              className="bg-white p-6 rounded-3xl border border-slate-200 flex justify-between items-center group hover:border-indigo-600 transition-colors shadow-sm"
            >
              <div>
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">
                  {new Date(entry.date).toLocaleDateString()}
                </p>
                <h3 className="text-lg font-black text-slate-900">{entry.name}</h3>
                <p className="text-xs font-bold text-slate-500 mt-1">
                  {entry.itemCount} produits • {entry.totalValue.toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' })}
                </p>
              </div>
              <div className="flex gap-2">
                <button 
                  onClick={() => handleRecharge(entry)} 
                  className="px-4 py-2 bg-indigo-50 text-indigo-600 rounded-xl text-xs font-black hover:bg-indigo-600 hover:text-white transition-all"
                >
                  Recharger
                </button>
                <button 
                  onClick={() => handleDeleteArchive(entry.id)} 
                  className="p-2 text-slate-300 hover:text-red-500 transition-all"
                >
                  <Trash2 size={18} />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

// Auto-register Archives module
registerModule({
  id: 'history',
  label: 'Archives',
  icon: <History size={14} />,
  Component: ArchivesComponent
});
