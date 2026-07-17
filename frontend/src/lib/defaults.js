import { uid, roundToDecime } from './format';

// Default (fallback) company info. Actual live values are loaded from IndexedDB
// via AppContext and can be edited from the Settings screen.
export const DEFAULT_COMPANY = {
  name: 'RLS Facility Sàrl',
  tagline: "La propreté, c'est nous !",
  address: '',
  postalCode: '',
  city: '',
  phone: '',
  email: '',
  website: '',
  iban: '',
  vatNumber: '',
  logoUrl: '/logo.png',
  cgvUrl: '/cgv.pdf',
};

export const DEFAULT_TVA = 8.1;

// Prestations générales par défaut (prix RLS)
export const DEFAULT_SERVICES = () => [
  { id: uid(), label: 'Déplacement', price: 65, quantity: 1 },
  { id: uid(), label: 'Démontage et remontage', price: 250, quantity: 1 },
];

// Pièces proposées dans le dropdown "Ajouter une pièce"
export const ROOM_PRESETS = [
  'Chambre',
  'Chambre parents',
  "Chambre d'enfant",
  'Salon',
  'Salle à manger',
  'Cuisine',
  'Salle de bain',
  'WC / Entrée / Couloir',
  'Bureau',
  'Cave / Réduit',
  'Atelier / Garage',
  'Buanderie',
  'Grenier',
  'Extérieur',
];

// Formules complémentaires (prix RLS)
export const DEFAULT_FORMULAS = () => [
  { id: 'standard', label: 'Standard', description: 'Transport, protection basique', price: 0, selected: false },
  { id: 'plus', label: 'Plus', description: 'Transport, emballage, remontage', price: 100, selected: false },
  { id: 'premium', label: 'Premium', description: 'Clé en main : emballage complet, transport, remontage, nettoyage', price: 250, selected: false },
];

