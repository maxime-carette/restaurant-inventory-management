import React from 'react';
import { Department, InventoryItem, CatalogItem, SavedInventory } from './types';

export interface ModuleProps {
  items: InventoryItem[];
  setItems: React.Dispatch<React.SetStateAction<InventoryItem[]>>;
  catalog: CatalogItem[];
  setCatalog: React.Dispatch<React.SetStateAction<CatalogItem[]>>;
  history: SavedInventory[];
  setHistory: React.Dispatch<React.SetStateAction<SavedInventory[]>>;
  activeTab: string;
  setActiveTab: (tab: string) => void;
  // Shared File import helpers
  fileInputRef: React.RefObject<HTMLInputElement | null>;
  pendingImportData: string | null;
  setPendingImportData: React.Dispatch<React.SetStateAction<string | null>>;
  setIsImportModalOpen: (open: boolean) => void;
  // Shared constants & icons
  DEPARTMENTS: Department[];
  DEPT_COLORS: Record<Department, string>;
  DEPT_ICONS: Record<Department, React.ReactNode>;
}

export interface AppModule {
  id: string; // 'inventory' | 'catalog' | 'history'
  label: string; // 'Saisie' | 'Trames' | 'Archive'
  icon: React.ReactNode;
  Component: React.ComponentType<ModuleProps>;
}

const registeredModules: AppModule[] = [];

export function registerModule(module: AppModule) {
  if (!registeredModules.find(m => m.id === module.id)) {
    registeredModules.push(module);
  }
}

export function getModules(): AppModule[] {
  return registeredModules;
}
