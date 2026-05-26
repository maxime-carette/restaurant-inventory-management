
export type Department = 'Réception' | 'Bar' | 'Cuisine' | 'Étage' | 'Petit Déjeuner';

export interface InventoryItem {
  id: string;
  name: string;
  category: string;
  unit: string;
  supplier: string;
  stockLastMonth: number;
  stockCurrent: number;
  unitPrice: number;
  stockValue: number;
  department: Department;
}

export interface SavedInventory {
  id: string;
  name: string;
  date: string;
  totalValue: number;
  itemCount: number;
  items: InventoryItem[];
}

export interface CatalogItem {
  id: string;
  name: string;
  category: string;
  unit: string;
  supplier: string;
  unitPrice: number;
  department: Department;
}

export type SortField = 'name' | 'category' | 'supplier' | 'stockValue' | 'department';
export type SortOrder = 'asc' | 'desc';