// Catalogue de meubles par pièce (prix unitaires RLS, CHF)
export const FURNITURE_PRESETS = {
  Chambre: [
    { name: 'Lit 1 p.', price: 34 },
    { name: 'Lit 2 p.', price: 56.67 },
    { name: 'Lit superposé', price: 68 },
    { name: 'Table de chevet', price: 11.33 },
    { name: 'Armoire', price: 56.67 },
    { name: 'Petite armoire', price: 22.67 },
    { name: 'Coiffeuse', price: 22.67 },
    { name: 'Bahut', price: 45.33 },
    { name: 'Bureau', price: 34 },
    { name: 'Bureau petit', price: 22.67 },
    { name: 'Chaise', price: 11.33 },
    { name: 'Lampe', price: 11.33 },
    { name: 'Lampe petite', price: 4.53 },
    { name: 'Miroir', price: 34 },
    { name: 'Tableau', price: 18.13 },
    { name: 'Étagère', price: 22.67 },
    { name: 'Bibliothèque petite', price: 22.67 },
    { name: 'Bibliothèque grande', price: 45.33 },
    { name: 'Tapis', price: 6.8 },
    { name: 'Guitare', price: 18.13 },
    { name: 'Carton', price: 6.8 },
  ],
  Salon: [
    { name: 'Canapé 2 p.', price: 34 },
    { name: 'Canapé 3 p.', price: 45.33 },
    { name: "Canapé d'angle", price: 68 },
    { name: 'Fauteuil', price: 22.67 },
    { name: 'Table basse', price: 22.67 },
    { name: 'Télévision', price: 22.67 },
    { name: 'Meuble TV', price: 22.67 },
    { name: 'Bibliothèque grande', price: 45.33 },
    { name: 'Bibliothèque petite', price: 22.67 },
    { name: 'Lampe sur pied', price: 11.33 },
    { name: 'Lustre', price: 18.13 },
    { name: 'Tapis', price: 6.8 },
    { name: 'Piano', price: 120.33 },
    { name: 'Plante', price: 6.8 },
    { name: 'Tableau', price: 18.13 },
    { name: 'Carton', price: 6.8 },
  ],
  'Salle à manger': [
    { name: 'Table à manger', price: 34 },
    { name: 'Chaise', price: 11.33 },
    { name: 'Buffet / vaisselier', price: 34 },
    { name: 'Vaisselle (carton)', price: 11.33 },
    { name: 'Tabouret', price: 6.8 },
    { name: 'Lustre / suspension', price: 18.13 },
    { name: 'Carton', price: 6.8 },
  ],
  Cuisine: [
    { name: 'Réfrigérateur 1 p.', price: 45.33 },
    { name: 'Réfrigérateur 2 p.', price: 45.33 },
    { name: 'Four / cuisinière', price: 22.67 },
    { name: 'Plaques de cuisson', price: 22.67 },
    { name: 'Lave-vaisselle', price: 22.67 },
    { name: 'Micro-ondes', price: 11.33 },
    { name: 'Table de cuisine', price: 34 },
    { name: 'Chaise', price: 11.33 },
    { name: 'Vaisselle (carton)', price: 11.33 },
    { name: 'Plan de travail', price: 22.67 },
    { name: 'Meuble', price: 11.33 },
    { name: 'Carton', price: 6.8 },
  ],
  'Salle de bain': [
    { name: 'Meuble sous lavabo', price: 22.67 },
    { name: 'Miroir', price: 34 },
    { name: 'Armoire de toilette', price: 22.67 },
    { name: 'Machine à laver', price: 34 },
    { name: 'Sèche-linge', price: 34 },
    { name: 'Armoire à pharmacie', price: 22.67 },
    { name: 'Carton', price: 6.8 },
  ],
  'WC / Entrée / Couloir': [
    { name: "Meuble d'entrée", price: 22.67 },
    { name: 'Porte-manteau', price: 11.33 },
    { name: 'Miroir', price: 34 },
    { name: 'Étagère', price: 22.67 },
    { name: 'Tapis', price: 11.33 },
    { name: 'Carton', price: 6.8 },
  ],
  Bureau: [
    { name: 'Bureau', price: 34 },
    { name: 'Chaise de bureau', price: 11.33 },
    { name: 'Bibliothèque grande', price: 45.33 },
    { name: 'Bibliothèque petite', price: 22.67 },
    { name: 'Armoire', price: 56.67 },
    { name: 'Ordinateur / écran', price: 18.13 },
    { name: 'Imprimante', price: 18.13 },
    { name: 'Carton', price: 6.8 },
  ],
  'Cave / Réduit': [
    { name: 'Étagère', price: 18.13 },
    { name: 'Bouteilles (caisse)', price: 15 },
    { name: 'Meuble', price: 22.67 },
    { name: 'Skis', price: 6.8 },
    { name: 'Congélateur 1 p.', price: 34 },
    { name: 'Congélateur 2 p.', price: 45.33 },
    { name: 'Congélateur bahut', price: 45.33 },
    { name: 'Carton', price: 6.8 },
  ],
  'Atelier / Garage': [
    { name: 'Établi', price: 35 },
    { name: 'Armoire à outils', price: 30 },
    { name: 'Étagère métallique', price: 20 },
    { name: 'Vélo', price: 34 },
    { name: 'Scooter', price: 45.33 },
    { name: 'Tondeuse / matériel jardin', price: 20 },
    { name: 'Carton', price: 6.8 },
  ],
  Buanderie: [
    { name: 'Machine à laver', price: 34 },
    { name: 'Sèche-linge', price: 34 },
    { name: 'Bac à linge', price: 22.67 },
    { name: 'Étagère', price: 22.67 },
    { name: 'Table à repasser', price: 11.33 },
    { name: 'Carton', price: 6.8 },
  ],
  Grenier: [
    { name: 'Vieux meuble', price: 45.33 },
    { name: 'Valise / malle', price: 45.33 },
    { name: 'Décorations saisonnières', price: 22.67 },
    { name: 'Carton', price: 6.8 },
  ],
  Extérieur: [
    { name: "Table d'extérieur", price: 34 },
    { name: 'Chaise de jardin', price: 11.33 },
    { name: 'Transat', price: 11.33 },
    { name: 'Parasol', price: 11.33 },
    { name: 'Barbecue', price: 34 },
    { name: 'Balançoire', price: 68 },
    { name: 'Trampoline', price: 68 },
    { name: 'Bac à fleurs / pot', price: 11.33 },
    { name: 'Cabane de jardin', price: 120 },
    { name: 'Tondeuse', price: 22.67 },
    { name: 'Outils de jardin', price: 18.13 },
    { name: 'Carton', price: 6.8 },
  ],
};

// Toujours disponible en 2ème groupe pour n'importe quelle pièce
export const ELECTRONICS_PRESETS = [
  { name: 'Télévision', price: 22.67 },
  { name: 'Ordinateur / écran', price: 18.13 },
  { name: 'Console de jeux', price: 18.13 },
  { name: 'Enceintes / Hi-Fi', price: 22.67 },
  { name: 'Home cinéma / barre de son', price: 22.67 },
  { name: 'Routeur / box internet', price: 11.33 },
  { name: 'Imprimante', price: 18.13 },
  { name: 'Lecteur DVD / Blu-ray', price: 11.33 },
];

