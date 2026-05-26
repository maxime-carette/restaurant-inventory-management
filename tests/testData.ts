export const TEST_SUITE_EMPTY = `Produit;Categorie;Unite;Fournisseur;Stock_M-1;Stock_M;Prix_Unitaire`;

export const TEST_SUITE_TOO_MANY_COMMAS = `Produit;Categorie;Unite;Fournisseur;Stock_M-1;Stock_M;Prix_Unitaire
"Vin rouge, Bordeaux, Grand Cru 2018";Cave;btl;Negociant Lyonnais;24;15;18,50
Bouchées, apéritives, thon;Cuisine;boite;Grossiste Mer;12;20;4,20`;

export const TEST_SUITE_VALID = `Produit;Categorie;Unite;Fournisseur;Stock_M-1;Stock_M;Prix_Unitaire
Filet de Boeuf;Viande;kg;Boucherie Centrale;10;8,5;29,90
Croissant Surgelé;Boulangerie;sac 50u;Délifrance;4;5;18,00
Café Grains 1kg;Epicerie;kg;Torrefaction Pro;15;12;14,50
Champoing d'accueil;Hygiène;carton;Savoir & Bien-être;3;2;45,00
Coca-Cola 33cl;Boisson;caisse 24;Grossiste Sodas;8;10;22,50`;

export const TEST_SUITE_MALFORMED_NUMBERS = `Produit;Categorie;Unite;Fournisseur;Stock_M-1;Stock_M;Prix_Unitaire
Saumon Norvège;Poisson;kg;Grossiste Mer;8;gratuit;34,50
Champagne Brut 75cl;Cave;btl;Moet & Chandon;15 btl;10 btl;42,00 €
Pâtes Fraîches;Epicerie;kg;Pâtes & Tradition;10;8;GRATUIT`;
