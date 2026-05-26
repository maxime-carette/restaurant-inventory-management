import { InventoryItem, CatalogItem, Department } from '../types';

export interface ParseIssue {
  line: number;
  rowText: string;
  text: string;
  type: 'info' | 'warning' | 'error';
}

export interface ParseResult {
  success: boolean;
  items: (InventoryItem | CatalogItem)[];
  issues: ParseIssue[];
  stats: {
    totalLines: number;
    parsedCount: number;
    errorCount: number;
    warningCount: number;
  };
}

/**
 * Splits a CSV line by handling quotes to support commas inside text columns.
 */
export function splitCsvLine(line: string, separator: ';' | ',' = ';'): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;
  
  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (char === '"') {
      inQuotes = !inQuotes;
    } else if (char === separator && !inQuotes) {
      result.push(current);
      current = '';
    } else {
      current += char;
    }
  }
  result.push(current);
  return result;
}

/**
 * Automatically detects whether the file is semicolon (;) or comma (,) separated.
 */
export function detectSeparator(csvContent: string): ';' | ',' {
  const firstLine = csvContent.split('\n')[0] || '';
  const semicolonCount = (firstLine.match(/;/g) || []).length;
  const commaCount = (firstLine.match(/,/g) || []).length;
  return semicolonCount >= commaCount ? ';' : ',';
}

/**
 * Robust CSV parser for Inventory and Catalog templates.
 */
export function parseCSV(
  csvContent: string, 
  dept: Department, 
  target: 'inventory' | 'catalog'
): ParseResult {
  const issues: ParseIssue[] = [];
  const items: (InventoryItem | CatalogItem)[] = [];
  
  if (!csvContent || !csvContent.trim()) {
    issues.push({
      line: 1,
      rowText: '',
      text: 'Le fichier CSV est complètement vide ou ne contient que des espaces.',
      type: 'error'
    });
    return {
      success: false,
      items: [],
      issues,
      stats: { totalLines: 0, parsedCount: 0, errorCount: 1, warningCount: 0 }
    };
  }

  const separator = detectSeparator(csvContent);

  // Remove possible \r that can interfere
  const rawLines = csvContent.split('\n');
  const lines = rawLines.map(l => l.trim()).filter((l, idx) => {
    // Keep first line as header even if empty, but filter empty data lines
    if (idx === 0) return true;
    return l !== '';
  });

  if (lines.length <= 1) {
    issues.push({
      line: 1,
      rowText: lines[0] || '',
      text: 'Le fichier ne contient qu\'une ligne d\'en-tête et aucun produit à importer.',
      type: 'warning'
    });
    return {
      success: true,
      items: [],
      issues,
      stats: { totalLines: lines.length, parsedCount: 0, errorCount: 0, warningCount: 1 }
    };
  }

  // Quick check on the header columns count
  const headerParts = splitCsvLine(lines[0], separator);
  issues.push({
    line: 1,
    rowText: lines[0],
    text: `En-tête détecté avec la méthode de séparation "${separator}" (${headerParts.length} colonnes) : ${headerParts.join(', ')}`,
    type: 'info'
  });

  const cleanNumeric = (rawVal: string | undefined, lineIndex: number, colName: string): { val: number; warned: boolean } => {
    if (!rawVal) {
      return { val: 0, warned: false };
    }
    const cleanStr = rawVal.trim().replace(',', '.');
    const parsed = parseFloat(cleanStr);
    
    if (isNaN(parsed)) {
      issues.push({
        line: lineIndex + 1,
        rowText: rawVal,
        text: `La valeur pour '${colName}' n'est pas un nombre valide ("${rawVal}"). Valeur 0 appliquée par défaut.`,
        type: 'warning'
      });
      return { val: 0, warned: true };
    }
    
    // Check if there are trailing alphabets (e.g. "20€" or "10 kg") that might indicate partial parsing
    if (/[a-zA-Z€\$]/.test(cleanStr)) {
      issues.push({
        line: lineIndex + 1,
        rowText: rawVal,
        text: `La colonne '${colName}' contient également des symboles ou lettres ("${rawVal}"). Nombre extrait : ${parsed}`,
        type: 'info'
      });
    }

    return { val: parsed, warned: false };
  };

  lines.slice(1).forEach((line, index) => {
    const lineNum = index + 2; // +1 for 0-index offset, +1 for header
    const parts = splitCsvLine(line, separator);
    
    // Check fields count
    // Headers typically count around 7 fields. E.g. Produit, Categorie, Unite, Fournisseur, Stock_M-1, Stock_M, Prix_Unitaire
    if (parts.length < 3) {
      issues.push({
        line: lineNum,
        rowText: line,
        text: `Ligne ignorée : nombre de colonnes insuffisant (${parts.length} trouvées, au moins 3 requises : Nom, Catégorie, Prix).`,
        type: 'error'
      });
      return;
    }

    if (parts.length > 8) {
      issues.push({
        line: lineNum,
        rowText: line,
        text: `Attention : cette ligne possède un nombre inhabituel de séparateurs (${parts.length} colonnes trouvées). Vérifiez les virgules résiduelles dans les désignations.`,
        type: 'warning'
      });
    }

    // Map parts safely
    const name = parts[0]?.trim() || 'Produit sans nom';
    const category = parts[1]?.trim() || 'Divers';
    const unit = parts[2]?.trim() || 'Unité';
    const supplier = parts[3]?.trim() || 'Fournisseur inconnu';
    
    // Price column can be partsIdx 6 if complete 7 fields, or parts[4] if minimal. Let's inspect dynamically
    // Typical order: Produit, Categorie, Unite, Fournisseur, Stock_M-1, Stock_M, Prix_Unitaire
    let stockLastMonthStr = parts[4];
    let stockCurrentStr = parts[5];
    let priceStr = parts[6];

    // If less columns are provided (for example, only 5 columns like: Name, Category, Unit, Supplier, UnitPrice)
    if (parts.length === 5) {
      priceStr = parts[4];
      stockLastMonthStr = '0';
      stockCurrentStr = '0';
    } else if (parts.length === 6) {
      priceStr = parts[5];
      stockCurrentStr = parts[4];
      stockLastMonthStr = '0';
    }

    const priceResult = cleanNumeric(priceStr, lineNum, 'Prix_Unitaire');
    const unitPrice = priceResult.val;

    const base = {
      name,
      category,
      unit,
      supplier,
      unitPrice,
      department: dept
    };

    if (target === 'inventory') {
      const stockLastMonthResult = cleanNumeric(stockLastMonthStr, lineNum, 'Stock_M-1');
      const stockCurrentResult = cleanNumeric(stockCurrentStr, lineNum, 'Stock_M');
      
      const stockLastMonth = stockLastMonthResult.val;
      const stockCurrent = stockCurrentResult.val;
      const stockValue = stockCurrent * unitPrice;

      items.push({
        ...base,
        id: `imp-${Date.now()}-${index}-${Math.random().toString(36).substr(2, 4)}`,
        stockLastMonth,
        stockCurrent,
        stockValue
      } as InventoryItem);
    } else {
      items.push({
        ...base,
        id: `cat-imp-${Date.now()}-${index}-${Math.random().toString(36).substr(2, 4)}`
      } as CatalogItem);
    }
  });

  const errorCount = issues.filter(e => e.type === 'error').length;
  const warningCount = issues.filter(e => e.type === 'warning').length;

  return {
    success: errorCount === 0 || items.length > 0,
    items,
    issues,
    stats: {
      totalLines: lines.length,
      parsedCount: items.length,
      errorCount,
      warningCount
    }
  };
}
