import { uid } from './format';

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

export const DEFAULT_SERVICES = () => [
  { id: uid(), label: 'Déplacement / forfait km', price: 150, quantity: 1 },
  { id: uid(), label: 'Démontage / Remontage mobilier', price: 80, quantity: 1 },
  { id: uid(), label: 'Fourniture cartons + emballage', price: 60, quantity: 1 },
];

export const ROOM_PRESETS = [
  'Chambre',
  'Chambre parents',
  "Chambre d'enfant",
  'Salon',
  'Salle à manger',
  'Cuisine',
  'Salle de bain',
  'Bureau',
  'Cave',
  'Garage',
  'Grenier',
  'Balcon / Terrasse',
];

export const FURNITURE_CATEGORIES = {
  Mobilier: ['Lit', 'Armoire', 'Commode', 'Table', 'Chaise', 'Canapé', 'Fauteuil', 'Bibliothèque', 'Bureau'],
  Électroménager: ['Frigo', 'Congélateur', 'Lave-linge', 'Sèche-linge', 'Lave-vaisselle', 'Four', 'Micro-ondes'],
  Électronique: ['Télévision', 'Ordinateur', 'Hi-Fi', 'Console'],
  Cartons: ['Carton standard', 'Carton livres', 'Carton vaisselle', 'Penderie'],
};

export const DEFAULT_FORMULAS = () => [
  { id: 'standard', label: 'Standard', description: 'Transport, protection basique', price: 0, selected: false },
  { id: 'plus', label: 'Plus', description: 'Transport, emballage, remontage', price: 0, selected: false },
  { id: 'premium', label: 'Premium', description: 'Clé en main : emballage complet, transport, remontage, nettoyage', price: 0, selected: false },
];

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
    cgvAccepted: false,
    signature: null,
  };
}

export function computeTotals(quote) {
  const servicesHT = (quote.services || []).reduce(
    (s, it) => s + (Number(it.price) || 0) * (Number(it.quantity) || 0),
    0
  );
  const formulaHT = (quote.formulas || [])
    .filter((f) => f.selected)
    .reduce((s, f) => s + (Number(f.price) || 0), 0);
  const discount = Number(quote.discount) || 0;
  const totalHT = Math.max(0, servicesHT + formulaHT - discount);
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
    formulaHT,
    discount,
    totalHT,
    tvaAmount,
    totalTTC,
    isOverridden,
    tvaRate,
  };
}
