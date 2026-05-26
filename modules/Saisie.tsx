import React, { useState, useMemo } from 'react';
import { 
  Plus, 
  Download, 
  Upload, 
  Search, 
  Trash2, 
  Edit3, 
  Filter, 
  ClipboardList, 
  Beaker, 
  Save as SaveIcon, 
  RotateCcw, 
  LayoutGrid, 
  CheckSquare, 
  Square, 
  XCircle, 
  FileDown, 
  CheckCircle2, 
  AlertTriangle 
} from 'lucide-react';
import { PieChart, Pie, Cell, ResponsiveContainer } from 'recharts';
import { registerModule, ModuleProps } from '../registry';
import { InventoryItem, CatalogItem, Department, SavedInventory, SortField, SortOrder } from '../types';

function SaisieComponent({
  items,
  setItems,
  catalog,
  setCatalog,
  history,
  setHistory,
  setActiveTab,
  fileInputRef,
  setPendingImportData,
  setIsImportModalOpen,
  DEPARTMENTS,
  DEPT_COLORS,
  DEPT_ICONS
}: ModuleProps) {
  // Local UI States
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedDepts, setSelectedDepts] = useState<Set<Department>>(new Set());
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSaveModalOpen, setIsSaveModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<InventoryItem | null>(null);
  const [sortField, setSortField] = useState<SortField>('name');
  const [sortOrder, setSortOrder] = useState<SortOrder>('asc');
  const [saveForm, setSaveForm] = useState({ name: '', date: new Date().toISOString().split('T')[0] });
  
  // Custom Confirmation Modal State
  const [confirmConfig, setConfirmConfig] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    onConfirm: () => void;
  }>({
    isOpen: false,
    title: '',
    message: '',
    onConfirm: () => {}
  });

  const [formData, setFormData] = useState<Omit<InventoryItem, 'id' | 'stockValue'>>({
    name: '', category: '', unit: '', supplier: '', stockLastMonth: 0, stockCurrent: 0, unitPrice: 0, department: 'Cuisine'
  });

  // --- Selection & Deletion Logic ---
  const toggleSelection = (id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    const newSelection = new Set(selectedIds);
    if (newSelection.has(id)) newSelection.delete(id);
    else newSelection.add(id);
    setSelectedIds(newSelection);
  };

  const toggleSelectAll = () => {
    if (selectedIds.size === filteredItems.length && filteredItems.length > 0) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filteredItems.map(i => i.id)));
    }
  };

  const handleDeleteItem = (id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setConfirmConfig({
      isOpen: true,
      title: 'Confirmer la suppression',
      message: 'Voulez-vous vraiment supprimer cet article de votre inventaire ?',
      onConfirm: () => {
        setItems(prev => prev.filter(i => i.id !== id));
        setSelectedIds(prev => {
          const next = new Set(prev);
          next.delete(id);
          return next;
        });
        if (isModalOpen) setIsModalOpen(false);
        setConfirmConfig(prev => ({ ...prev, isOpen: false }));
      }
    });
  };

  const handleBulkDelete = () => {
    if (selectedIds.size === 0) return;
    setConfirmConfig({
      isOpen: true,
      title: 'Confirmer la suppression groupée',
      message: `Voulez-vous vraiment supprimer les ${selectedIds.size} articles sélectionnés ?`,
      onConfirm: () => {
        setItems(prev => prev.filter(i => !selectedIds.has(i.id)));
        setSelectedIds(new Set());
        setConfirmConfig(prev => ({ ...prev, isOpen: false }));
      }
    });
  };

  // --- Export and Demo Logic ---
  const handleExportCSV = () => {
    const headers = ["Pole", "Produit", "Categorie", "Unite", "Fournisseur", "Stock_M-1", "Stock_M", "Prix_Unitaire", "Valeur"];
    const rows = items.map(i => [
      i.department, 
      i.name, 
      i.category, 
      i.unit, 
      i.supplier, 
      i.stockLastMonth, 
      i.stockCurrent, 
      i.unitPrice.toString().replace('.', ','), 
      i.stockValue.toString().replace('.', ',')
    ]);
    const csvContent = [headers, ...rows].map(e => e.join(";")).join("\n");
    const blob = new Blob(["\ufeff" + csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `inventaire_${new Date().toISOString().slice(0,10)}.csv`);
    link.click();
  };

  const handleDownloadTemplate = () => {
    const headers = ["Produit", "Categorie", "Unite", "Fournisseur", "Stock_M-1", "Stock_M", "Prix_Unitaire"];
    const examples = [
      ["Filet de Bœuf", "Viande", "kg", "Boucherie Centrale", "12", "10,5", "28,90"],
      ["Vin Rouge Bordeaux", "Cave", "btl", "Vignobles & Co", "24", "18", "12,50"],
      ["Champoing Accueil", "Hygiène", "carton", "Savoir & Bien-être", "5", "3", "42,00"],
      ["Croissants Surgelés", "Boulangerie", "sac 50u", "Délifrance", "4", "6", "18,20"],
      ["Café Grains 1kg", "Bar", "kg", "Torréfaction Pro", "10", "7,5", "14,90"]
    ];
    const csvContent = [headers, ...examples].map(e => e.join(";")).join("\n");
    const blob = new Blob(["\ufeff" + csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `trame_import_resto_complet.csv`);
    link.click();
  };

  const handleLoadDemo = () => {
    const demoItems: InventoryItem[] = [
      { id: 'd1', name: 'Filet de Bœuf', category: 'Viande', unit: 'kg', supplier: 'Boucherie Centrale', stockLastMonth: 12, stockCurrent: 10.5, unitPrice: 28.90, stockValue: 10.5 * 28.90, department: 'Cuisine' },
      { id: 'd2', name: 'Vin Rouge Bordeaux', category: 'Cave', unit: 'btl', supplier: 'Vignobles & Co', stockLastMonth: 24, stockCurrent: 18, unitPrice: 12.50, stockValue: 18 * 12.50, department: 'Bar' },
      { id: 'd3', name: 'Champoing Accueil', category: 'Hygiène', unit: 'carton', supplier: 'Savoir & Bien-être', stockLastMonth: 5, stockCurrent: 3, unitPrice: 42.00, stockValue: 3 * 42.00, department: 'Étage' },
      { id: 'd4', name: 'Croissants Surgelés', category: 'Boulangerie', unit: 'sac 50u', supplier: 'Délifrance', stockLastMonth: 4, stockCurrent: 6, unitPrice: 18.20, stockValue: 6 * 18.20, department: 'Petit Déjeuner' },
      { id: 'd5', name: 'Café Grains 1kg', category: 'Bar', unit: 'kg', supplier: 'Torréfaction Pro', stockLastMonth: 10, stockCurrent: 7.5, unitPrice: 14.90, stockValue: 7.5 * 14.90, department: 'Bar' },
      { id: 'd6', name: 'Cartes Clés RFID', category: 'Consommables', unit: 'boite 100', supplier: 'SecurityPlus', stockLastMonth: 2, stockCurrent: 1.5, unitPrice: 85.00, stockValue: 1.5 * 85.00, department: 'Réception' }
    ];
    setItems(demoItems);
    alert("Données de démonstration chargées !");
  };

  const saveCurrentAsTemplate = () => {
    if (items.length === 0) return alert("L'inventaire est vide.");
    if (confirm("Enregistrer ces produits comme trame de référence ?")) {
      const newCatalogItems: CatalogItem[] = items.map(item => ({
        id: `cat-${Date.now()}-${Math.random()}`,
        name: item.name,
        category: item.category,
        unit: item.unit,
        supplier: item.supplier,
        unitPrice: item.unitPrice,
        department: item.department
      }));
      
      const merged = [...catalog];
      newCatalogItems.forEach(newItem => {
        const idx = merged.findIndex(m => m.name === newItem.name && m.department === newItem.department);
        if (idx > -1) merged[idx] = newItem;
        else merged.push(newItem);
      });
      
      setCatalog(merged);
      alert("Catalogue mis à jour !");
    }
  };

  const loadTemplateForDept = (dept: Department) => {
    const templateItems = catalog.filter(c => c.department === dept);
    if (templateItems.length === 0) return;
    
    const newItems: InventoryItem[] = templateItems
      .filter(t => !items.find(i => i.name === t.name && i.department === t.department))
      .map(t => ({
        ...t,
        id: Date.now().toString() + Math.random(),
        stockLastMonth: 0,
        stockCurrent: 0,
        stockValue: 0
      }));

    if (newItems.length > 0) {
      setItems(prev => [...prev, ...newItems]);
    }
  };

  // --- Helpers & Computed values ---
  const filteredItems = useMemo(() => {
    return items
      .filter(item => {
        const matchesSearch = item.name.toLowerCase().includes(searchTerm.toLowerCase());
        const matchesDept = selectedDepts.size === 0 || selectedDepts.has(item.department);
        return matchesSearch && matchesDept;
      })
      .sort((a, b) => {
        const factor = sortOrder === 'asc' ? 1 : -1;
        const fieldKey = sortField as keyof InventoryItem;
        const valA = a[fieldKey];
        const valB = b[fieldKey];
        if (typeof valA === 'string' && typeof valB === 'string') return valA.localeCompare(valB) * factor;
        if (typeof valA === 'number' && typeof valB === 'number') return (valA - valB) * factor;
        return 0;
      });
  }, [items, searchTerm, selectedDepts, sortField, sortOrder]);

  const stats = useMemo(() => {
    const totalValue = items.reduce((acc, item) => acc + item.stockValue, 0);
    const selectedDeptsValue = selectedDepts.size > 0 
      ? items.filter(i => selectedDepts.has(i.department)).reduce((acc, i) => acc + i.stockValue, 0)
      : totalValue;

    const deptDistribution = DEPARTMENTS.map(dept => ({
      name: dept,
      value: items.filter(i => i.department === dept).reduce((acc, i) => acc + i.stockValue, 0),
      color: DEPT_COLORS[dept]
    }));
    return { totalValue, selectedDeptsValue, totalItems: items.length, deptDistribution };
  }, [items, selectedDepts, DEPARTMENTS, DEPT_COLORS]);

  // --- CRUD Modals Code ---
  const handleSaveItem = () => {
    const stockValue = formData.stockCurrent * formData.unitPrice;
    if (editingItem) {
      setItems(items.map(i => i.id === editingItem.id ? { ...formData, id: i.id, stockValue } : i));
    } else {
      setItems([...items, { ...formData, id: Date.now().toString(), stockValue }]);
    }
    setIsModalOpen(false);
  };

  const handleEditItem = (item: InventoryItem) => {
    setEditingItem(item);
    setFormData({ ...item });
    setIsModalOpen(true);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex gap-2">
          <button onClick={() => fileInputRef.current?.click()} className="flex items-center gap-2 px-3 py-2 bg-white border border-slate-200 text-slate-600 rounded-xl text-[10px] font-black uppercase hover:bg-slate-50 transition-colors">
            <Upload size={14} /> Import CSV
          </button>
          <button onClick={handleExportCSV} className="flex items-center gap-2 px-3 py-2 bg-indigo-50 text-indigo-700 rounded-xl text-[10px] font-black uppercase hover:bg-indigo-100 transition-colors">
            <Download size={14} /> Export Compta
          </button>
        </div>
        
        <div className="flex gap-2">
          <button onClick={saveCurrentAsTemplate} className="flex items-center gap-2 px-4 py-2.5 bg-indigo-600 text-white rounded-xl text-xs font-black hover:bg-indigo-700 transition-all shadow-md">
            <SaveIcon size={14} /> Enregistrer en Trame
          </button>
          <button onClick={() => setIsSaveModalOpen(true)} className="flex items-center gap-2 px-4 py-2.5 bg-slate-900 text-white rounded-xl text-xs font-black hover:bg-slate-800 transition-all shadow-md">
            <RotateCcw size={14} /> Clôturer l'Inventaire
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
        <div className="lg:col-span-3 grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm flex flex-col justify-between h-full">
            <div>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Valeur Stock Actuelle</p>
              <p className="text-4xl font-black text-slate-900">{stats.totalValue.toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' })}</p>
            </div>
            <p className="text-xs font-bold text-slate-400 mt-2 flex items-center gap-1">
              <ClipboardList size={12} /> {stats.totalItems} produits actifs
            </p>
          </div>

          <div className="bg-white p-6 rounded-3xl border border-indigo-100 shadow-sm flex flex-col justify-between h-full ring-4 ring-indigo-500/5">
            <div>
              <div className="flex items-center justify-between mb-1">
                <p className="text-[10px] font-black text-indigo-400 uppercase tracking-widest">Valeur Pôles Sélectionnés</p>
                <Filter size={14} className="text-indigo-300" />
              </div>
              <p className="text-4xl font-black text-indigo-600">{stats.selectedDeptsValue.toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' })}</p>
            </div>
            <div className="mt-2 flex items-center gap-2">
               <span className="text-xs font-bold text-indigo-400">
                {selectedDepts.size === 0 ? "Tous les pôles" : `${selectedDepts.size} pôle(s) filtré(s)`}
               </span>
            </div>
          </div>
        </div>
        
        <div className="bg-white p-4 rounded-3xl border border-slate-200 shadow-sm flex flex-col justify-center items-center">
          <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Répartition Valeur</h4>
          <div className="h-24 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={stats.deptDistribution} innerRadius="60%" outerRadius="90%" paddingAngle={5} dataKey="value">
                  {stats.deptDistribution.map((entry, idx) => <Cell key={idx} fill={entry.color} />)}
                </Pie>
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 bg-white p-4 rounded-3xl border border-slate-200 shadow-sm">
        <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest mr-2">Filtrer par Pôle (Vue & Valeur) :</span>
        {DEPARTMENTS.map(dept => (
          <button 
            key={dept}
            onClick={() => {
              if (items.filter(i => i.department === dept).length === 0) {
                loadTemplateForDept(dept);
              }
              const newDepts = new Set(selectedDepts);
              if (newDepts.has(dept)) newDepts.delete(dept);
              else newDepts.add(dept);
              setSelectedDepts(newDepts);
            }}
            className={`flex items-center gap-2 px-4 py-2 rounded-2xl text-[10px] font-black uppercase transition-all border-2 ${selectedDepts.has(dept) ? 'text-white border-transparent shadow-md' : 'bg-white text-slate-400 border-slate-100 hover:border-slate-200'}`}
            style={{ backgroundColor: selectedDepts.has(dept) ? DEPT_COLORS[dept] : '' }}
          >
            {DEPT_ICONS[dept]} {dept}
          </button>
        ))}
        {selectedDepts.size > 0 && (
          <button onClick={() => setSelectedDepts(new Set())} className="text-[10px] font-black text-indigo-600 ml-2 hover:underline">Tout afficher</button>
        )}
      </div>

      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex items-center gap-4">
          <Search className="text-slate-300" size={20} />
          <input 
            type="text" 
            placeholder="Chercher un produit par nom..." 
            className="flex-1 bg-transparent border-none outline-none font-bold text-sm"
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
          />
        </div>
        
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-slate-50 text-[10px] font-black text-slate-400 uppercase tracking-widest border-b border-slate-100">
                <th className="px-6 py-4 w-10">
                  <button onClick={toggleSelectAll} className="text-slate-400 hover:text-indigo-600 transition-colors">
                    {selectedIds.size === filteredItems.length && filteredItems.length > 0 ? <CheckSquare size={18} /> : <Square size={18} />}
                  </button>
                </th>
                <th className="px-6 py-4 cursor-pointer" onClick={() => { setSortField('name'); setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc'); }}>Pôle / Produit</th>
                <th className="px-6 py-4 text-center">Unité</th>
                <th className="px-6 py-4 text-right">M-1</th>
                <th className="px-6 py-4 text-right bg-indigo-50/30 text-indigo-600">Stock Actuel</th>
                <th className="px-6 py-4 text-right">P.U.</th>
                <th className="px-6 py-4 text-right cursor-pointer" onClick={() => { setSortField('stockValue'); setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc'); }}>Valeur</th>
                <th className="px-6 py-4 text-center">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredItems.map(item => (
                <tr key={item.id} className={`group transition-colors ${selectedIds.has(item.id) ? 'bg-indigo-50/50' : 'hover:bg-slate-50/50'}`}>
                  <td className="px-6 py-4">
                    <button onClick={(e) => toggleSelection(item.id, e)} className={`${selectedIds.has(item.id) ? 'text-indigo-600' : 'text-slate-300 hover:text-slate-400'}`}>
                      {selectedIds.has(item.id) ? <CheckSquare size={18} /> : <Square size={18} />}
                    </button>
                  </td>
                  <td className="px-6 py-4" onClick={() => handleEditItem(item)}>
                    <div className="flex items-center gap-3">
                      <div className="w-1.5 h-8 rounded-full" style={{ backgroundColor: DEPT_COLORS[item.department] }} />
                      <div>
                        <p className="font-bold text-slate-900">{item.name}</p>
                        <p className="text-[10px] font-black text-slate-300 uppercase">{item.department}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-center text-xs font-bold text-slate-400">{item.unit}</td>
                  <td className="px-6 py-4 text-right text-xs font-bold text-slate-400 tabular-nums">{item.stockLastMonth}</td>
                  <td className="px-6 py-4 text-right bg-indigo-50/30">
                    <input 
                      type="number" 
                      step="any"
                      className="w-20 bg-transparent text-right font-black text-indigo-600 outline-none focus:ring-2 focus:ring-indigo-200 rounded px-1 tabular-nums"
                      value={item.stockCurrent}
                      onChange={e => {
                        const val = parseFloat(e.target.value) || 0;
                        setItems(prev => prev.map(i => i.id === item.id ? { ...i, stockCurrent: val, stockValue: val * i.unitPrice } : i));
                      }}
                    />
                  </td>
                  <td className="px-6 py-4 text-right text-xs font-bold text-slate-600 tabular-nums">{item.unitPrice.toFixed(2)}€</td>
                  <td className="px-6 py-4 text-right font-black text-emerald-600 text-sm tabular-nums">
                    {item.stockValue.toLocaleString('fr-FR', { minimumFractionDigits: 2 })}€
                  </td>
                  <td className="px-6 py-4 text-center">
                    <div className="flex items-center justify-center gap-1">
                      <button onClick={() => handleEditItem(item)} className="p-2 text-slate-300 hover:text-indigo-600 transition-all"><Edit3 size={16} /></button>
                      <button onClick={(e) => handleDeleteItem(item.id, e)} className="p-2 text-slate-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-all"><Trash2 size={16} /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {selectedIds.size > 0 && (
        <div className="fixed bottom-24 md:bottom-6 left-1/2 transform -translate-x-1/2 bg-slate-950 text-white px-5 py-3.5 rounded-2xl shadow-2xl flex items-center gap-4 z-40 border border-slate-800 animate-in fade-in slide-in-from-bottom-2 duration-200">
          <span className="text-[11px] font-black uppercase text-slate-300 tracking-wider">
            {selectedIds.size} produit(s) sélectionné(s)
          </span>
          <div className="h-4 w-px bg-slate-800" />
          <div className="flex gap-2">
            <button 
              onClick={() => setSelectedIds(new Set())}
              className="text-[10px] font-black uppercase tracking-wider px-3 py-2 hover:bg-slate-900 rounded-xl transition-colors text-slate-400 hover:text-white"
            >
              Annuler
            </button>
            <button 
              onClick={handleBulkDelete}
              className="flex items-center gap-1.5 px-3.5 py-2 bg-red-600 hover:bg-red-700 text-white font-black text-[10px] uppercase tracking-wider rounded-xl transition-all shadow-md"
            >
              <Trash2 size={12} /> Supprimer ({selectedIds.size})
            </button>
          </div>
        </div>
      )}

      <div className="fixed bottom-6 right-6 flex flex-col gap-3 z-30">
        <button onClick={() => {
          setEditingItem(null);
          setFormData({ name: '', category: '', unit: '', supplier: '', stockLastMonth: 0, stockCurrent: 0, unitPrice: 0, department: 'Cuisine' });
          setIsModalOpen(true);
        }} className="w-14 h-14 bg-indigo-600 text-white rounded-full shadow-2xl flex items-center justify-center hover:scale-110 active:scale-95 transition-all">
          <Plus size={28} />
        </button>
      </div>

      {/* Modal Produit */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-slate-900/60 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white rounded-t-[2.5rem] md:rounded-[2.5rem] w-full max-w-xl p-8 space-y-6 shadow-2xl animate-in slide-in-from-bottom-20">
            <div className="flex justify-between items-center">
              <h3 className="text-2xl font-black text-slate-900">{editingItem ? 'Modifier Produit' : 'Nouveau Produit'}</h3>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-300 hover:text-slate-500"><XCircle size={28} /></button>
            </div>
            
            <div className="space-y-4">
              <div className="flex gap-2 overflow-x-auto pb-2 no-scrollbar">
                {DEPARTMENTS.map(d => (
                  <button key={d} onClick={() => setFormData({ ...formData, department: d })} className={`shrink-0 px-4 py-2 rounded-xl text-[10px] font-black uppercase border-2 transition-all ${formData.department === d ? 'bg-indigo-600 border-indigo-600 text-white shadow-lg' : 'bg-white border-slate-100 text-slate-400 hover:border-slate-200'}`}>{d}</button>
                ))}
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Désignation</label>
                <input className="w-full px-4 py-4 bg-slate-50 border border-slate-200 rounded-2xl font-bold text-lg focus:ring-2 focus:ring-indigo-600 outline-none transition-all" value={formData.name} onChange={e => setFormData({ ...formData, name: e.target.value })} />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1"><label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Unité</label><input className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl font-bold" value={formData.unit} onChange={e => setFormData({ ...formData, unit: e.target.value })} /></div>
                <div className="space-y-1"><label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Prix Unitaire (€)</label><input type="number" step="any" className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl font-black" value={formData.unitPrice} onChange={e => setFormData({ ...formData, unitPrice: parseFloat(e.target.value) || 0 })} /></div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1"><label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Stock M-1</label><input type="number" step="any" className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl font-bold" value={formData.stockLastMonth} onChange={e => setFormData({ ...formData, stockLastMonth: parseFloat(e.target.value) || 0 })} /></div>
                <div className="p-4 bg-indigo-50 rounded-2xl border-2 border-indigo-100 flex flex-col">
                  <label className="text-[10px] font-black text-indigo-400 uppercase tracking-widest">Stock Actuel</label>
                  <input type="number" step="any" className="w-full bg-transparent text-2xl font-black text-indigo-600 outline-none" value={formData.stockCurrent} onChange={e => setFormData({ ...formData, stockCurrent: parseFloat(e.target.value) || 0 })} />
                </div>
              </div>
            </div>
            
            <div className="flex gap-3">
              {editingItem && (
                <button onClick={(e) => handleDeleteItem(editingItem.id, e)} className="p-4 bg-red-50 text-red-500 rounded-2xl hover:bg-red-500 hover:text-white transition-all"><Trash2 size={24} /></button>
              )}
              <button onClick={handleSaveItem} className="flex-1 py-4 bg-indigo-600 text-white font-black rounded-2xl shadow-xl shadow-indigo-100 uppercase tracking-widest hover:bg-indigo-700 transition-all">Enregistrer</button>
            </div>
          </div>
        </div>
      )}

      {/* Clôture Modal */}
      {isSaveModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/80 backdrop-blur-sm p-4 animate-in fade-in">
          <div className="bg-white rounded-[2.5rem] w-full max-w-md p-8 space-y-6 text-center shadow-2xl animate-in zoom-in-95">
            <div className="mx-auto w-20 h-20 bg-emerald-50 text-emerald-500 rounded-full flex items-center justify-center mb-4"><CheckCircle2 size={40} /></div>
            <h3 className="text-2xl font-black text-slate-900">Clôturer la période ?</h3>
            <p className="text-sm text-slate-500 font-medium">L'inventaire sera archivé. Pour le prochain, vos stocks actuels deviendront les stocks initiaux (M-1).</p>
            <div className="space-y-4">
               <input className="w-full px-4 py-4 bg-slate-50 border border-slate-200 rounded-2xl font-bold" value={saveForm.name} onChange={e => setSaveForm({...saveForm, name: e.target.value})} placeholder="Nom (ex: Fin Avril 2024)" />
               <button onClick={() => {
                 const totalValue = items.reduce((acc, item) => acc + item.stockValue, 0);
                 const newEntry: SavedInventory = { id: Date.now().toString(), name: saveForm.name || "Inventaire", date: saveForm.date, totalValue, itemCount: items.length, items: [...items] };
                 setHistory([newEntry, ...history]);
                 setItems(prev => prev.map(i => ({ ...i, stockLastMonth: i.stockCurrent, stockCurrent: 0, stockValue: 0 })));
                 setIsSaveModalOpen(false);
                 setActiveTab('history');
               }} className="w-full py-4 bg-slate-900 text-white rounded-2xl font-black uppercase tracking-widest shadow-xl">Confirmer & Clôturer</button>
               <button onClick={() => setIsSaveModalOpen(false)} className="text-slate-400 font-bold uppercase text-[10px] tracking-widest">Annuler</button>
            </div>
          </div>
        </div>
      )}

      {/* CUSTOM CONFIRMATION MODAL */}
      {confirmConfig.isOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/80 backdrop-blur-md p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-[2.5rem] w-full max-w-sm p-8 space-y-6 text-center shadow-2xl animate-in zoom-in-95">
            <div className="mx-auto w-16 h-16 bg-red-50 text-red-500 rounded-full flex items-center justify-center mb-2">
              <AlertTriangle size={32} />
            </div>
            <div>
              <h3 className="text-xl font-black text-slate-900">{confirmConfig.title}</h3>
              <p className="text-sm text-slate-500 font-medium mt-2">{confirmConfig.message}</p>
            </div>
            <div className="flex gap-3 pt-2">
              <button 
                onClick={() => setConfirmConfig(prev => ({ ...prev, isOpen: false }))}
                className="flex-1 py-3.5 bg-slate-100 text-slate-600 rounded-2xl font-black uppercase text-[10px] tracking-widest hover:bg-slate-200 transition-colors"
              >
                Annuler
              </button>
              <button 
                onClick={confirmConfig.onConfirm}
                className="flex-1 py-3.5 bg-red-600 text-white rounded-2xl font-black uppercase text-[10px] tracking-widest hover:bg-red-700 shadow-lg shadow-red-100 transition-all"
              >
                Confirmer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// Auto-register Saisie module
registerModule({
  id: 'inventory',
  label: 'Saisie',
  icon: <LayoutGrid size={14} />,
  Component: SaisieComponent
});
