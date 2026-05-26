import React from 'react';
import { BookOpen, FileUp, ArrowRight, Trash2 } from 'lucide-react';
import { registerModule, ModuleProps } from '../registry';

function TramesComponent({
  items,
  catalog,
  setCatalog,
  setActiveTab,
  fileInputRef,
  DEPARTMENTS,
  DEPT_COLORS,
  DEPT_ICONS
}: ModuleProps) {

  const removeFromCatalog = (id: string) => {
    if (confirm("Retirer ce produit de la trame ?")) {
      setCatalog(catalog.filter(c => c.id !== id));
    }
  };

  return (
    <div className="space-y-8 animate-in slide-in-from-right-10 duration-300">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black text-slate-900 flex items-center gap-3">
            <BookOpen className="text-indigo-600" /> Trames de Référence
          </h2>
          <p className="text-sm text-slate-500 font-medium mt-1">
            Configurez les listes types qui se chargent automatiquement lors de chaque nouvel inventaire.
          </p>
        </div>
        <div className="flex gap-2">
          <button 
            onClick={() => fileInputRef.current?.click()} 
            className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 text-slate-600 rounded-xl text-xs font-black shadow-sm hover:bg-slate-50 transition-colors"
          >
            <FileUp size={14} /> Importer en Trame
          </button>
          <button 
            onClick={() => setActiveTab('inventory')} 
            className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-xl text-xs font-black shadow-lg hover:bg-indigo-700 transition-colors"
          >
            Faire la saisie <ArrowRight size={14} />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {DEPARTMENTS.map(dept => {
          const deptItems = catalog.filter(c => c.department === dept);
          return (
            <div key={dept} className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden flex flex-col h-full">
              <div 
                className="p-5 border-b border-slate-100 flex items-center justify-between" 
                style={{ backgroundColor: `${DEPT_COLORS[dept]}08` }}
              >
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg text-white" style={{ backgroundColor: DEPT_COLORS[dept] }}>
                    {DEPT_ICONS[dept]}
                  </div>
                  <h3 className="font-black text-slate-900">{dept}</h3>
                </div>
                <span className="text-[10px] font-black px-2 py-1 bg-white rounded-lg text-slate-400 shadow-sm">
                  {deptItems.length} réf.
                </span>
              </div>
              
              <div className="flex-1 p-4 max-h-[400px] overflow-y-auto space-y-2 bg-slate-50/30">
                {deptItems.length === 0 ? (
                  <div className="py-10 text-center px-6">
                    <p className="text-xs font-medium text-slate-400 italic">Trame vide.</p>
                  </div>
                ) : (
                  deptItems.map(item => (
                    <div 
                      key={item.id} 
                      className="group flex items-center justify-between p-3 bg-white rounded-2xl hover:shadow-sm border border-slate-100 transition-all"
                    >
                      <div>
                        <p className="text-xs font-black text-slate-800">{item.name}</p>
                        <p className="text-[9px] font-bold text-slate-400 mt-0.5">
                          {item.unit} • {item.supplier} • {item.unitPrice.toFixed(2)}€
                        </p>
                      </div>
                      <button 
                        onClick={() => removeFromCatalog(item.id)} 
                        className="p-1 text-slate-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-all"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// Auto-register Trames module
registerModule({
  id: 'catalog',
  label: 'Trames',
  icon: <BookOpen size={14} />,
  Component: TramesComponent
});