export const GENERIC_PRESETS = [
  { name: 'Meuble', price: 22.67 },
  { name: 'Chaise', price: 11.33 },
  { name: 'Plante', price: 6.8 },
  { name: 'Carton', price: 6.8 },
];

// Retourne le catalogue le plus pertinent pour une pièce donnée
export function getFurniturePresetsForRoom(roomName) {
  const key = (roomName || '').toLowerCase();
  if (key.includes('chambre')) return { label: 'Chambre', items: FURNITURE_PRESETS['Chambre'] };
  if (key.includes('salle à manger') || key.includes('manger') || key.includes('à manger'))
    return { label: 'Salle à manger', items: FURNITURE_PRESETS['Salle à manger'] };
  if (key.includes('salon')) return { label: 'Salon', items: FURNITURE_PRESETS['Salon'] };
  if (key.includes('cuisine')) return { label: 'Cuisine', items: FURNITURE_PRESETS['Cuisine'] };
  if (key.includes('bain')) return { label: 'Salle de bain', items: FURNITURE_PRESETS['Salle de bain'] };
  if (key.includes('wc') || key.includes('entrée') || key.includes('entree') || key.includes('couloir'))
    return { label: 'WC / Entrée / Couloir', items: FURNITURE_PRESETS['WC / Entrée / Couloir'] };
  if (key.includes('bureau')) return { label: 'Bureau', items: FURNITURE_PRESETS['Bureau'] };
  if (key.includes('cave') || key.includes('réduit') || key.includes('reduit'))
    return { label: 'Cave / Réduit', items: FURNITURE_PRESETS['Cave / Réduit'] };
  if (key.includes('atelier') || key.includes('garage'))
    return { label: 'Atelier / Garage', items: FURNITURE_PRESETS['Atelier / Garage'] };
  if (key.includes('buand')) return { label: 'Buanderie', items: FURNITURE_PRESETS['Buanderie'] };
  if (key.includes('grenier')) return { label: 'Grenier', items: FURNITURE_PRESETS['Grenier'] };
  if (
    key.includes('extér') ||
    key.includes('exter') ||
    key.includes('balcon') ||
    key.includes('terrasse') ||
    key.includes('jardin')
  )
    return { label: 'Extérieur', items: FURNITURE_PRESETS['Extérieur'] };
  return { label: 'Générique', items: GENERIC_PRESETS };
}

// Build a blank quote skeleton. quoteNumber is set by the caller
// via getNextQuoteNumber() (async) to keep sequential numbering.
export function createEmptyQuote() {
  const now = new Date().toISOString();
  return {
    id: uid(),
    quoteNumber: '',
    createdAt: now,
    updatedAt: now,
    status: 'draft',
    client: {
      name: '',
      address: '',
      postalCode: '',
      city: '',
      phone: '',
      email: '',
    },
    moveDate: '',
    fromAddress: '',
    toAddress: '',
    services: DEFAULT_SERVICES(),
    rooms: [],
    formulas: DEFAULT_FORMULAS(),
    tvaRate: DEFAULT_TVA,
    discount: 0,
    overrideTotal: null,
    notes: '',
    cgvRead: false,
    cgvAccepted: false,
    signature: null,
  };
}

export function roomSubtotal(room) {
  const raw = (room?.furniture || []).reduce(
    (s, f) => s + (Number(f.price) || 0) * (Number(f.quantity) || 0),
    0
  );
  return roundToDecime(raw);
}

export function computeTotals(quote) {
  const servicesHT = (quote.services || []).reduce(
    (s, it) => s + (Number(it.price) || 0) * (Number(it.quantity) || 0),
    0
  );
  const furnitureHT = (quote.rooms || []).reduce((s, r) => s + roomSubtotal(r), 0);
  const formulaHT = (quote.formulas || [])
    .filter((f) => f.selected)
    .reduce((s, f) => s + (Number(f.price) || 0), 0);
  const discount = Number(quote.discount) || 0;
  const totalHT = Math.max(0, servicesHT + furnitureHT + formulaHT - discount);
  const tvaRate = Number(quote.tvaRate) || 0;
  const tvaAmount = (totalHT * tvaRate) / 100;
  let totalTTC = totalHT + tvaAmount;

  const override = quote.overrideTotal;
  const isOverridden =
    override !== null && override !== undefined && override !== '' && !Number.isNaN(Number(override));
  if (isOverridden) {
    totalTTC = Number(override);
  }

  return {
    servicesHT,
    furnitureHT,
    formulaHT,
    discount,
    totalHT,
    tvaAmount,
    totalTTC,
    isOverridden,
    tvaRate,
  };
}
