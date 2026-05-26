import { describe, it, expect } from 'vitest';
import { splitCsvLine, parseCSV } from '../utils/csvParser';
import { Department } from '../types';

describe('CSV Parser Unit Tests', () => {

  describe('splitCsvLine utility', () => {
    it('should split standard semicolon-separated lines', () => {
      const line = 'Product A;Category B;Unit;Supplier;10;20;12.5';
      const result = splitCsvLine(line);
      expect(result).toEqual(['Product A', 'Category B', 'Unit', 'Supplier', '10', '20', '12.5']);
    });

    it('should split standard comma-separated lines', () => {
      const line = 'Product A,Category B,Unit,Supplier,10,20,12.5';
      const result = splitCsvLine(line, ',');
      expect(result).toEqual(['Product A', 'Category B', 'Unit', 'Supplier', '10', '20', '12.5']);
    });

    it('should respect double quotes for fields containing commas', () => {
      const line = '"Vin, rouge, Bordeaux";Cave;btl;Grossiste;24;12;15';
      const result = splitCsvLine(line);
      expect(result[0]).toBe('Vin, rouge, Bordeaux');
      expect(result[1]).toBe('Cave');
      expect(result.length).toBe(7);
    });
  });

  describe('parseCSV function', () => {
    const dept: Department = 'Cuisine';

    it('should handle completely empty CSV input gracefully', () => {
      const csvContent = '';
      const result = parseCSV(csvContent, dept, 'inventory');
      
      expect(result.success).toBe(false);
      expect(result.items.length).toBe(0);
      expect(result.issues.some(issue => issue.type === 'error')).toBe(true);
    });

    it('should handle header-only/empty-data CSV input', () => {
      const csvContent = 'Produit;Categorie;Unite;Fournisseur;Stock_M-1;Stock_M;Prix_Unitaire';
      const result = parseCSV(csvContent, dept, 'inventory');
      
      expect(result.success).toBe(true);
      expect(result.items.length).toBe(0);
      expect(result.issues.some(issue => issue.type === 'warning')).toBe(true);
    });

    it('should correctly parse a well-formed CSV file', () => {
      const csvContent = `Produit;Categorie;Unite;Fournisseur;Stock_M-1;Stock_M;Prix_Unitaire
Filet de Boeuf;Viande;kg;Boucherie Centrale;10;8,5;29,90
Coca-Cola 33cl;Boisson;caisse 24;Grossiste Sodas;8;10;22.5`;

      const result = parseCSV(csvContent, dept, 'inventory');
      
      expect(result.success).toBe(true);
      expect(result.items.length).toBe(2);
      
      // Verify parsing of values with commas like "8,5" and "29,90"
      const filet = result.items[0];
      expect(fileletOrCatalogItem(filet).name).toBe('Filet de Boeuf');
      expect((filet as any).stockLastMonth).toBe(10);
      expect((filet as any).stockCurrent).toBe(8.5);
      expect(fileletOrCatalogItem(filet).unitPrice).toBe(29.90);
      expect((filet as any).stockValue).toBe(8.5 * 29.90);
    });

    it('should extract numeric values from strings containing suffixes and handle malformed text', () => {
      const csvContent = `Produit;Categorie;Unite;Fournisseur;Stock_M-1;Stock_M;Prix_Unitaire
Saumon Norvège;Poisson;kg;Grossiste Mer;8;gratuit;34,50
Champagne Brut 75cl;Cave;btl;Moet & Chandon;15 btl;10 btl;42,00 €
Pâtes Fraîches;Epicerie;kg;Pâtes & Tradition;10;8;GRATUIT`;

      const result = parseCSV(csvContent, dept, 'inventory');
      
      expect(result.success).toBe(true);
      expect(result.items.length).toBe(3);

      // Row 1: "gratuit" stockCurrent should fall back to 0, price 34.50 stays correct
      const row1 = result.items[0] as any;
      expect(row1.stockCurrent).toBe(0);
      expect(row1.unitPrice).toBe(34.50);
      expect(result.issues.some(i => i.rowText === 'gratuit' && i.type === 'warning')).toBe(true);

      // Row 2: "15 btl" parsed as 15 and "42,00 €" parsed as 42.00
      const row2 = result.items[1] as any;
      expect(row2.stockLastMonth).toBe(15);
      expect(row2.stockCurrent).toBe(10);
      expect(row2.unitPrice).toBe(42.00);

      // Row 3: "GRATUIT" price falls back to 0
      const row3 = result.items[2] as any;
      expect(row3.unitPrice).toBe(0);
      expect(result.issues.some(i => i.rowText === 'GRATUIT' && i.type === 'warning')).toBe(true);
    });

    it('should warn about row format with too many commas when columns are unquoted', () => {
      const csvContent = `Produit,Categorie,Unite,Fournisseur,Stock_M-1,Stock_M,Prix_Unitaire
"Vin rouge, Bordeaux, Grand Cru",Cave,btl,Grossiste,24,15,18.5
Bouchées, apéritives, thon,Cuisine,boite,Grossiste Mer,12,20,4.2`;

      const result = parseCSV(csvContent, dept, 'inventory');
      
      // Quoted "Vin rouge, Bordeaux, Grand Cru" should work flawlessly (parsed as 1 text block)
      const row1 = result.items[0];
      expect(fileletOrCatalogItem(row1).name).toBe('Vin rouge, Bordeaux, Grand Cru');

      // Unquoted row with internal commas should trigger warnings/irregularity logs
      expect(result.issues.some(issue => issue.type === 'warning')).toBe(true);
    });
  });
});

// Helper typeguard for items inside test context
function fileletOrCatalogItem(item: any) {
  return item as { name: string; category: string; unit: string; supplier: string; unitPrice: number; department: Department };
}
