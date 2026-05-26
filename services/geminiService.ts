
import { GoogleGenAI, Type } from "@google/genai";
import { InventoryItem } from "../types";

// Always use named parameter for apiKey
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const getSmartCategorization = async (itemName: string): Promise<string> => {
  try {
    // Use ai.models.generateContent directly
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `Suggère une catégorie unique et courte pour cet article d'inventaire hôtel/restaurant : "${itemName}". Réponds uniquement par le nom de la catégorie (ex: Boissons, Épicerie, Produits Frais, Entretien, Blanchisserie).`,
    });
    // Access .text property (not a method)
    return response.text?.trim() || "Divers";
  } catch (error) {
    console.error("Gemini Error:", error);
    return "Divers";
  }
};

export const getInventoryAnalysis = async (items: InventoryItem[]): Promise<string> => {
  const summary = items.map(i => `${i.name}: ${i.stockCurrent} units at ${i.unitPrice}€`).join(', ');
  try {
    // Use ai.models.generateContent directly
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `Analyse cet inventaire de restaurant et donne 3 conseils rapides en français pour optimiser les coûts ou les stocks : ${summary}`,
    });
    // Access .text property (not a method)
    return response.text || "Pas d'analyse disponible pour le moment.";
  } catch (error) {
    console.error("Gemini Error:", error);
    return "Erreur lors de l'analyse.";
  }
};
